begin;

-- A null destination selects the UTMIST form. All existing published jobs
-- have an HTTPS destination and continue to send applicants there.
alter table public."Jobs"
  drop constraint recruitment_posting_publishable,
  add constraint recruitment_posting_publishable check (
    status = 'draft' or (
      department_id is not null and
      opens_at is not null and closes_at is not null and
      btrim(job_title) <> '' and btrim(description) <> '' and
      summary is not null and btrim(summary) <> '' and
      questions is not null and public.valid_recruitment_questions(questions)
    )
  );

create or replace function public.create_recruitment_posting(department_ids uuid[], posting jsonb)
returns table (id uuid) language sql security invoker set search_path = '' as $$
  insert into public."Jobs" as j
    (department_id, job_title, summary, description, status, opens_at, closes_at, application_url, questions)
  select (posting->>'departmentId')::uuid, posting->>'title', posting->>'summary',
    posting->>'description', 'open', now(), (posting->>'closesAt')::timestamptz,
    posting->>'applicationUrl', coalesce(posting->'questions', '[]'::jsonb)
  where (posting->>'departmentId')::uuid = any(department_ids) and posting ? 'applicationUrl'
  returning j.id
$$;

-- Keep legacy rows intact. Never manufacture a historical snapshot from a
-- current profile. An attachment has exactly the lifetime of its application.
alter table public."Applicants"
  add column profile_snapshot jsonb,
  add column posting_snapshot jsonb,
  add column resume_pdf bytea check (octet_length(resume_pdf) between 1 and 2097152);
create unique index recruitment_one_submission
  on public."Applicants" ("userID", "jobID") where profile_snapshot is not null;
grant select, insert on public."Applicants" to service_role;
grant select (id, name, email, year, phone, education) on public."user" to service_role;
grant select on public.open_recruitment_postings to service_role;

create function public.recruitment_receipt(candidate_id uuid, posting_id uuid)
returns table (id uuid, "submittedAt" timestamptz)
language sql stable security invoker set search_path = '' as $$
  select a.id, a.created_at from public."Applicants" a
  where a."userID" = candidate_id and a."jobID" = posting_id and a.profile_snapshot is not null
$$;

-- Only the server can supply candidate_id. Browser-supplied versions are
-- preconditions. Both snapshots come from the database.
create function public.submit_recruitment_application(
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

  select to_jsonb(p) into posting from public.open_recruitment_postings p
    where p.id = posting_id and p."applicationUrl" is null
      and p."opensAt" <= clock_timestamp() and clock_timestamp() < p."closesAt";
  if posting is null or posting is distinct from expected_posting then
    raise sqlstate 'PT409' using message = 'Posting changed or closed';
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

-- List, detail and export all use the same scope. The snapshot department
-- must still own the job. No live profile join and no PDF in the result.
create function public.recruitment_applications(
  department_ids uuid[], application_id uuid default null, export_ids uuid[] default null
) returns jsonb language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', a.id, 'submittedAt', a.created_at,
    'candidate', case when application_id is null then a.profile_snapshot - 'phone'
                      else a.profile_snapshot end,
    'posting', case when application_id is null then a.posting_snapshot ||
        '{"description":"","summary":"","questions":[]}'::jsonb else a.posting_snapshot end,
    'hasResume', a.resume_pdf is not null,
    'answers', case when application_id is not null then a.answers else '[]'::jsonb end,
    'note', case when application_id is not null or export_ids is not null then a.notes end,
    'decision', a.acceptance_status, 'interview', a.interview_status
  ) order by a.created_at, a.id), '[]'::jsonb)
  from public."Applicants" a join public."Jobs" j on j.id = a."jobID"
  where j.department_id = any(department_ids)
    and a.posting_snapshot#>>'{department,id}' = j.department_id::text
    and a.profile_snapshot is not null
    and (application_id is null or a.id = application_id)
    and (export_ids is null or a.id = any(export_ids))
$$;

create function public.recruitment_resume(department_ids uuid[], application_id uuid)
returns text language sql stable security invoker set search_path = '' as $$
  select encode(a.resume_pdf, 'base64')
  from public."Applicants" a join public."Jobs" j on j.id = a."jobID"
  where j.department_id = any(department_ids)
    and a.posting_snapshot#>>'{department,id}' = j.department_id::text
    and a.profile_snapshot is not null and a.id = application_id
$$;

revoke all on function public.recruitment_receipt(uuid,uuid),
  public.submit_recruitment_application(uuid,uuid,jsonb,jsonb,jsonb,text),
  public.recruitment_applications(uuid[],uuid,uuid[]),
  public.recruitment_resume(uuid[],uuid) from public, anon, authenticated;
grant execute on function public.recruitment_receipt(uuid,uuid),
  public.submit_recruitment_application(uuid,uuid,jsonb,jsonb,jsonb,text),
  public.recruitment_applications(uuid[],uuid,uuid[]),
  public.recruitment_resume(uuid[],uuid) to service_role;
commit;
