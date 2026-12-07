-- Soft-delete for marketplace_projects: used both by the owning enterprise
-- ("archive project after completion") and by admin ("delete/restore
-- project" in Sprint Dashboard). A single column covers both — "delete"
-- and "archive" just set this timestamp, and the row is never hard-deleted
-- until it is already archived (deleted_at not null).
alter table marketplace_projects add column if not exists deleted_at timestamptz;

-- Forfeit request on an awarded contract: enterprise requests with a
-- reason, admin approves/denies. Kept on the contract row (one active
-- request at a time) rather than a new table — this is a rare, single-shot
-- action, not a log.
alter table contracts add column if not exists forfeit_status text not null default 'none'
  check (forfeit_status in ('none', 'requested', 'approved', 'denied'));
alter table contracts add column if not exists forfeit_reason text;
alter table contracts add column if not exists forfeit_requested_at timestamptz;

-- "Remove account" (Verification Queue) needs an actual delete policy —
-- profiles previously had update/insert only, never delete.
create policy "profiles deletable by admin" on profiles
  for delete to authenticated using (is_admin());

-- Milestone Tracking / Sprint Dashboard update live (no refresh) when the
-- other side submits/approves a phase — needs the table in the realtime
-- publication, which it was never added to.
alter publication supabase_realtime add table contract_phases;
