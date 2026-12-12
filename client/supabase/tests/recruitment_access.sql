-- Run with psql -v ON_ERROR_STOP=1 against an empty, disposable database.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role bypassrls;
  end if;
end
$$;
create schema storage;
create table storage.buckets (
  id text primary key, name text, public boolean, file_size_limit integer, allowed_mime_types text[]
);
alter table storage.buckets enable row level security;
create table storage.objects (bucket_id text, name text);
alter table storage.objects enable row level security;
grant usage on schema storage to authenticated;
grant select on table storage.objects to authenticated;
grant select, update on table storage.buckets to authenticated;
create policy existing_broad_policy on storage.objects to authenticated using (true);
create policy existing_bucket_policy on storage.buckets to authenticated using (true) with check (true);

create table public."user" (id bigint primary key, name text, email text, year text, admin boolean default false);
create table public."Jobs" (job_id bigint primary key, title text);
create table public."Applicants" (
  application_id bigint primary key,
  job_ref bigint references public."Jobs" (job_id),
  candidate_id bigint references public."user" (id),
  notes text
);
grant all on public."Applicants", public."Jobs", public."user" to anon, authenticated;
insert into public."user" (id, name) values (1, 'Synthetic Candidate');
insert into public."Jobs" values (101, 'Research Intern'), (102, 'Engineering Intern'), (103, 'Unassigned');
insert into public."Applicants" values (1, 101, 1, 'first'), (2, 102, 1, 'second'), (3, 103, 1, 'legacy');

\ir ../migrations/20261211000000_recruitment_access.sql

insert into public.recruitment_departments values ('research', 'Research'), ('engineering', 'Engineering');
update public."Jobs" set department_id = 'research' where job_id = 101;
update public."Jobs" set department_id = 'engineering' where job_id = 102;
insert into storage.objects values ('recruitment-resumes', '1/resume.pdf'), ('other', 'visible.pdf');

set role authenticated;
do $$
begin
  if has_table_privilege('public."Applicants"', 'SELECT,UPDATE') or
     has_table_privilege('public."Jobs"', 'INSERT,UPDATE,DELETE') or
     has_table_privilege('public.recruitment_staff_applications', 'SELECT') or
     has_function_privilege('public.recruitment_save_notes(text,text[],text)', 'EXECUTE') then
    raise exception 'Browser role can bypass the recruitment server';
  end if;
  if exists (select 1 from storage.objects where bucket_id = 'recruitment-resumes') or
     not exists (select 1 from storage.objects where bucket_id = 'other') then
    raise exception 'Recruitment storage policy was not isolated';
  end if;
  update storage.buckets set public = true where id = 'recruitment-resumes';
  if found then
    raise exception 'Browser role made the review bucket public';
  end if;
  begin
    update public."user" set admin = true where id = 1;
    raise exception 'Self-elevation succeeded';
  exception when insufficient_privilege then
    null;
  end;
end
$$;
reset role;

set role service_role;
do $$
begin
  if (select array_agg(id) from public.recruitment_staff_applications where department_id = 'research')
       is distinct from array['1'] then
    raise exception 'Posting department did not scope the read';
  end if;
  if public.recruitment_save_notes('2', array['research'], 'wrong') or
     public.recruitment_save_notes('3', array['research'], 'wrong') or
     public.recruitment_save_notes('1', array[]::text[], 'wrong') or
     not public.recruitment_save_notes('1', array['research'], 'reviewed') then
    raise exception 'Posting department did not scope the update';
  end if;
end
$$;
reset role;

do $$
begin
  if (select array_agg(notes order by application_id) from public."Applicants")
       is distinct from array['reviewed', 'second', 'legacy'] then
    raise exception 'Scoped update modified an unrelated or legacy application';
  end if;
end
$$;
