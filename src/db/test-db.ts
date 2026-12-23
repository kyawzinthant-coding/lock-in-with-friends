import { readdir, readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

const MIGRATIONS = new URL('../../supabase/migrations/', import.meta.url)

// What a Supabase project already has before our migrations run.
// The default grants are the older, open ones, so a missing revoke in a migration fails a test.
const SUPABASE = `
  create role anon;
  create role authenticated;
  create role service_role bypassrls;

  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;

  create schema auth;
  grant usage on schema auth to anon, authenticated, service_role;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
`

// Starts as the database owner, who can do anything. call('reset role') goes back to that.
export type TestDb = {
  as(user: string | null): Promise<void> // act as this user ID, or signed out with null
  setToday(day: string): Promise<void> // replaces private.today() in this test database only
  call<T>(sql: string, params?: unknown[]): Promise<T[]>
}

export async function createTestDb(users: string[]): Promise<TestDb> {
  const db = await PGlite.create()
  await db.exec(SUPABASE)
  for (const id of users) await db.query('insert into auth.users (id) values ($1)', [id])

  const files = (await readdir(MIGRATIONS)).filter((name) => name.endsWith('.sql')).sort()
  for (const file of files) await db.exec(await readFile(new URL(file, MIGRATIONS), 'utf8'))

  return {
    async as(user) {
      // Setting "role" is the same as "set role". One query, because the tests do this thousands of times.
      await db.query(
        `select set_config('request.jwt.claim.sub', $1, false), set_config('role', $2, false)`,
        [user ?? '', user === null ? 'anon' : 'authenticated'],
      )
    },
    async setToday(day) {
      // "set local" lasts until the transaction ends, so the current person stays the same.
      await db.transaction(async (tx) => {
        await tx.exec(`
          set local role none;
          create or replace function private.today() returns date
          language sql stable as $$ select date '${day}' $$;
        `)
      })
    },
    async call<T>(sql: string, params?: unknown[]) {
      return (await db.query<T>(sql, params)).rows
    },
  }
}
