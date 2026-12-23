import { test as base } from '@playwright/test'
import { startFakeSupabase, type FakeSupabase } from './fake-supabase'

export { expect } from '@playwright/test'

// Every test gets its own empty Supabase, on the address playwright.config.ts gave the app.
export const test = base.extend<{ supabase: FakeSupabase }>({
  supabase: [
    // eslint-disable-next-line no-empty-pattern -- Playwright insists on this empty pattern
    async ({}, provide) => {
      const supabase = await startFakeSupabase(Number(process.env.E2E_SUPABASE_PORT))
      await provide(supabase)
      await supabase.stop()
    },
    { auto: true },
  ],
})
