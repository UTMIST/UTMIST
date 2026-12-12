begin;

create table public.recruitment_departments (
  id text primary key check (length(id) <= 64 and id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null
);
alter table public.recruitment_departments enable row level security;
revoke all on table public.recruitment_departments from public, anon, authenticated;

-- Existing postings remain unassigned until W1 maps them explicitly.
alter table public."Jobs"
  add column department_id text references public.recruitment_departments (id);
create index recruitment_jobs_department_idx on public."Jobs" (department_id);
-- A browser must not be able to reparent a posting to change review access.
revoke insert, update, delete, truncate on table public."Jobs" from public, anon, authenticated;

alter table public."Applicants"
  add column if not exists notes text,
  add column resume_object_key text;
alter table public."Applicants" enable row level security;
revoke all on table public."Applicants" from public, anon, authenticated;
create policy recruitment_applicants_server_only on public."Applicants"
  as restrictive for all to anon, authenticated using (false) with check (false);

-- Preserve the website admin guard even if profile policy permits a user to
-- edit their own row or a client submits extra profile fields.
create function public.protect_website_admin() returns trigger
language plpgsql set search_path = ''
as $function$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      if coalesce(new.admin, false) then
        raise insufficient_privilege using message = 'Website admin is managed by staff';
      end if;
    elsif new.admin is distinct from old.admin then
      raise insufficient_privilege using message = 'Website admin is managed by staff';
    end if;
  end if;
  return new;
end
$function$;
revoke all on function public.protect_website_admin() from public, anon, authenticated;
create trigger protect_website_admin before insert or update of admin on public."user"
  for each row execute function public.protect_website_admin();

-- The deployed schema already has both foreign keys. Resolve their actual
-- column names during migration so the access layer uses those relationships.
do $migration$
declare
  applicant_key name;
  applicant_job name;
  job_key name;
  applicant_user name;
  user_key name;
begin
  select a.attname into strict applicant_key
    from pg_catalog.pg_constraint c
    join pg_catalog.pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    where c.contype = 'p' and c.conrelid = 'public."Applicants"'::regclass
      and cardinality(c.conkey) = 1;

  select a.attname, b.attname into strict applicant_job, job_key
    from pg_catalog.pg_constraint c
    join pg_catalog.pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    join pg_catalog.pg_attribute b on b.attrelid = c.confrelid and b.attnum = c.confkey[1]
    where c.contype = 'f' and c.conrelid = 'public."Applicants"'::regclass
      and c.confrelid = 'public."Jobs"'::regclass and cardinality(c.conkey) = 1;

  select a.attname, b.attname into strict applicant_user, user_key
    from pg_catalog.pg_constraint c
    join pg_catalog.pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    join pg_catalog.pg_attribute b on b.attrelid = c.confrelid and b.attnum = c.confkey[1]
    where c.contype = 'f' and c.conrelid = 'public."Applicants"'::regclass
      and c.confrelid = 'public."user"'::regclass and cardinality(c.conkey) = 1;

  execute format($ddl$
    create view public.recruitment_staff_applications as
    select a.%1$I::text as id, j.department_id,
      coalesce(to_jsonb(a)->>'name', u.name, '') as name,
      coalesce(to_jsonb(j)->>'title', to_jsonb(j)->>'name', '') as role,
      coalesce(to_jsonb(a)->>'applicationStatus', to_jsonb(a)->>'application_status',
               to_jsonb(a)->>'acceptanceStatus', to_jsonb(a)->>'acceptance_status', '') as application_status,
      coalesce(to_jsonb(a)->>'interviewStatus', to_jsonb(a)->>'interview_status', '') as interview_status,
      coalesce(to_jsonb(a)->>'email', u.email, '') as email,
      coalesce(to_jsonb(a)->>'phone', '') as phone,
      coalesce(to_jsonb(a)->>'school', '') as school,
      coalesce(to_jsonb(a)->>'major', '') as major,
      coalesce(to_jsonb(a)->>'year', u.year::text, '') as year,
      coalesce(to_jsonb(a)->'questions', '[]'::jsonb) as questions,
      coalesce(a.notes, '') as notes,
      a.resume_object_key
    from public."Applicants" a
    join public."Jobs" j on j.%2$I = a.%3$I
    left join public."user" u on u.%4$I = a.%5$I
    where j.department_id is not null
  $ddl$, applicant_key, job_key, applicant_job, user_key, applicant_user);

  execute format($ddl$
    create function public.recruitment_save_notes(
      application_id text, allowed_departments text[], new_notes text
    ) returns boolean
    language sql security definer set search_path = ''
    as $function$
      with scoped as materialized (
        select a.%1$I as id
        from public."Applicants" a
        join public."Jobs" j on j.%2$I = a.%3$I
        where a.%1$I::text = $1
          and j.department_id = any($2)
        for update of a
        for share of j
      ), saved as (
        update public."Applicants" a
        set notes = $3
        from scoped
        where a.%1$I = scoped.id and length($3) <= 10000
        returning true
      )
      select exists (select 1 from saved)
    $function$
  $ddl$, applicant_key, job_key, applicant_job);
end
$migration$;

revoke all on table public.recruitment_staff_applications from public, anon, authenticated, service_role;
grant select on table public.recruitment_staff_applications to service_role;
revoke all on function public.recruitment_save_notes(text, text[], text) from public, anon, authenticated, service_role;
grant execute on function public.recruitment_save_notes(text, text[], text) to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('recruitment-resumes', 'recruitment-resumes', false, 10485760, array['application/pdf']);

-- Keep broader storage policies for other uploads from covering review files.
create policy recruitment_resumes_server_only on storage.objects
  as restrictive for all to anon, authenticated
  using (bucket_id <> 'recruitment-resumes')
  with check (bucket_id <> 'recruitment-resumes');
create policy recruitment_resume_bucket_server_only on storage.buckets
  as restrictive for all to anon, authenticated
  using (id <> 'recruitment-resumes')
  with check (id <> 'recruitment-resumes');

commit;
