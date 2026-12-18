begin;

create or replace function public.recruitment_positions(department_ids uuid[])
returns jsonb language sql stable security invoker set search_path = '' as $$
  with departments as (
    select d.id, d.name
    from public.recruitment_departments d
    where d.id = any(department_ids)
  ), positions as (
    select jsonb_build_object(
      'id', j.id, 'title', j.job_title, 'department', jsonb_build_object('id', d.id, 'name', d.name),
      'opensAt', j.opens_at, 'closesAt', j.closes_at, 'status', j.status
    ) as posting,
    -- The review queue lists snapshots. Any existing application locks the questions.
    (select count(*) from public."Applicants" a
      where a."jobID" = j.id and a.profile_snapshot is not null
        and a.posting_snapshot#>>'{department,id}' = j.department_id::text) as "applicantCount",
    jsonb_build_object(
      'summary', j.summary, 'description', j.description,
      'applicationUrl', j.application_url, 'questions', j.questions,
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

commit;
