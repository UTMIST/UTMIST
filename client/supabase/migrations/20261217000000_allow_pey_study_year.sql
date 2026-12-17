begin;

-- PEY/ASIP is a separate study year. Keep the legacy 5+ value valid.
alter table public."user"
  drop constraint user_year_check,
  add constraint user_year_check
    check (lower(year) in ('1', '2', '3', '4', '5+', 'pey', 'masters', 'phd'));

commit;
