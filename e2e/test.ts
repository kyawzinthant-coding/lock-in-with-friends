import { test as base } from '@playwright/test'
import type { TestDb } from '../src/db/test-db'
import { createDb, startFakeSupabase, type FakeSupabase } from './fake-supabase'

export { expect } from '@playwright/test'

/* eslint-disable no-empty-pattern -- Playwright insists on this empty pattern */

export const test = base.extend<{ supabase: FakeSupabase }, { db: TestDb }>({
  db: [async ({}, provide) => provide(await createDb()), { scope: 'worker' }],

  // Every test gets its own empty Supabase, on the address playwright.config.ts gave the app.
  supabase: [
    async ({ db }, provide) => {
      const supabase = await startFakeSupabase(Number(process.env.E2E_SUPABASE_PORT), db)
      await provide(supabase)
      await supabase.stop()
    },
    { auto: true },
  ],
})
