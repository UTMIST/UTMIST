begin;

-- Keep the link and pending challenge together so unlinking clears both atomically.
create table public.website_misty_links (
  user_id uuid primary key references auth.users (id) on delete cascade,
  person_id uuid unique,
  issuer text check (issuer in ('misty:local', 'misty:staging', 'misty:production')),
  linked_at timestamptz,
  challenge_id uuid,
  challenge_session_id uuid,
  challenge_expires_at timestamptz,
  revision uuid not null default gen_random_uuid(),
  check (num_nonnulls(person_id, issuer, linked_at) in (0, 3)),
  check (num_nonnulls(challenge_id, challenge_session_id, challenge_expires_at) in (0, 3)),
  check (person_id is null or challenge_id is null)
);

alter table public.website_misty_links enable row level security;
revoke all on table public.website_misty_links from public, anon, authenticated, service_role;
grant select, insert, update on table public.website_misty_links to service_role;

commit;
