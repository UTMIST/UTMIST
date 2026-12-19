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
  and not has_function_privilege(current_user,'public.recruitment_review_status(text,text)', 'EXECUTE')
  and not has_function_privilege(current_user,'public.claim_recruitment_application_confirmation(uuid,uuid,text)', 'EXECUTE')
  and not has_function_privilege(current_user,'public.mark_recruitment_application_confirmation_sent(uuid)', 'EXECUTE')
  and not has_function_privilege(current_user,'public.recruitment_resume(uuid[],uuid)', 'EXECUTE'),
  'no browser-supplied identity or grants');

set local role service_role;
do $$
declare
  candidate uuid := '00000000-0000-4000-8000-000000000001';
  owner_ids uuid[] := '{00000000-0000-4000-8000-000000000005}';
  other_ids uuid[] := '{00000000-0000-4000-8000-000000000003}';
  optional_job uuid;
  optional_snapshot jsonb;
  optional_app uuid;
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
  select id into optional_job from public.create_recruitment_posting(owner_ids, jsonb_build_object(
    'title','Optional resume role','description','Details','summary','Summary',
    'departmentId',owner_ids[1],'applicationUrl',null,'closesAt',now()+interval '1 day'));
  select to_jsonb(j) into strict optional_snapshot from public.open_recruitment_postings j where j.id=optional_job;
  begin
    select id into strict optional_app from public.submit_recruitment_application(
      candidate,optional_job,profile,optional_snapshot,'[]',null) where created;
    perform pg_temp.expect(
      public.recruitment_applications(owner_ids,optional_app)#>'{0,posting}' = optional_snapshot,
      'an optional role accepts a submission from a client without the resume setting');
    raise sqlstate 'PT001' using message = 'Roll back the compatibility test submission';
  exception when sqlstate 'PT001' then null; end;

  select id into job from public.create_recruitment_posting(owner_ids, jsonb_build_object(
    'title','Native role','description','Details','summary','Summary','departmentId',owner_ids[1],
    'applicationUrl',null,'resumeRequired',true,'closesAt',now()+interval '1 day',
    'questions','[{"id":"why","prompt":"Why this role?","required":true}]'::jsonb));
  select to_jsonb(j) - 'applicationPath' into strict role_snapshot from public.open_recruitment_postings_with_resume_requirement j where j.id=job;
  perform pg_temp.expect((role_snapshot->>'resumeRequired')::boolean, 'published native role requires a resume');
  begin
    perform public.submit_recruitment_application(candidate,job,profile,role_snapshot,answers,null);
    raise exception 'A required resume was omitted';
  exception when sqlstate 'PT422' then null; end;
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
  perform public.edit_recruitment_posting(job,owner_ids,'{"description":"Updated details","resume_required":false}');
  perform pg_temp.expect(
    (select description = 'Updated details' and not "resumeRequired"
      from public.open_recruitment_postings_with_resume_requirement where id = job)
      and public.recruitment_applications(owner_ids,app)#>>'{0,posting,description}' = 'Details'
      and public.recruitment_applications(owner_ids,app)#>>'{0,posting,resumeRequired}' = 'true',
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
    public.recruitment_review_application_id(owner_ids, 'review-' || left(encode(sha256(uuid_send(app)), 'hex'), 24)) = app
      and public.recruitment_review_application_id(other_ids, 'review-' || left(encode(sha256(uuid_send(app)), 'hex'), 24)) is null,
    'review references preserve department access rules');
  perform pg_temp.expect(
    public.recruitment_review_page(owner_ids, '{}', 1, true)#>>'{rows,0,id}' = app::text and
    (public.recruitment_review_page(other_ids, '{}', 1, true)->>'total')::int = 0,
    'service role can read the paginated queue within the supplied grants');
end $$;
reset role;
update public."user" set name='Changed later';
update public."Applicants" set notes='Limited to this team' where profile_snapshot is not null;
set local role service_role;
do $$
declare
  app record;
  payload jsonb;
begin
  select id, "userID", answers into strict app from public."Applicants" where profile_snapshot is not null;
  perform pg_temp.expect(public.claim_recruitment_application_confirmation(
    '00000000-0000-4000-8000-000000000002', app.id, 'candidate@example.invalid') is null
    and public.claim_recruitment_application_confirmation(app."userID", app.id, 'other@example.invalid') is null,
    'claim requires the submission owner and matching verified email');
  payload := public.claim_recruitment_application_confirmation(app."userID", app.id, 'candidate@example.invalid');
  perform pg_temp.expect(payload#>>'{profile,name}' = 'New name' and payload->'answers' = app.answers
    and payload#>>'{hasResume}' = 'true' and not (payload ? 'resume_pdf'),
    'email uses the saved application after profile edits and excludes the PDF');
  perform pg_temp.expect(public.claim_recruitment_application_confirmation(app."userID", app.id, 'candidate@example.invalid') is null,
    'an active delivery attempt is not claimed again');
  perform public.mark_recruitment_application_confirmation_sent(app.id);
  perform pg_temp.expect((select confirmation_email_status = 'sent' from public."Applicants" where id = app.id)
    and public.claim_recruitment_application_confirmation(app."userID", app.id, 'candidate@example.invalid') is null,
    'a sent confirmation cannot be claimed again');
end $$;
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
  later_app uuid;
  first_page jsonb;
  second_page jsonb;
  filtered jsonb;
  renamed_title text := 'Research coordinator';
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

  perform public.edit_recruitment_posting(sample."jobID", owner_ids, jsonb_build_object('job_title', renamed_title));
  filtered := public.recruitment_review_page(owner_ids, '{"search":"RESEARCH COORDINATOR"}', 1, true);
  perform pg_temp.expect((filtered->>'total')::int = 26
    and filtered#>>'{postings,0,title}' = renamed_title
    and filtered#>>'{rows,0,posting,title}' = sample.posting_snapshot->>'title',
    'the dropdown and search use the current title immediately, with the original title on each submission');

  candidate := gen_random_uuid();
  insert into public."user"(id) values (candidate);
  insert into public."Applicants" ("userID", "jobID", profile_snapshot, posting_snapshot, answers, created_at)
  values (candidate, sample."jobID", sample.profile_snapshot || jsonb_build_object('id', candidate, 'name', 'Later candidate'),
    sample.posting_snapshot || jsonb_build_object('title', renamed_title), sample.answers,
    sample.created_at + interval '26 seconds')
  returning id into later_app;

  filtered := public.recruitment_review_page(owner_ids, '{"search":"research coordinator"}', 1, false);
  perform pg_temp.expect((filtered->>'total')::int = 27
    and filtered#>>'{rows,0,posting,title}' = renamed_title
    and filtered#>>'{rows,1,posting,title}' = sample.posting_snapshot->>'title',
    'the current title finds applications from before and after the rename');
  filtered := public.recruitment_review_page(owner_ids, jsonb_build_object('search', sample.posting_snapshot->>'title'), 1, true);
  perform pg_temp.expect((filtered->>'total')::int = 26, 'the original title still finds matching snapshots');

  update public."Applicants" set acceptance_status = 'Pending', interview_status = 'Finished' where id = sample.id;
  update public."Applicants" set acceptance_status = ' Accepted ', interview_status = 'Scheduled' where id = later_app;
  update public."Applicants" set acceptance_status = 'Waitlisted', interview_status = 'Not Scheduled'
    where "jobID" = sample."jobID" and profile_snapshot->>'name' = 'Queue candidate 1';
  update public."Applicants" set acceptance_status = 'unknown', interview_status = 'unknown'
    where "jobID" = sample."jobID" and profile_snapshot->>'name' = 'Queue candidate 2';
  update public."Applicants" set interview_status = 'Scheduled'
    where "jobID" = sample."jobID" and profile_snapshot->>'name' = 'Queue candidate 3';

  first_page := public.recruitment_review_page(owner_ids, '{}', 1, true);
  perform pg_temp.expect((first_page->>'total')::int = 27 and (first_page->>'interview')::int = 2
    and (first_page->>'accepted')::int = 1
    and first_page#>>'{rows,0,interview}' = 'COMPLETED'
    and first_page#>'{rows,0,decision}' = 'null'::jsonb
    and first_page#>>'{rows,1,decision}' = 'WAITLISTED'
    and first_page#>>'{rows,1,interview}' = 'PENDING'
    and first_page#>'{rows,2,decision}' = 'null'::jsonb
    and first_page#>>'{rows,2,interview}' = 'PENDING',
    'legacy and unknown status values keep the queue valid and contribute the correct counts');
  filtered := public.recruitment_review_page(owner_ids, '{"stage":"interviewed"}', 1, true);
  perform pg_temp.expect((filtered->>'total')::int = 1 and filtered#>>'{rows,0,id}' = sample.id::text,
    'the stage filter recognizes legacy finished interviews');
  filtered := public.recruitment_review_page(owner_ids, '{"stage":"accepted"}', 1, true);
  perform pg_temp.expect((filtered->>'total')::int = 1 and filtered#>>'{rows,0,id}' = later_app::text
    and filtered#>>'{rows,0,interview}' = 'SCHEDULED',
    'a final decision takes precedence over a scheduled interview');
  perform pg_temp.expect(
    public.recruitment_applications(owner_ids,sample.id)#>>'{0,interview}' = 'COMPLETED'
    and public.recruitment_applications(owner_ids,null,array[later_app])#>>'{0,decision}' = 'ACCEPTED',
    'details and exports use the same statuses as the queue');
end $$;
delete from public."Applicants" where profile_snapshot is not null;
select pg_temp.expect(not exists(select from public."Applicants" where resume_pdf is not null), 'attachment deleted');
