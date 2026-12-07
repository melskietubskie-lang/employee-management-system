-- Employee Management System - security setup
-- Run this in the Supabase SQL Editor (SQL Editor -> New query -> paste -> Run).
-- Safe to re-run: column additions use IF NOT EXISTS and the admin insert uses ON CONFLICT.

-- ---------------------------------------------------------------------------
-- 1. Credential columns on ems-users
-- ---------------------------------------------------------------------------
alter table public."ems-users" add column if not exists password_salt text;
alter table public."ems-users" add column if not exists password_hash text;

-- ---------------------------------------------------------------------------
-- 2. Create an administrator (no password yet)
--
-- This creates the admin row with empty credentials. Set the password after
-- running this file, otherwise login reports "no password set":
--
--   node scripts/hash-password.mjs "YourStrongPassword"
--
-- then run the UPDATE statement in section 3 with the printed values.
--
-- Re-running this file will NOT overwrite a password that is already set.
-- Never paste a real password or hash into this file or the repository.
-- ---------------------------------------------------------------------------
insert into public."ems-users" (full_name, email, is_admin)
values ('System Administrator', 'admin@company.com', true)
on conflict (email) do update
  set full_name = excluded.full_name,
      is_admin  = true;

-- ---------------------------------------------------------------------------
-- 3. Set or reset the administrator password
--
-- 1. Run `node scripts/hash-password.mjs "YourStrongPassword"` on your machine.
-- 2. Uncomment the statement below, paste the printed salt and hash, and run it.
-- ---------------------------------------------------------------------------
--
-- update public."ems-users"
--    set password_salt = '<salt-from-script>',
--        password_hash = '<hash-from-script>'
--  where email = 'admin@company.com';

-- ---------------------------------------------------------------------------
-- 4. Tell PostgREST about the new columns
-- ---------------------------------------------------------------------------
notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------------
-- 5. Hardening notes (optional, not applied automatically)
--
-- The starter policies from README.md allow the public anon role to read,
-- insert, update and delete both tables. Because this app authenticates in
-- the browser and still uses the anon key, the database cannot tell users
-- apart, so those policies cannot be tightened without moving to Supabase
-- Auth (JWT + auth.uid()).
--
-- If you later adopt Supabase Auth, replace the public policies with rules
-- such as:
--
--   drop policy if exists "Allow public read on ems-employees" on public."ems-employees";
--   create policy "Admins read employees"
--     on public."ems-employees" for select
--     to authenticated
--     using ((auth.jwt() -> 'app_metadata' ->> 'is_admin')::boolean = true);
--
-- and keep password columns out of any anon-readable select.
-- ---------------------------------------------------------------------------
