-- Employee Management System - security setup
-- Run this in the Supabase SQL Editor (SQL Editor -> New query -> paste -> Run).
-- Safe to re-run: column additions use IF NOT EXISTS and the seed uses ON CONFLICT.

-- ---------------------------------------------------------------------------
-- 1. Credential columns on ems-users
-- ---------------------------------------------------------------------------
alter table public."ems-users" add column if not exists password_salt text;
alter table public."ems-users" add column if not exists password_hash text;

-- ---------------------------------------------------------------------------
-- 2. Seed an administrator
--
-- The values below are PBKDF2-SHA256(210000, 32 bytes) for the DEMO password
-- "Admin12345" (salt is the base64 text used as UTF-8). CHANGE IT before you
-- deploy anything real:
--
--   node scripts/hash-password.mjs "YourStrongPassword"
--
-- then paste the printed salt/hash below (or use the UPDATE form for an
-- account that already exists).
-- ---------------------------------------------------------------------------
insert into public."ems-users" (full_name, email, is_admin, password_salt, password_hash)
values (
  'System Administrator',
  'admin@company.com',
  true,
  'UZvAUgyZGYvMv8xZGbRa8g==',
  'aN7FHkC+BzPvL5B0C3CpSj/GLKAQI+wBcD5iGKns6/8='
)
on conflict (email) do update
  set full_name    = excluded.full_name,
      is_admin     = true,
      password_salt = excluded.password_salt,
      password_hash = excluded.password_hash;

-- Prefer to set or reset the password of an account you already created?
-- Use this instead of the INSERT above:
--
-- update public."ems-users"
--    set password_salt = '<salt-from-script>',
--        password_hash = '<hash-from-script>',
--        is_admin = true
--  where email = 'admin@company.com';

-- ---------------------------------------------------------------------------
-- 3. Tell PostgREST about the new columns
-- ---------------------------------------------------------------------------
notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------------
-- 4. Hardening notes (optional, not applied automatically)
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
