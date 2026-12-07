-- "Edit bid after placing" (max 3 edits) needs a counter so the DB enforces
-- the limit even if the client is bypassed, not just the UI.
alter table bids add column if not exists edit_count integer not null default 0;

-- The trigger (not the client) owns edit_count: it increments on every
-- amount change and blocks a 4th edit, so a bypassed client can't cheat
-- the limit by skipping the increment or racing two edits.
create or replace function bump_bid_edit_count() returns trigger as $$
begin
  if new.amount is distinct from old.amount then
    if old.edit_count >= 3 then
      raise exception 'Bid has already been edited the maximum number of times (3)';
    end if;
    new.edit_count := old.edit_count + 1;
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists bids_bump_edit_count on bids;
create trigger bids_bump_edit_count
  before update on bids
  for each row
  execute function bump_bid_edit_count();
