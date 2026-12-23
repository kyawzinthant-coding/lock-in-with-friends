// Runs merge-pr.sh with a fake `gh` first on PATH, so nothing reaches GitHub.
import { execFile } from 'node:child_process'
import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, test } from 'node:test'
import assert from 'node:assert/strict'

const script = new URL('./merge-pr.sh', import.meta.url).pathname
const HEAD = 'abc123'
const ciPassed = { name: 'ci', status: 'completed', conclusion: 'success' }
const reviewPassed = { context: 'code-review', state: 'success' }

// `runs` and `statuses` are keyed by commit, as on GitHub.
async function merge({ pr = {}, runs = { [HEAD]: [ciPassed] }, statuses = { [HEAD]: [reviewPassed] }, files = [{ filename: 'src/a.ts' }] } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'merge-pr-'))
  const data = {
    pr: { state: 'OPEN', isDraft: false, baseRefName: 'main', mergeable: 'MERGEABLE', headRefOid: HEAD, title: 'Add rules', url: 'https://example.com/3', ...pr },
    runs, statuses, files,
  }
  writeFileSync(join(dir, 'gh'), `#!/usr/bin/env node
const data = ${JSON.stringify(data)}
const args = process.argv.slice(2)
const all = args.join(' ')
const print = (value) => console.log(JSON.stringify(value))
const commit = all.match(/commits\\/(\\w+)\\//)?.[1]
if (all.startsWith('pr merge')) require('fs').writeFileSync(${JSON.stringify(join(dir, 'merged'))}, all)
else if (all.includes('mergeCommit')) console.log('def456')
else if (all.startsWith('pr view')) print(data.pr)
else if (all.includes('/check-runs')) print({ check_runs: data.runs[commit] ?? [] })
else if (all.includes('/status')) print({ statuses: data.statuses[commit] ?? [] })
else if (all.includes('/files')) print(data.files)
else { console.error('unexpected gh call: ' + all); process.exit(1) }
`)
  chmodSync(join(dir, 'gh'), 0o755)
  const env = { ...process.env, PATH: `${dir}:${process.env.PATH}` }
  const result = await new Promise((resolve) => {
    execFile(script, ['3'], { env }, (error, stdout, stderr) => resolve({ status: error ? error.code : 0, stdout, stderr }))
  })
  const log = join(dir, 'merged')
  return { ...result, merged: existsSync(log) ? readFileSync(log, 'utf8') : null }
}

// Each test waits on several small programs, so running a few at a time saves most of the wait.
describe('merge-pr.sh', { concurrency: 6 }, () => {
  test('merges the exact reviewed commit when every rule passes', async () => {
    const result = await merge()
    assert.equal(result.status, 0, result.stderr)
    assert.equal(result.merged, `pr merge 3 --squash --match-head-commit ${HEAD}`)
    assert.match(result.stdout, /git revert def456/)
  })

  const refusals = {
    'CI failed': [{ runs: { [HEAD]: [{ ...ciPassed, conclusion: 'failure' }] } }, /ci \(failure\)/],
    'CI pending': [{ runs: { [HEAD]: [{ name: 'ci', status: 'in_progress', conclusion: null }] } }, /ci \(in_progress\)/],
    'no CI': [{ runs: {} }, /ci check has not run/],
    'only some other check ran': [{ runs: { [HEAD]: [{ ...ciPassed, name: 'other' }] } }, /ci check has not run/],
    'another check failed': [{ runs: { [HEAD]: [ciPassed, { ...ciPassed, name: 'other', conclusion: 'failure' }] } }, /other \(failure\)/],
    'review missing': [{ statuses: {} }, /no code-review/],
    'review failed': [{ statuses: { [HEAD]: [{ ...reviewPassed, state: 'failure' }] } }, /code-review \(failure\)/],
    'review for an older commit': [{ statuses: { old999: [reviewPassed] } }, /no code-review/],
    'migration change': [{ files: [{ filename: 'src/a.ts' }, { filename: 'supabase/migrations/1_pacts.sql' }] }, /supabase\/migrations/],
    'migration moved away': [{ files: [{ filename: 'old.sql', previous_filename: 'supabase/migrations/1_pacts.sql' }] }, /supabase\/migrations/],
    'wrong target branch': [{ pr: { baseRefName: 'dev' } }, /targets dev/],
    conflicts: [{ pr: { mergeable: 'CONFLICTING' } }, /CONFLICTING/],
    'merge state unknown': [{ pr: { mergeable: 'UNKNOWN' } }, /UNKNOWN/],
    'draft': [{ pr: { isDraft: true } }, /draft/],
  }

  for (const [name, [scenario, reason]] of Object.entries(refusals))
    test(`refuses: ${name}`, async () => {
      const result = await merge(scenario)
      assert.equal(result.status, 1)
      assert.match(result.stderr, reason)
      assert.equal(result.merged, null)
    })
})
