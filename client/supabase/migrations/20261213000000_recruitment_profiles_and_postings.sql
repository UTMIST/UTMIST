begin;

-- Both PostgREST and the website can write a candidate's own profile.
create function public.recruitment_text_fields(obj jsonb, fields text[])
returns boolean language sql immutable strict set search_path = '' as $$
  select case when jsonb_typeof(obj) <> 'object' then false else
    obj ?& fields and obj - fields = '{}'::jsonb and
    (select bool_and(jsonb_typeof(value) = 'string') from jsonb_each(obj))
  end
$$;

alter table public."user"
  add column phone text,
  add column location jsonb check (public.recruitment_text_fields(location,
    array['country','address','city','postalCode','provinceOrState'])),
  add column education jsonb check (public.recruitment_text_fields(education,
    array['school','educationLevel','fieldOfStudy','graduationMonth','graduationYear']));

-- Guard these fields even for callers using the Supabase API directly. The
-- existing profile, avatar, Calendly, and resume writers use the other columns.
alter table public."user" enable row level security;
-- Retire all three policies that depended on the old profile flag. Never
-- cascade into unknown dependencies. Unexpected schema drift must abort.
drop policy if exists "Users cannot change admin" on public."user";
drop policy if exists "Authenticated Access" on public."Jobs";
drop policy if exists "Admin Access" on public."Applicants";
alter table public."Applicants" enable row level security;
revoke all on public."Applicants" from public, anon, authenticated;
alter table public."user" drop column if exists admin;
revoke all privileges on public."user" from public, anon, authenticated;
grant select on public."user" to authenticated;
grant update (name, year, phone, location, education, bio, title, linkedin,
  github, twitter, discord, organization, avatar, calendly, resume_upload,
  updated_at) on public."user" to authenticated;

-- Existing own-record policies allow authenticated reads and updates. Keep
-- ownership mandatory even if another permissive policy is added later.
create policy recruitment_profile_owner_read on public."user" as restrictive
  for select to authenticated using (id = (select auth.uid()));
create policy recruitment_profile_owner_update on public."user" as restrictive
  for update to authenticated using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create table public.recruitment_departments (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> '')
);
-- Use the website's existing identifiers; hiring ownership survives page edits.
insert into public.recruitment_departments (id, name)
select id, name from public.department_page where btrim(name) <> '';

alter table public.recruitment_departments enable row level security;
revoke all on public.recruitment_departments from public, anon, authenticated;
grant select on public.recruitment_departments to anon, authenticated;
create policy recruitment_department_names on public.recruitment_departments
  for select to anon, authenticated using (true);

create function public.valid_recruitment_questions(items jsonb)
returns boolean language sql immutable strict set search_path = '' as $$
  select case when jsonb_typeof(items) <> 'array' then false else (
    select count(*) = count(distinct q->>'id') and
      coalesce(bool_and(case when jsonb_typeof(q) = 'object' then
        q ?& array['id','prompt','required'] and
        q - array['id','prompt','required'] = '{}'::jsonb and
        jsonb_typeof(q->'id') = 'string' and btrim(q->>'id') <> '' and
        jsonb_typeof(q->'prompt') = 'string' and btrim(q->>'prompt') <> '' and
        jsonb_typeof(q->'required') = 'boolean'
      else false end), true)
    from jsonb_array_elements(items) as item(q)
  ) end
$$;

-- Validate link targets on direct PostgREST edits as well as route writes.
create function public.valid_recruitment_destination(destination text)
returns boolean language plpgsql immutable strict set search_path = '' as $$
declare
  parts text[];
  host text;
begin
  if destination ~ '[[:space:][:cntrl:]\\]' then return false; end if;
  parts := regexp_match(destination,
    '^https://(\[[0-9a-f:.]+\]|[a-z0-9.-]+)(:([0-9]{1,5}))?([/?#].*)?$', 'i');
  if parts is null or parts[3]::integer > 65535 then return false; end if;
  host := parts[1];
  if left(host, 1) = '[' then
    return family(trim(both '[]' from host)::inet) = 6;
  end if;
  if host ~ '^[0-9.]+$' then
    return host ~ '^([0-9]{1,3}\.){3}[0-9]{1,3}$' and host = host(host::inet);
  end if;
  return length(host) <= 253 and host !~* '(^|\.)([0-9]+|0x[0-9a-f]*)$' and
    host ~* '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$';
exception when invalid_text_representation then return false;
end $$;

alter table public."Jobs"
  add column department_id uuid references public.recruitment_departments (id),
  add column summary text,
  add column status text not null default 'draft' check (status in ('draft','open','closed')),
  add column opens_at timestamptz,
  add column closes_at timestamptz,
  add column application_url text,
  add constraint recruitment_posting_window check (
    (opens_at is null or isfinite(opens_at)) and
    (closes_at is null or isfinite(closes_at)) and
    opens_at < closes_at
  ),
  add constraint recruitment_posting_destination check (
    public.valid_recruitment_destination(application_url)
  ),
  add constraint recruitment_posting_publishable check (
    status = 'draft' or (
      department_id is not null and application_url is not null and
      opens_at is not null and closes_at is not null and
      btrim(job_title) <> '' and btrim(description) <> '' and
      summary is not null and btrim(summary) <> '' and
      questions is not null and public.valid_recruitment_questions(questions)
    )
  );

alter table public."Jobs" enable row level security;
revoke all privileges on public."Jobs" from public, anon, authenticated;
grant select on public."Jobs" to anon, authenticated;
-- A browser cannot supply its own grants. Only the server calls this RPC
-- after fetching the caller's current Misty posting-management departments.
-- Lock the row and check both sides of a transfer in one transaction. An
-- unassigned legacy draft must be classified by a database maintainer first.
grant select, update on public."Jobs" to service_role;
grant select ("jobID") on public."Applicants" to service_role;
create function public.edit_recruitment_posting(
  posting_id uuid, department_ids uuid[], patch jsonb
) returns table (id uuid)
language plpgsql security invoker set search_path = '' as $$
declare
  current_job public."Jobs"%rowtype;
begin
  -- Lock against concurrent edits and applicant FK checks. A department
  -- transfer must never silently transfer access to submitted applications.
  select j.* into current_job from public."Jobs" j
  where j.id = posting_id and j.department_id = any(department_ids)
    and coalesce((patch->>'department_id')::uuid, j.department_id) = any(department_ids)
  for update;
  if not found then return; end if;

  if ((patch ? 'department_id' and (patch->>'department_id')::uuid is distinct from current_job.department_id)
      or (patch ? 'questions' and patch->'questions' is distinct from current_job.questions))
      and exists (select 1 from public."Applicants" a where a."jobID" = posting_id)
  then
    raise sqlstate 'PT409' using message = 'Cannot change the department or questions after applications arrive.';
  end if;

  return query update public."Jobs" as j set
    job_title = coalesce(patch->>'job_title', j.job_title),
    department_id = coalesce((patch->>'department_id')::uuid, j.department_id),
    summary = coalesce(patch->>'summary', j.summary),
    description = coalesce(patch->>'description', j.description),
    questions = coalesce(patch->'questions', j.questions),
    -- A manager can leave this tab open past the deadline. Require an
    -- explicit reopening rather than publishing on a deadline-only edit.
    status = case when patch ? 'closes_at' and not (patch ? 'status')
                       and j.status = 'open' and j.closes_at <= clock_timestamp()
                  then 'closed' else coalesce(patch->>'status', j.status) end,
    opens_at = coalesce((patch->>'opens_at')::timestamptz, j.opens_at),
    closes_at = coalesce((patch->>'closes_at')::timestamptz, j.closes_at),
    application_url = coalesce(patch->>'application_url', j.application_url)
  where j.id = current_job.id
  returning j.id;
end $$;
revoke all on function public.edit_recruitment_posting(uuid,uuid[],jsonb) from public, anon, authenticated;
grant execute on function public.edit_recruitment_posting(uuid,uuid[],jsonb) to service_role;

create policy recruitment_open_postings on public."Jobs"
  for select to anon, authenticated
  using (status = 'open' and opens_at <= now() and now() < closes_at);

-- The staff workspace must include closed positions and departments that
-- have no jobs yet. Management alone never reveals applicant counts.
grant select on public.recruitment_departments to service_role;
grant insert on public."Jobs" to service_role;

create function public.recruitment_positions(review_ids uuid[], management_ids uuid[])
returns jsonb language sql stable security invoker set search_path = '' as $$
  with departments as (
    select d.id, d.name, d.id = any(review_ids) as "canReview",
           d.id = any(management_ids) as "canEdit"
    from public.recruitment_departments d
    where d.id = any(review_ids) or d.id = any(management_ids)
  ), positions as (
    select jsonb_build_object(
      'id', j.id, 'title', j.job_title, 'department', jsonb_build_object('id', d.id, 'name', d.name),
      'opensAt', j.opens_at, 'closesAt', j.closes_at, 'status', j.status
    ) as posting,
    case when d."canReview" then
      (select count(*) from public."Applicants" a where a."jobID" = j.id)
    end as "applicantCount"
    from public."Jobs" j join departments d on d.id = j.department_id
    where j.status in ('open', 'closed')
  )
  select jsonb_build_object(
    'departments', coalesce((select jsonb_agg(d order by d.name, d.id) from departments d), '[]'),
    'positions', coalesce((select jsonb_agg(p order by p.posting->>'id') from positions p), '[]'),
    'now', now()
  )
$$;
revoke all on function public.recruitment_positions(uuid[], uuid[]) from public, anon, authenticated;
grant execute on function public.recruitment_positions(uuid[], uuid[]) to service_role;

create function public.create_recruitment_posting(department_ids uuid[], posting jsonb)
returns table (id uuid) language sql security invoker set search_path = '' as $$
  insert into public."Jobs" as j
    (department_id, job_title, summary, description, status, opens_at, closes_at, application_url, questions)
  select (posting->>'departmentId')::uuid, posting->>'title', posting->>'summary',
    posting->>'description', 'open', now(), (posting->>'closesAt')::timestamptz,
    posting->>'applicationUrl', '[]'::jsonb
  where (posting->>'departmentId')::uuid = any(department_ids)
  returning j.id
$$;
revoke all on function public.create_recruitment_posting(uuid[], jsonb) from public, anon, authenticated;
grant execute on function public.create_recruitment_posting(uuid[], jsonb) to service_role;

-- The public catalog always observes the posting window.
create view public.open_recruitment_postings with (security_invoker = true) as
select j.id, j.job_title as title, j.description, j.summary, j.status,
       j.opens_at as "opensAt", j.closes_at as "closesAt",
       j.application_url as "applicationUrl", j.questions,
       jsonb_build_object('id', d.id, 'name', d.name) as department
from public."Jobs" j
join public.recruitment_departments d on d.id = j.department_id
where j.status = 'open' and j.opens_at <= now() and now() < j.closes_at;
revoke all on public.open_recruitment_postings from public, anon, authenticated;
grant select on public.open_recruitment_postings to anon, authenticated;

commit;
