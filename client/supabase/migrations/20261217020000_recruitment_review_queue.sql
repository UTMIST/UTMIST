begin;

create index recruitment_review_queue_by_job
  on public."Applicants" ("jobID", created_at, id) where profile_snapshot is not null;

create function public.recruitment_review_page(
  department_ids uuid[], filters jsonb, page_number integer, oldest_first boolean
) returns jsonb language sql stable security invoker set search_path = '' as $$
  with scoped as (
    select a.id, a.created_at, a.profile_snapshot, a.posting_snapshot, a."jobID",
      j.department_id, a.resume_pdf is not null as has_resume,
      a.acceptance_status, a.interview_status,
      case
        when a.acceptance_status in ('ACCEPTED', 'REJECTED', 'WAITLISTED')
          then lower(a.acceptance_status::text)
        when a.interview_status = 'COMPLETED' then 'interviewed'
        when a.interview_status = 'SCHEDULED' then 'interview_scheduled'
        else 'applied'
      end as stage
    from public."Applicants" a join public."Jobs" j on j.id = a."jobID"
    where j.department_id = any(department_ids)
      and a.posting_snapshot#>>'{department,id}' = j.department_id::text
      and a.profile_snapshot is not null
  ), matched as (
    select * from scoped
    where (filters->>'departmentId' is null or department_id = (filters->>'departmentId')::uuid)
      and (filters->>'postingId' is null or "jobID" = (filters->>'postingId')::uuid)
      and (filters->>'stage' is null or stage = filters->>'stage')
      and (not coalesce((filters->>'hasResume')::boolean, false) or has_resume)
      and (coalesce(jsonb_array_length(filters->'years'), 0) = 0 or filters->'years' ? lower(profile_snapshot->>'year'))
      and strpos(lower(profile_snapshot#>>'{education,fieldOfStudy}'), lower(coalesce(filters->>'program', ''))) > 0
      and (
        strpos(lower(profile_snapshot->>'name'), lower(coalesce(filters->>'search', ''))) > 0 or
        strpos(lower(profile_snapshot->>'email'), lower(coalesce(filters->>'search', ''))) > 0 or
        strpos(lower(posting_snapshot->>'title'), lower(coalesce(filters->>'search', ''))) > 0
      )
  ), counts as (
    select count(*) as total, count(*) filter (where stage in ('interview_scheduled', 'interviewed')) as interview,
      count(*) filter (where stage = 'accepted') as accepted
    from matched
  ), bounds as (
    select greatest(1, (total + 24) / 25) as pages,
      least(greatest(1, (total + 24) / 25), greatest(1, page_number)) as page from counts
  ), page_rows as (
    select *, row_number() over (
      order by case when oldest_first then created_at end,
        case when not oldest_first then created_at end desc,
        case when oldest_first then id end, case when not oldest_first then id end desc
    ) as ordinal
    from matched
    order by ordinal
    limit 25 offset (select (page - 1) * 25 from bounds)
  ), postings as (
    select distinct on ("jobID") "jobID" as id, posting_snapshot->>'title' as title,
      posting_snapshot->'department' as department
    from scoped order by "jobID", created_at desc, scoped.id desc
  )
  select jsonb_build_object(
    'rows', coalesce((select jsonb_agg(jsonb_build_object(
      'id', id, 'submittedAt', created_at, 'candidate', profile_snapshot - 'phone',
      'posting', posting_snapshot || '{"description":"","summary":"","questions":[]}'::jsonb,
      'hasResume', has_resume, 'answers', '[]'::jsonb, 'note', null,
      'decision', acceptance_status, 'interview', interview_status
    ) order by ordinal) from page_rows), '[]'::jsonb),
    'postings', coalesce((select jsonb_agg(to_jsonb(p) order by p.title, p.id) from postings p), '[]'::jsonb),
    'total', counts.total, 'interview', counts.interview, 'accepted', counts.accepted,
    'page', bounds.page, 'pages', bounds.pages
  ) from counts cross join bounds
$$;

revoke all on function public.recruitment_review_page(uuid[],jsonb,integer,boolean) from public, anon, authenticated;
grant execute on function public.recruitment_review_page(uuid[],jsonb,integer,boolean) to service_role;
commit;
