begin;

alter table public.website_misty_links
  add column previous_challenges jsonb not null default '[]'::jsonb,
  add constraint website_misty_links_previous_challenges_array
    check (jsonb_typeof(previous_challenges) = 'array'),
  add constraint website_misty_links_previous_challenges_pending
    check (challenge_id is not null or previous_challenges = '[]'::jsonb);

-- Older deployments clear only the original challenge columns when linking or unlinking.
create function public.clear_website_misty_challenge_history()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.challenge_id is null then
    new.previous_challenges := '[]'::jsonb;
  end if;
  return new;
end;
$$;

create trigger clear_website_misty_challenge_history
  before update of challenge_id on public.website_misty_links
  for each row execute function public.clear_website_misty_challenge_history();

commit;
