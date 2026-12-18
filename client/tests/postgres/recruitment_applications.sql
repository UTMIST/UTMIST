-- Included by recruitment_profiles_and_postings.sql in its disposable transaction.
reset role;
update public."user" set email='candidate@example.invalid', year='PEY', phone=''
where id='00000000-0000-4000-8000-000000000001';
set local role authenticated;
select pg_temp.expect(not has_function_privilege(current_user,
  'public.submit_recruitment_application(uuid,uuid,jsonb,jsonb,jsonb,text)', 'EXECUTE')
  and not has_function_privilege(current_user,'public.recruitment_receipt(uuid,uuid)', 'EXECUTE')
  and not has_function_privilege(current_user,'public.recruitment_applications(uuid[],uuid,uuid[])', 'EXECUTE')
  and not has_function_privilege(current_user,'public.recruitment_review_page(uuid[],jsonb,integer,boolean)', 'EXECUTE')
  and not has_function_privilege(current_user,'public.recruitment_resume(uuid[],uuid)', 'EXECUTE'),
  'no browser-supplied identity or grants');

set local role service_role;
do $$
declare
  candidate uuid := '00000000-0000-4000-8000-000000000001';
  owner_ids uuid[] := '{00000000-0000-4000-8000-000000000005}';
  other_ids uuid[] := '{00000000-0000-4000-8000-000000000003}';
  job uuid;
  app uuid;
  role_snapshot jsonb;
  profile jsonb := jsonb_build_object('id', candidate, 'name','New name', 'email','candidate@example.invalid',
    'year','PEY', 'phone','','education',jsonb_build_object('school','Example University',
    'fieldOfStudy','Math','graduationYear','2028'));
  answers jsonb := '[{"questionId":"why","answer":"Synthetic response"}]';
  invalid jsonb;
  pdf text := encode('%PDF-1.7 test %%EOF'::bytea, 'base64');
begin
  select id into job from public.create_recruitment_posting(owner_ids, jsonb_build_object(
    'title','Native role','description','Details','summary','Summary','departmentId',owner_ids[1],
    'applicationUrl',null,'closesAt',now()+interval '1 day',
    'questions','[{"id":"why","prompt":"Why this role?","required":true}]'::jsonb));
  select to_jsonb(j) into strict role_snapshot from public.open_recruitment_postings j where j.id=job;
  foreach invalid in array array['[]'::jsonb, '[{"questionId":"wrong","answer":"Test"}]',
    '[{"questionId":"why","answer":"  "}]','[{"questionId":"why","answer":1}]'] loop
    begin
      perform public.submit_recruitment_application(candidate,job,profile,role_snapshot,invalid,pdf);
      raise exception 'Invalid response stored';
    exception when check_violation then null; end;
  end loop;
  begin
    perform public.submit_recruitment_application(candidate,job,profile - 'name',role_snapshot,answers,pdf);
    raise exception 'Stale profile accepted';
  exception when sqlstate 'PT409' then null; end;
  perform public.edit_recruitment_posting(job,owner_ids,'{"status":"closed"}');
  begin
    perform public.submit_recruitment_application(candidate,job,profile,role_snapshot,answers,pdf);
    raise exception 'Closed job accepted';
  exception when sqlstate 'PT409' then null; end;
  perform pg_temp.expect(not exists(select from public.recruitment_receipt(candidate,job)),
    'no receipt for failed attempts');
  perform public.edit_recruitment_posting(job,owner_ids,'{"status":"open"}');
  select id into strict app from public.submit_recruitment_application(candidate,job,profile,role_snapshot,answers,pdf)
    where created;
  perform public.edit_recruitment_posting(job,owner_ids,'{"description":"Updated details"}');
  perform pg_temp.expect(
    (select description = 'Updated details' from public.open_recruitment_postings where id = job)
      and public.recruitment_applications(owner_ids,app)#>>'{0,posting,description}' = 'Details',
    'a live posting can change while its submitted posting snapshot is preserved');
  perform public.edit_recruitment_posting(job,owner_ids,'{"status":"closed"}');
  perform pg_temp.expect((select id=app and not created from public.submit_recruitment_application(
    candidate,job,profile,role_snapshot,'[]',null)), 'lost response retry returns original receipt after close');
  perform pg_temp.expect(not exists(select from public.recruitment_receipt(
    '00000000-0000-4000-8000-000000000002',job)), 'receipt scoped by account');
  perform pg_temp.expect(public.recruitment_applications(other_ids)='[]' and
    public.recruitment_applications(other_ids,app)='[]' and
    public.recruitment_applications(other_ids,null,array[app])='[]' and
    public.recruitment_resume(other_ids,app) is null, 'other departments cannot list, open, export or download');
  perform pg_temp.expect(public.recruitment_resume(owner_ids,app)=pdf and
    public.recruitment_applications(owner_ids,app)#>'{0,answers}'=answers and
    public.recruitment_applications(owner_ids)#>'{0,answers}'='[]' and
    jsonb_array_length(public.recruitment_applications(owner_ids))=1,
    'one application with original responses and private attachment');
  perform pg_temp.expect(
    public.recruitment_review_page(owner_ids, '{}', 1, true)#>>'{rows,0,id}' = app::text and
    (public.recruitment_review_page(other_ids, '{}', 1, true)->>'total')::int = 0,
    'service role can read the paginated queue within the supplied grants');
end $$;
reset role;
update public."user" set name='Changed later';
update public."Applicants" set notes='Limited to this team' where profile_snapshot is not null;
set local role service_role;
select pg_temp.expect((select
  public.recruitment_applications(ids,app)#>>'{0,candidate,name}'='New name' and
  public.recruitment_applications(ids)#>>'{0,note}' is null and
  public.recruitment_applications(ids,null,array[app])#>>'{0,note}'='Limited to this team'
  from (select array['00000000-0000-4000-8000-000000000005'::uuid] ids,
    id app from public."Applicants" where profile_snapshot is not null) args),
  'preserve snapshot and scope notes to detail and export');
reset role;
do $$
declare
  sample record;
  owner_ids uuid[] := '{00000000-0000-4000-8000-000000000005}';
  other_ids uuid[] := '{00000000-0000-4000-8000-000000000003}';
  candidate uuid;
  first_page jsonb;
  second_page jsonb;
  filtered jsonb;
begin
  select * into strict sample from public."Applicants" where profile_snapshot is not null;
  candidate := gen_random_uuid();
  insert into public."user"(id) values (candidate);
  insert into public."Applicants" ("userID", "jobID") values (candidate, sample."jobID");
  for n in 1..25 loop
    candidate := gen_random_uuid();
    insert into public."user"(id) values (candidate);
    insert into public."Applicants" ("userID", "jobID", profile_snapshot, posting_snapshot, answers, created_at)
    values (candidate, sample."jobID", sample.profile_snapshot ||
      jsonb_build_object('id', candidate, 'name', 'Queue candidate ' || n),
      sample.posting_snapshot, sample.answers, sample.created_at + n * interval '1 second');
  end loop;
  first_page := public.recruitment_review_page(owner_ids, '{}', 1, true);
  second_page := public.recruitment_review_page(owner_ids, '{}', 2, true);
  perform pg_temp.expect((first_page->>'total')::int = 26 and jsonb_array_length(first_page->'rows') = 25
    and jsonb_array_length(second_page->'rows') = 1 and (second_page->>'page')::int = 2
    and second_page#>>'{rows,0,candidate,name}' = 'Queue candidate 25'
    and jsonb_array_length(second_page->'postings') = 1, 'page rows, counts and posting choices');
  perform pg_temp.expect(exists (
    select from jsonb_array_elements(public.recruitment_positions(owner_ids)->'positions') as position(entry)
    where entry#>>'{posting,id}' = sample."jobID"::text
      and entry->>'applicantCount' = first_page->>'total'
  ), 'linked position count matches the queue when legacy and native submissions coexist');
  filtered := public.recruitment_review_page(owner_ids,
    '{"search":"NEW NAME","years":["pey"],"program":"math","hasResume":true,"stage":"applied"}', 1, false);
  perform pg_temp.expect((filtered->>'total')::int = 1 and filtered#>>'{rows,0,id}' = sample.id::text
    and filtered#>'{rows,0,answers}' = '[]' and filtered#>>'{rows,0,note}' is null
    and filtered#>>'{rows,0,candidate,phone}' is null, 'filters apply before paging and omit private detail');
  perform pg_temp.expect((public.recruitment_review_page(other_ids,
    jsonb_build_object('departmentId', owner_ids[1]), 1, true)->>'total')::int = 0,
    'filters cannot widen department grants');
end $$;
delete from public."Applicants" where profile_snapshot is not null;
select pg_temp.expect(not exists(select from public."Applicants" where resume_pdf is not null), 'attachment deleted');
