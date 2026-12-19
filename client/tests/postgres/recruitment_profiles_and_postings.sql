-- Run with psql -X on a fresh, disposable PostgreSQL 15+ cluster.
\set ON_ERROR_STOP on
-- Refuse to initialize an existing application database.
do $$ begin
  if to_regnamespace('auth') is not null or to_regclass('public."user"') is not null then
    raise exception 'Use an empty disposable database';
  end if;
  if not exists (select from pg_roles where rolname = 'service_role') then create role service_role bypassrls; end if;
  if not exists (select from pg_roles where rolname = 'anon') then create role anon; end if;
  if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
end $$;
create schema auth;
create function auth.uid() returns uuid language sql stable as
$$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated;

-- Reproduce the relevant pre-migration schema and grants, including the
-- Applicants foreign key and the existing admin-only Jobs policy.
create table public."user" (
  id uuid primary key, email text, name text,
  year text check (lower(year) in ('1', '2', '3', '4', '5+', 'masters', 'phd')),
  admin boolean not null default false,
  created_at timestamptz default now(), updated_at timestamp, resume_upload timestamptz,
  bio text, title text, linkedin text, github text, twitter text, discord text,
  organization text, avatar text, calendly text
);
create table public.department_page (id uuid primary key, name text not null);
create table public."Jobs" (
  id uuid primary key default gen_random_uuid(), job_title text not null,
  created_at timestamptz default now(), description text not null, questions jsonb
);
create table public."Applicants" (
  "jobID" uuid not null references public."Jobs"(id), id uuid primary key default gen_random_uuid(),
  "userID" uuid not null references public."user"(id), created_at timestamptz not null default now(),
  answers jsonb, notes text, acceptance_status text, interview_status text not null default 'PENDING'
);
grant all on public."user", public."Jobs" to anon, authenticated;
alter table public."user" enable row level security;
create policy "Users can view own record" on public."user" for select using (auth.uid() = id);
create policy "Users can update own record" on public."user" for update using (auth.uid() = id);
create policy "Users cannot change admin" on public."user" for update to authenticated
  using (true) with check (admin = (select u.admin from public."user" u where u.id = u.id));
alter table public."Jobs" enable row level security;
create policy "Authenticated Access" on public."Jobs" for all to authenticated
  using (exists (select 1 from public."user" where id = auth.uid() and admin))
  with check (exists (select 1 from public."user" where id = auth.uid() and admin));

alter table public."Applicants" enable row level security;
grant all on public."Applicants" to authenticated;
create policy "Admin Access" on public."Applicants" for all to authenticated
  using (exists (select 1 from public."user" where id = auth.uid() and admin));

insert into public."user" (id, name, admin) values
  ('00000000-0000-4000-8000-000000000001','Candidate',false),
  ('00000000-0000-4000-8000-000000000002','Editor',true);
insert into public.department_page values ('00000000-0000-4000-8000-000000000003','Academics');
insert into public."Jobs" (id, job_title, description, questions) values
  ('00000000-0000-4000-8000-000000000004','Researcher','Research role','{"legacy":"question"}');
insert into public."Applicants" ("jobID","userID")
  values ('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000001');

\ir ../../supabase/migrations/20261213000000_recruitment_profiles_and_postings.sql
\ir ../../supabase/migrations/20261217000000_allow_pey_study_year.sql
\ir ../../supabase/migrations/20261217010000_recruitment_applications.sql
\ir ../../supabase/migrations/20261217020000_recruitment_review_queue.sql
\ir ../../supabase/migrations/20261217030000_count_reviewable_recruitment_applications.sql
\ir ../../supabase/migrations/20261217040000_recruitment_position_edit_details.sql
\ir ../../supabase/migrations/20261218020000_recruitment_application_updates.sql
\ir ../../supabase/migrations/20261218030000_use_current_posting_title_in_review_queue.sql
\ir ../../supabase/migrations/20261218040000_normalize_recruitment_review_statuses.sql
\ir ../../supabase/migrations/20261218050000_recruitment_candidate_name_parts.sql

begin;
create function pg_temp.expect(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is distinct from true then raise exception 'Failed: %', label; end if;
end $$;

select pg_temp.expect((select count(*) = 1 from public."Applicants" a join public."Jobs" j
  on j.id = a."jobID" where j.questions = '{"legacy":"question"}' and j.status = 'draft'),
  'existing job, legacy questions, and applicant relationship survive');

select pg_temp.expect(not public.valid_recruitment_destination('https://999.999.999.999/apply')
  and not public.valid_recruitment_destination('https://forms..example.org/apply')
  and public.valid_recruitment_destination('https://forms.example.org:8443/apply')
  and public.valid_recruitment_destination('https://[::1]:8443/apply'),
  'validate DNS names, IP literals and ports');

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
select pg_temp.expect((select name = 'Candidate' and first_name is null and last_name is null from public."user"),
  'existing names survive without assigning name parts');
update public."user" set name = 'New name', first_name = 'New', last_name = 'name',
  phone = '555-0100', year = 'PEY',
  education = '{"school":"Example University","fieldOfStudy":"Math","educationLevel":"","graduationMonth":"","graduationYear":"2028"}';
select pg_temp.expect((select year = 'PEY' and education->>'fieldOfStudy' = 'Math' from public."user"),
  'a candidate can save a full co-op profile');
select pg_temp.expect((select name = 'New name' and first_name = 'New' and last_name = 'name' from public."user"),
  'a candidate can update their own name parts');
do $$
declare
  study_year text;
begin
  foreach study_year in array array['1','2','3','4','5+','masters','phd'] loop
    update public."user" set year = study_year;
  end loop;
  begin
    update public."user" set year = 'unsupported';
    raise exception 'unexpected year accepted';
  exception when check_violation then null;
  end;
end $$;
select pg_temp.expect((select count(*) = 1 and min(name) = 'New name' from public."user"),
  'candidate reads and updates own row only');
select pg_temp.expect(not exists (select from information_schema.columns where table_schema = 'public' and table_name = 'user' and column_name = 'admin')
  and not has_column_privilege(current_user, 'public.user', 'id', 'UPDATE')
  and not has_table_privilege(current_user, 'public.user', 'INSERT')
  and not has_table_privilege(current_user, 'public.recruitment_departments', 'INSERT'),
  'identity, admin and department writes are unavailable');
select pg_temp.expect((select count(*) = 0 from public."Jobs"), 'candidate cannot read draft');
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
select pg_temp.expect((select name = 'Editor' from public."user"), 'other profile preserved');
select pg_temp.expect(not has_table_privilege(current_user, 'public."Jobs"', 'UPDATE')
  and not has_table_privilege(current_user, 'public."Applicants"', 'SELECT')
  and not has_function_privilege(current_user, 'public.edit_recruitment_posting(uuid,uuid[],jsonb)', 'EXECUTE'),
  'former admin cannot edit postings or read applicants directly');
reset role;
update public."Jobs" set department_id = '00000000-0000-4000-8000-000000000003';
select pg_temp.expect((select questions = '{"legacy":"question"}' and status = 'draft'
  from public."Jobs"), 'assigning a department preserves unpublished legacy content');
update public."Jobs" set summary = 'Open job', status = 'open', questions = '[{"id":"why","prompt":"Why?","required":true}]',
  opens_at = now() - interval '1 day', closes_at = now() + interval '1 day',
  application_url = 'https://example.org/apply?role=research';
insert into public."Jobs" (job_title, description, status, department_id, questions,
  summary, opens_at, closes_at, application_url)
select s, s, 'open', department_id, questions, summary, starts, ends, application_url
from public."Jobs" cross join (values
  ('future', now() + interval '1 day', now() + interval '2 days'),
  ('ended', now() - interval '2 days', now())
) windows(s, starts, ends);
select pg_temp.expect((select count(*) = 1 from public.open_recruitment_postings),
  'admin public view also observes the application window');
do $$
begin
  begin
    update public."Jobs" set closes_at = 'infinity';
    raise exception 'Published job accepted infinite closing time';
  exception when check_violation then null; end;
  begin
    update public."Jobs" set opens_at = '-infinity';
    raise exception 'Published job accepted infinite opening time';
  exception when check_violation then null; end;
  begin
    update public."Jobs" set department_id = null;
    raise exception 'Published job accepted a missing department';
  exception when check_violation then null; end;
  begin
    update public."Jobs" set application_url = 'invalid';
    raise exception 'Published job accepted an invalid destination';
  exception when check_violation then null; end;
  begin
    update public."Jobs" set questions = '[{"id":"x","prompt":"Q","required":true},{"id":"x","prompt":"R","required":false}]';
    raise exception 'Published job accepted duplicate question IDs';
  exception when check_violation then null; end;
end $$;

insert into public.recruitment_departments values ('00000000-0000-4000-8000-000000000005','Engineering');
set local role service_role;
select pg_temp.expect(not exists(select from public.edit_recruitment_posting(
  '00000000-0000-4000-8000-000000000004', '{00000000-0000-4000-8000-000000000005}', '{"summary":"other"}')),
  'a grant for another source department cannot edit the job');
select pg_temp.expect(not exists(select from public.edit_recruitment_posting(
  '00000000-0000-4000-8000-000000000004', '{00000000-0000-4000-8000-000000000003}',
  '{"department_id":"00000000-0000-4000-8000-000000000005"}')),
  'transfers require both departments');
select pg_temp.expect(exists(select from public.edit_recruitment_posting(
  '00000000-0000-4000-8000-000000000004', '{00000000-0000-4000-8000-000000000003}', '{"summary":"new summary"}')),
  'authorized posting updates work');
select pg_temp.expect((select summary = 'new summary' and job_title = 'Researcher' from public."Jobs"
  where id = '00000000-0000-4000-8000-000000000004'), 'partial edits preserve other fields');
do $$
declare
  allowed uuid[] := '{00000000-0000-4000-8000-000000000003,00000000-0000-4000-8000-000000000005}';
  patch jsonb;
begin
  foreach patch in array array[
    '{"department_id":"00000000-0000-4000-8000-000000000005"}'::jsonb,
    '{"questions":[{"id":"why","prompt":"Changed?","required":true}]}'::jsonb
  ] loop
    begin
      perform public.edit_recruitment_posting('00000000-0000-4000-8000-000000000004', allowed, patch);
      raise exception 'Existing applications lost department or question context';
    exception when sqlstate 'PT409' then null; end;
  end loop;
  perform pg_temp.expect(exists(select from public.edit_recruitment_posting(
    (select id from public."Jobs" where job_title = 'future'), allowed,
    '{"department_id":"00000000-0000-4000-8000-000000000005"}')),
    'a manager of both departments can move a job with no applicants');
end $$;
set local role anon;
select pg_temp.expect((select count(*) = 1 from public."Jobs"), 'public table reads respect the window');
select pg_temp.expect((select count(*) = 1 and min(department->>'name') = 'Academics'
  and min("applicationUrl") = 'https://example.org/apply?role=research'
  from public.open_recruitment_postings), 'public posting has its department and destination');
select pg_temp.expect(not has_table_privilege(current_user, 'public.user', 'SELECT')
  and not has_table_privilege(current_user, 'public."Jobs"', 'UPDATE'),
  'anonymous users only have posting reads');
select pg_temp.expect(not has_function_privilege(current_user, 'public.recruitment_positions(uuid[])', 'EXECUTE')
  and not has_function_privilege(current_user, 'public.create_recruitment_posting(uuid[],jsonb)', 'EXECUTE')
  and not has_table_privilege(current_user, 'public."Jobs"', 'INSERT'), 'no anonymous staff operations');
set local role authenticated;
select pg_temp.expect(not has_function_privilege(current_user, 'public.recruitment_positions(uuid[])', 'EXECUTE')
  and not has_function_privilege(current_user, 'public.create_recruitment_posting(uuid[],jsonb)', 'EXECUTE')
  and not has_table_privilege(current_user, 'public."Jobs"', 'INSERT'), 'no direct browser staff operations');

set local role service_role;
do $$
declare
  academics uuid[] := '{00000000-0000-4000-8000-000000000003}';
  engineering uuid[] := '{00000000-0000-4000-8000-000000000005}';
  body jsonb := jsonb_build_object(
    'title', 'Database role', 'departmentId', engineering[1], 'summary', 'Summary',
    'description', 'Details', 'closesAt', now() + interval '4 days',
    'applicationUrl', 'https://example.org/new'
  );
  created uuid;
  duplicate uuid;
  numbered uuid;
  workspace jsonb;
begin
  perform pg_temp.expect(not exists(select from public.create_recruitment_posting(academics, body)),
    'no creation outside granted departments');
  select id into created from public.create_recruitment_posting(engineering, body);
  select id into numbered from public.create_recruitment_posting(engineering, body || '{"title":"Database role 2"}');
  select id into duplicate from public.create_recruitment_posting(engineering, body);
  perform pg_temp.expect(
    (select "applicationPath" = 'engineering/database-role' from public.recruitment_posting_link(created::text))
      and (select id = numbered from public.recruitment_posting_link('engineering/database-role-2'))
      and (select id = duplicate from public.recruitment_posting_link('engineering/database-role-3'))
      and not exists(select from public.recruitment_posting_link('engineering/database-role', academics)),
    'allocate public paths, skip occupied numeric suffixes and limit scoped lookup');
  perform public.edit_recruitment_posting(duplicate, engineering, '{"job_title":"Renamed role","status":"closed"}');
  perform pg_temp.expect((select id = duplicate from public.recruitment_posting_link('engineering/database-role-3')),
    'the same path resolves after renaming and closing');
  perform pg_temp.expect(exists(select from public."Jobs" where id = created and questions = '[]'
    and status = 'open' and opens_at <= now() and closes_at > now()), 'new job opens immediately');
  perform public.edit_recruitment_posting(created, engineering, '{"status":"closed"}');
  perform public.edit_recruitment_posting(
    (select id from public."Jobs" where job_title = 'ended'), academics,
    jsonb_build_object('closes_at', now() + interval '2 days'));
  perform pg_temp.expect((select status = 'closed' from public."Jobs" where job_title = 'ended'),
    'extending an expired posting cannot silently republish it');
  workspace := public.recruitment_positions(academics);
  perform pg_temp.expect(jsonb_array_length(workspace->'departments') = 1
    and workspace->'positions' @> '[{"posting":{"title":"Researcher"},"applicantCount":0}]'
    and workspace->'positions' @> '[{"posting":{"title":"Researcher"},"details":{"questionsLocked":true,"applicationUrl":"https://example.org/apply?role=research"}}]'
    and not exists(select from jsonb_array_elements(workspace->'positions') row
      where row#>>'{posting,department,id}' <> academics[1]::text),
    'positions exclude legacy submissions from counts and omit other departments');
  workspace := public.recruitment_positions(academics || engineering);
  perform pg_temp.expect(jsonb_array_length(workspace->'departments') = 2
    and workspace->'positions' @> '[{"posting":{"title":"Database role","status":"closed"},"applicantCount":0,"details":{"summary":"Summary","description":"Details","questions":[],"questionsLocked":false,"resumeRequired":false}}]',
    'each granted department allows review and posting');
  perform pg_temp.expect(public.recruitment_positions('{}')->'positions' = '[]', 'revocation removes positions');
end $$;
set local role anon;
select pg_temp.expect(not exists(select from public.open_recruitment_postings where title = 'Database role'),
  'closed job vanishes from public listings');
\ir recruitment_applications.sql
rollback;
