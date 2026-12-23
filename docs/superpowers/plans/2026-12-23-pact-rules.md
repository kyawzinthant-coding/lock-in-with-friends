# Pact Rules Implementation Plan

> **For agentic workers:** Run this with the project's `build-feature` skill. The agent for each task is named below. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One pure function that turns a pact's dates, members and check-ins into its current state: misses, eliminations, winners and who owes the dare.

**Architecture:** `getPactState` replays the pact one finished day at a time, the way people would score it on paper. It never reads the clock. The caller passes `today`, so tests can pick any day, and in the app the database supplies the Bangkok date.

**Tech Stack:** TypeScript, Vitest, ESLint, pnpm, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-23-2027-pact-design.md`, sections "Rules" and "Data".

## Global Constraints

- "Every pact lasts 30 days." "The third miss knocks you out." "A miss counts once the day has ended."
- "Misses, eliminations, and winners are calculated from check-ins, not stored."
- Dates are `YYYY-MM-DD` strings that already mean a day in Bangkok. No time zone code here.
- No runtime dependencies. Dev dependencies: `typescript@~6.0`, `vitest@^5`, `eslint@^10`, `@eslint/js@^10`, `typescript-eslint@^8`. TypeScript 7 is out, but `typescript-eslint` does not support it yet.
- No Next.js, UI or database in this plan.

## Review Focus

- Someone who has not checked in yet today must not be shown a miss before the day ends.
- Check-ins recorded after a member is out, or after the pact ended, must not change any result.
- Duplicate check-ins, or ones dated before the start or after today, must not raise the count.
- Opening a finished pact months later must show the same result as the day it ended.
- A pact that crosses into a new month or year must count days correctly.

## Files

- `src/lib/pact-rules.ts`: the rules
- `src/lib/pact-rules.test.ts`: their tests
- `package.json`, `pnpm-lock.yaml`, `tsconfig.json`, `eslint.config.mjs`: tooling
- `.github/workflows/ci.yml`: checks on every pull request
- `CLAUDE.md`: add the new commands

---

### Task 1: Tooling, days, misses and eliminations

**Agent:** backend-coder

**Interfaces, produced for Task 2 and the app:**

```ts
export const PACT_DAYS = 30
export const MAX_MISSES = 3

export type PactInput = {
  startDate: string
  today: string
  memberIds: string[]
  checkIns: { memberId: string; day: string }[]
}

export type MemberState = {
  id: string
  checkIns: number
  misses: number
  outOnDay: number | null // the day of the third miss, 1 to 30
  doneToday: boolean
}

export type PactState = {
  status: 'upcoming' | 'did-not-start' | 'active' | 'finished'
  day: number | null // today while active, the last day played once finished, otherwise null
  members: MemberState[] // same order as memberIds
  winnerIds: string[]
  dareIds: string[]
}

export function getPactState(input: PactInput): PactState
```

- [ ] **Step 1: Add the tooling.** `package.json` is private, `"type": "module"`, `"packageManager": "pnpm@9.7.1"`, with scripts `lint` (`eslint .`), `typecheck` (`tsc --noEmit`) and `test` (`vitest run`). `tsconfig.json` is strict, `noEmit`, `moduleResolution: "bundler"`, and includes `src`. ESLint uses the recommended `@eslint/js` and `typescript-eslint` configs on `src`.
- [ ] **Step 2: Add CI.** `.github/workflows/ci.yml` runs on `pull_request` with `permissions: contents: read`. One job named exactly `ci`, because `scripts/merge-pr.sh` looks for that name. Node 24. Steps: `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm run --if-present build`. The build step does nothing until Next.js adds a `build` script.
- [ ] **Step 3: Write the failing tests.** Use this helper, so each test reads like the board:

```ts
const day = (n: number) => new Date(Date.UTC(2027, 0, n)).toISOString().slice(0, 10)

// Each row starts on day 1: 'x' is a check-in, '.' is none.
const pact = (rows: Record<string, string>, today: number) =>
  getPactState({
    startDate: day(1),
    today: day(today),
    memberIds: Object.keys(rows),
    checkIns: Object.entries(rows).flatMap(([memberId, row]) =>
      [...row].flatMap((mark, i) => (mark === 'x' ? [{ memberId, day: day(i + 1) }] : [])),
    ),
  })
```

The main test is the board from the design brief:

```ts
const state = pact(
  { aung: 'xxxxxxxxxxxx', su: 'xxxxxxxxxxx', may: '.xxxxx.xxxx', koko: 'xxx...' },
  12,
)
expect(state).toEqual({
  status: 'active',
  day: 12,
  members: [
    { id: 'aung', checkIns: 12, misses: 0, outOnDay: null, doneToday: true },
    { id: 'su', checkIns: 11, misses: 0, outOnDay: null, doneToday: false },
    { id: 'may', checkIns: 9, misses: 2, outOnDay: null, doneToday: false },
    { id: 'koko', checkIns: 3, misses: 3, outOnDay: 6, doneToday: false },
  ],
  winnerIds: [],
  dareIds: ['koko'],
})
```

| Test | Input | Expected |
|---|---|---|
| before the start | `{a:'', b:''}`, today 0 | `upcoming`, day `null`, 0 misses |
| one member at the start | `{a:''}`, today 1 | `did-not-start`, day `null`, nobody wins or owes |
| first day | `{a:'', b:''}`, today 1 | `active`, day 1, 0 misses |
| third miss is not final until the day ends | `{a:'xxx', b:'...', c:'xxx'}`, today 3, then 4 | b has 2 misses and is in, then 3 misses with `outOnDay` 3 |
| misses need not be in a row | `{a:'xxxxxx', b:'.x.x.x', c:'xxxxxx'}`, today 7 | b is out on day 5 with 2 check-ins |
| duplicates and dates outside the pact | a has day 1 twice, plus days 0 and 5, today 2 | a has 1 check-in |
| crossing a year | start `2026-12-30`, today `2027-01-02`, one check-in each on `2026-12-31` so nobody is out | day 4 |

- [ ] **Step 4: Run `pnpm test`.** Expected: FAIL, because `getPactState` does not exist.
- [ ] **Step 5: Implement `getPactState`.** Give each day a number from 1 using UTC midnights. For each finished day up to `PACT_DAYS`, add a miss to every member still in who has no check-in that day. `dareIds` holds everyone out on the earliest elimination day, as soon as it is known. Finishing comes in Task 2, so return `active` once the pact has started.
- [ ] **Step 6: Run `pnpm lint && pnpm typecheck && pnpm test`.** Expected: all pass.
- [ ] **Step 7: Add the four commands to `CLAUDE.md`.** The main chat commits after review.

### Task 2: Finish, winners and the dare

**Agent:** backend-coder

**Files:** modify `src/lib/pact-rules.ts` and `src/lib/pact-rules.test.ts`.

**Interfaces:** uses Task 1's types unchanged. `status` can now be `finished`, and `winnerIds` is filled only then.

- [ ] **Step 1: Write the failing tests** with the same helper. `X30` is `'x'.repeat(30)`.

| Test | Input | Expected |
|---|---|---|
| day 30 is still open | `{a:X30, b:X30}`, today 30 | `active`, day 30, nobody has won |
| survivors win together, no dare | `{a:X30, b:X30}`, today 31 | `finished`, day 30, winners a and b, dare none |
| third miss on day 30 | `{a:X30, b:X30, c:'x'.repeat(27) + '...'}`, today 31 | winners a and b, c is out on day 30 and owes the dare |
| last one standing ends it early | `{a:'xxx', b:'...'}`, today 4 | `finished`, day 3, winner a, dare b |
| nobody left, different days | `{a:'x...', b:'...', c:'x...'}`, today 5 | `finished`, day 4, winners a and c, dare b |
| everyone out on the same day | `{a:'...', b:'...'}`, today 4 | `finished`, day 3, no winners, dare a and b |
| tie for first out | `{a:'xxxx', b:'...x', c:'...x', d:'xxxx'}`, today 5 | `active`, dare b and c |
| check-ins after going out or after the end | `{a:'xxxxx', b:'...xx'}`, today 6 | `finished`, day 3, a has 3 check-ins, b has 0 |
| opened months later | `{a:'xxx', b:'...'}`, today 200 | identical to the result for today 4 |
| full pact opened months later | `{a:X30, b:X30}`, today 200 | identical to the result for today 31 |

- [ ] **Step 2: Run `pnpm test`.** Expected: the finished cases FAIL. "Day 30 is still open" and "tie for first out" may already pass.
- [ ] **Step 3: Implement.** Stop the replay after the day that leaves one or zero members, or after day 30. That day becomes `day`. If anyone is still in, they win. If nobody is, the last group out wins, unless they were also the first group out. `doneToday` is `false` once finished.
- [ ] **Step 4: Run `pnpm lint && pnpm typecheck && pnpm test`.** Expected: all pass. The main chat commits after review.

---

After both tasks, `tester` checks the feature against the spec, then `ship-pr` opens the pull request.
