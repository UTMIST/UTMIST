begin;

-- Normalize on read so existing rows and enum types stay intact.
create function public.recruitment_review_status(stored_decision text, stored_interview text)
returns table(decision text, interview text)
language sql immutable security invoker set search_path = '' as $$
  select
    case upper(btrim(stored_decision))
      when 'ACCEPTED' then 'ACCEPTED'
      when 'REJECTED' then 'REJECTED'
      when 'WAITLISTED' then 'WAITLISTED'
    end,
    case upper(btrim(stored_interview))
      when 'SCHEDULED' then 'SCHEDULED'
      when 'FINISHED' then 'COMPLETED'
      when 'COMPLETED' then 'COMPLETED'
      else 'PENDING'
    end
$$;

revoke all on function public.recruitment_review_status(text,text) from public, anon, authenticated;
grant execute on function public.recruitment_review_status(text,text) to service_role;

create or replace function public.recruitment_review_page(
  department_ids uuid[], filters jsonb, page_number integer, oldest_first boolean
) returns jsonb language sql stable security invoker set search_path = '' as $$
  with scoped as (
    select a.id, a.created_at, a.profile_snapshot, a.posting_snapshot, a."jobID",
      j.department_id, j.job_title, a.resume_pdf is not null as has_resume,
      status.decision, status.interview,
      case
        when status.decision in ('ACCEPTED', 'REJECTED', 'WAITLISTED')
          then lower(status.decision)
        when status.interview = 'COMPLETED' then 'interviewed'
        when status.interview = 'SCHEDULED' then 'interview_scheduled'
        else 'applied'
      end as stage
    from public."Applicants" a join public."Jobs" j on j.id = a."jobID"
    cross join lateral public.recruitment_review_status(a.acceptance_status::text, a.interview_status::text) as status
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
        strpos(lower(posting_snapshot->>'title'), lower(coalesce(filters->>'search', ''))) > 0 or
        strpos(lower(job_title), lower(coalesce(filters->>'search', ''))) > 0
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
    select distinct on ("jobID") "jobID" as id, job_title as title,
      posting_snapshot->'department' as department
    from scoped order by "jobID", created_at desc, scoped.id desc
  )
  select jsonb_build_object(
    'rows', coalesce((select jsonb_agg(jsonb_build_object(
      'id', id, 'submittedAt', created_at, 'candidate', profile_snapshot - 'phone',
      'posting', posting_snapshot || '{"description":"","summary":"","questions":[]}'::jsonb,
      'hasResume', has_resume, 'answers', '[]'::jsonb, 'note', null,
      'decision', decision, 'interview', interview
    ) order by ordinal) from page_rows), '[]'::jsonb),
    'postings', coalesce((select jsonb_agg(to_jsonb(p) order by p.title, p.id) from postings p), '[]'::jsonb),
    'total', counts.total, 'interview', counts.interview, 'accepted', counts.accepted,
    'page', bounds.page, 'pages', bounds.pages
  ) from counts cross join bounds
$$;

create or replace function public.recruitment_applications(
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
    'decision', status.decision, 'interview', status.interview
  ) order by a.created_at, a.id), '[]'::jsonb)
  from public."Applicants" a join public."Jobs" j on j.id = a."jobID"
  cross join lateral public.recruitment_review_status(a.acceptance_status::text, a.interview_status::text) as status
  where j.department_id = any(department_ids)
    and a.posting_snapshot#>>'{department,id}' = j.department_id::text
    and a.profile_snapshot is not null
    and (application_id is null or a.id = application_id)
    and (export_ids is null or a.id = any(export_ids))
$$;

commit;
