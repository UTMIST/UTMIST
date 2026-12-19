begin;

alter table public."user"
  add column first_name text,
  add column last_name text;

grant update (first_name, last_name) on public."user" to authenticated;

commit;
