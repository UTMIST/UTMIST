begin;

alter table public."Jobs"
  add column resume_required boolean not null default false,
  add constraint recruitment_resume_requirement_native_only
    check (application_url is null or not resume_required),
  add column application_path text,
  add constraint recruitment_application_path_format check (
    length(application_path) <= 200
    and application_path ~ '^[a-z0-9]+(-[a-z0-9]+)*/[a-z0-9]+(-[a-z0-9]+)*$'
  );
create unique index recruitment_application_path_unique on public."Jobs" (application_path);

create function public.assign_recruitment_posting_path()
returns trigger language plpgsql set search_path = '' as $$
declare
  department_slug text;
  job_slug text;
  base_path text;
  available_path text;
  suffix integer := 2;
begin
  if tg_op = 'UPDATE' then
    if old.application_path is not null then
      new.application_path := old.application_path;
      return new;
    end if;
  end if;
  new.application_path := null;
  if new.status = 'draft' then return new; end if;

  select trim(both '-' from left(regexp_replace(lower(d.name), '[^a-z0-9]+', '-', 'g'), 60))
    into department_slug from public.recruitment_departments d where d.id = new.department_id;
  department_slug := coalesce(nullif(department_slug, ''), 'department');
  job_slug := trim(both '-' from left(regexp_replace(lower(new.job_title), '[^a-z0-9]+', '-', 'g'), 100));
  base_path := department_slug || '/' || coalesce(nullif(job_slug, ''), 'position');

  -- Serialize allocation for matching department slugs, including titles that
  -- already end in a number. The unique index guards the persisted result.
  perform pg_advisory_xact_lock(hashtextextended('recruitment-path/' || department_slug, 0));
  available_path := base_path;
  while exists (select from public."Jobs" j where j.application_path = available_path) loop
    available_path := base_path || '-' || suffix::text;
    suffix := suffix + 1;
  end loop;
  new.application_path := available_path;
  return new;
end $$;

revoke all on function public.assign_recruitment_posting_path() from public, anon, authenticated;
create trigger recruitment_posting_path before insert or update on public."Jobs"
  for each row execute function public.assign_recruitment_posting_path();

do $$
declare
  job_id uuid;
begin
  for job_id in select id from public."Jobs" where status <> 'draft' order by created_at, id loop
    update public."Jobs" set application_path = null where id = job_id;
  end loop;
end $$;

-- Keep the original catalog shape for clients that submit strict posting snapshots.
create view public.open_recruitment_postings_with_resume_requirement
  with (security_invoker = true) as
select p.*, j.resume_required as "resumeRequired", j.application_path as "applicationPath"
from public.open_recruitment_postings p join public."Jobs" j on j.id = p.id;

revoke all on public.open_recruitment_postings_with_resume_requirement
  from public, anon, authenticated;
grant select on public.open_recruitment_postings_with_resume_requirement
  to anon, authenticated, service_role;

-- Closed postings keep their links so signed-in candidates can recover receipts.
create function public.recruitment_posting_link(posting_key text, department_ids uuid[] default null)
returns table (id uuid, "applicationPath" text) language sql stable security invoker set search_path = '' as $$
  select j.id, j.application_path from public."Jobs" j
  where j.application_path is not null
    and (j.application_path = posting_key or j.id::text = posting_key)
    and (department_ids is null or j.department_id = any(department_ids))
$$;

create unique index recruitment_review_reference_unique on public."Applicants"
  (left(encode(sha256(uuid_send(id)), 'hex'), 24)) where profile_snapshot is not null;

create function public.recruitment_review_application_id(department_ids uuid[], review_key text)
returns uuid language sql stable security invoker set search_path = '' as $$
  select a.id from public."Applicants" a join public."Jobs" j on j.id = a."jobID"
  where j.department_id = any(department_ids)
    and a.posting_snapshot#>>'{department,id}' = j.department_id::text
    and a.profile_snapshot is not null
    and left(encode(sha256(uuid_send(a.id)), 'hex'), 24) = substr(review_key, 8)
$$;

revoke all on function public.recruitment_posting_link(text,uuid[]),
  public.recruitment_review_application_id(uuid[],text) from public, anon, authenticated;
grant execute on function public.recruitment_posting_link(text,uuid[]),
  public.recruitment_review_application_id(uuid[],text) to service_role;

create or replace function public.recruitment_positions(department_ids uuid[])
returns jsonb language sql stable security invoker set search_path = '' as $$
  with departments as (
    select d.id, d.name
    from public.recruitment_departments d
    where d.id = any(department_ids)
  ), positions as (
    select jsonb_build_object(
      'id', j.id, 'title', j.job_title, 'department', jsonb_build_object('id', d.id, 'name', d.name),
      'opensAt', j.opens_at, 'closesAt', j.closes_at, 'status', j.status, 'applicationPath', j.application_path
    ) as posting,
    -- The review queue lists snapshots. Any existing application locks the questions.
    (select count(*) from public."Applicants" a
      where a."jobID" = j.id and a.profile_snapshot is not null
        and a.posting_snapshot#>>'{department,id}' = j.department_id::text) as "applicantCount",
    jsonb_build_object(
      'summary', j.summary, 'description', j.description,
      'applicationUrl', j.application_url, 'questions', j.questions,
      'resumeRequired', j.resume_required,
      'questionsLocked', exists (select from public."Applicants" a where a."jobID" = j.id)
    ) as details
    from public."Jobs" j join departments d on d.id = j.department_id
    where j.status in ('open', 'closed')
  )
  select jsonb_build_object(
    'departments', coalesce((select jsonb_agg(d order by d.name, d.id) from departments d), '[]'),
    'positions', coalesce((select jsonb_agg(p order by p.posting->>'id') from positions p), '[]'),
    'now', now()
  )
$$;

create or replace function public.create_recruitment_posting(department_ids uuid[], posting jsonb)
returns table (id uuid) language sql security invoker set search_path = '' as $$
  insert into public."Jobs" as j
    (department_id, job_title, summary, description, status, opens_at, closes_at, application_url, questions, resume_required)
  select (posting->>'departmentId')::uuid, posting->>'title', posting->>'summary',
    posting->>'description', 'open', now(), (posting->>'closesAt')::timestamptz,
    posting->>'applicationUrl', coalesce(posting->'questions', '[]'::jsonb),
    coalesce((posting->>'resumeRequired')::boolean, false)
  where (posting->>'departmentId')::uuid = any(department_ids) and posting ? 'applicationUrl'
  returning j.id
$$;

create or replace function public.edit_recruitment_posting(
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
    application_url = coalesce(patch->>'application_url', j.application_url),
    resume_required = coalesce((patch->>'resume_required')::boolean,
      case when patch ? 'application_url' then false else j.resume_required end)
  where j.id = current_job.id
  returning j.id;
end $$;

create or replace function public.submit_recruitment_application(
  candidate_id uuid, posting_id uuid, expected_profile jsonb, expected_posting jsonb,
  responses jsonb, pdf_base64 text
) returns table (id uuid, "submittedAt" timestamptz, created boolean)
language plpgsql security invoker set search_path = '' as $$
declare
  profile jsonb;
  posting jsonb;
  questions jsonb;
begin
  -- Cooperate with edit_recruitment_posting's exclusive row lock. A retry
  -- after the close time can still recover the original receipt.
  perform 1 from public."Jobs" j where j.id = posting_id for share;
  return query select r.*, false from public.recruitment_receipt(candidate_id, posting_id) r;
  if found then return; end if;

  select to_jsonb(p) - 'applicationPath' into posting from public.open_recruitment_postings_with_resume_requirement p
    where p.id = posting_id and p."applicationUrl" is null
      and p."opensAt" <= clock_timestamp() and clock_timestamp() < p."closesAt";
  -- Clients that predate the setting can still submit to optional roles.
  if posting is null or posting is distinct from ('{"resumeRequired":false}'::jsonb || expected_posting) then
    raise sqlstate 'PT409' using message = 'Posting changed or closed';
  end if;
  if (posting->>'resumeRequired')::boolean and pdf_base64 is null then
    raise sqlstate 'PT422' using message = 'Resume required';
  end if;
  -- Keep optional submissions readable by existing reviewers during rollout.
  if not (posting->>'resumeRequired')::boolean then
    posting := posting - 'resumeRequired';
  end if;
  questions := posting->'questions';

  select jsonb_build_object(
    'id', u.id, 'name', u.name, 'email', u.email, 'phone', coalesce(u.phone, ''), 'year', u.year,
    'education', jsonb_build_object('school', u.education->>'school',
      'fieldOfStudy', u.education->>'fieldOfStudy', 'graduationYear', u.education->>'graduationYear')
  ) into profile from public."user" u where u.id = candidate_id;
  if profile is null or profile is distinct from expected_profile then
    raise sqlstate 'PT409' using message = 'Profile changed';
  end if;
  if exists (select from unnest(array[profile->>'name', profile->>'email', profile->>'year',
      profile#>>'{education,school}', profile#>>'{education,fieldOfStudy}']) field
      where coalesce(field, '') !~ '[^[:space:]]') then
    raise sqlstate '23514' using message = 'Incomplete profile';
  end if;

  -- Require one response per prompt in display order, including empty
  -- optional responses. Never interpolate an answer into a database error.
  if jsonb_typeof(responses) is distinct from 'array' then
    raise sqlstate '23514' using message = 'Invalid responses';
  end if;
  if jsonb_array_length(responses) <> jsonb_array_length(questions) or exists (
    select from jsonb_array_elements(questions) with ordinality as q(item, n)
    cross join lateral (select responses->(q.n::int - 1) as item) a
    where not public.recruitment_text_fields(a.item, array['questionId','answer'])
      or a.item->>'questionId' is distinct from q.item->>'id'
      or length(a.item->>'answer') > 5000
      or ((q.item->>'required')::boolean and a.item->>'answer' !~ '[^[:space:]]')
  ) then
    raise sqlstate '23514' using message = 'Check application answers';
  end if;

  return query
    insert into public."Applicants" as a
      ("userID", "jobID", profile_snapshot, posting_snapshot, answers, resume_pdf)
    values (candidate_id, posting_id, profile, posting, responses, decode(pdf_base64, 'base64'))
    on conflict ("userID", "jobID") where profile_snapshot is not null do nothing
    returning a.id, a.created_at, true;
  if not found then
    return query select r.*, false from public.recruitment_receipt(candidate_id, posting_id) r;
  end if;
end $$;

alter table public."Applicants"
  add column confirmation_email_status text check (confirmation_email_status in ('pending', 'sent')),
  add column confirmation_email_attempted_at timestamptz;

-- Leave submissions created before rollout out of the delivery flow.
alter table public."Applicants" alter column confirmation_email_status set default 'pending';
grant update (confirmation_email_status, confirmation_email_attempted_at) on public."Applicants" to service_role;

create function public.claim_recruitment_application_confirmation(
  candidate_id uuid, application_id uuid, verified_email text
) returns jsonb language sql security invoker set search_path = '' as $$
  update public."Applicants" a
  set confirmation_email_attempted_at = clock_timestamp()
  where a.id = application_id and a."userID" = candidate_id
    and a.confirmation_email_status = 'pending'
    and lower(a.profile_snapshot->>'email') = lower(verified_email)
    -- The provider retains idempotency keys for a day. Stay inside that window.
    and a.created_at > clock_timestamp() - interval '23 hours'
    and (a.confirmation_email_attempted_at is null
      or a.confirmation_email_attempted_at <= clock_timestamp() - interval '1 minute')
  returning jsonb_build_object(
    'profile', a.profile_snapshot, 'posting', a.posting_snapshot,
    'answers', a.answers, 'hasResume', a.resume_pdf is not null, 'submittedAt', a.created_at
  )
$$;

create function public.mark_recruitment_application_confirmation_sent(application_id uuid)
returns void language sql security invoker set search_path = '' as $$
  update public."Applicants" a
  set confirmation_email_status = 'sent'
  where a.id = application_id and a.confirmation_email_status = 'pending'
    and a.confirmation_email_attempted_at is not null
$$;

revoke all on function public.claim_recruitment_application_confirmation(uuid,uuid,text),
  public.mark_recruitment_application_confirmation_sent(uuid) from public, anon, authenticated;
grant execute on function public.claim_recruitment_application_confirmation(uuid,uuid,text),
  public.mark_recruitment_application_confirmation_sent(uuid) to service_role;

commit;
