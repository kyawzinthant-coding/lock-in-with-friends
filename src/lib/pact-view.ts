// Turns a pact from the database into plain values for the screen. The wording is from DESIGN.md.
import { getPactState, MAX_MISSES, PACT_DAYS, type MemberState, type PactState } from './pact-rules'

const MAX_MEMBERS = 20
const NOBODY_WON = 'Nobody won'

export type PactData = {
  slug: string
  goal: string
  dare: string
  startDate: string
  today: string
  createdBy: string | null // a member id, or null if the creator has left
  members: { id: string; nickname: string; isYou: boolean }[] // in joining order
  checkIns: { memberId: string; day: string }[]
}

export type MemberRow = {
  id: string
  nickname: string
  isYou: boolean
  checkIns: number
  misses: number
  outOnDay: number | null
  status: 'joined' | 'done' | 'not-yet' | 'out' | 'made-it' | 'outlasted' | 'won-out'
  lastChance: boolean // your own row, 2 misses, not checked in today
  owesDare: boolean // false on every row when everyone owes it, as in the mockup
}

export type PactView = {
  slug: string
  goal: string
  dare: string
  today: string
  stage: 'waiting' | 'did-not-start' | 'active' | 'finished'
  day: number | null // only while active
  daysToStart: number | null // only while waiting
  startDay: string // "Jan 1"
  startLine: string // "Starts Jan 1, in 9 days", "Starts tomorrow", "Started Jan 1" or "Didn’t start"
  you: MemberRow | null
  savedYesterday: boolean // you checked in yesterday. For the message when a tap comes after midnight
  rows: MemberRow[]
  isFull: boolean
  inviter: string | null
  result: { headline: string; subline: string | null } | null // "It ended on day 22."
  dareBand: { label: string; text: string } // "Nobody went out:" and "no dare this time"
}

export function getPactView(data: PactData): PactView {
  const { slug, goal, dare, startDate, today, createdBy, members, checkIns } = data
  const state = getPactState({ startDate, today, memberIds: members.map((m) => m.id), checkIns })
  const stage = state.status === 'upcoming' ? 'waiting' : state.status
  const everyoneOwes = state.dareIds.length === members.length

  const rows = members
    .map((member, i): MemberRow => {
      const { checkIns, misses, outOnDay } = state.members[i] // same order as members
      const status = getStatus(state.members[i], state)
      return {
        id: member.id,
        nickname: member.nickname,
        isYou: member.isYou,
        checkIns,
        misses,
        outOnDay,
        status,
        lastChance: member.isYou && status === 'not-yet' && misses === MAX_MISSES - 1,
        owesDare: state.dareIds.includes(member.id) && !everyoneOwes,
      }
    })
    .sort(byRank)

  const you = rows.find((row) => row.isYou) ?? null
  const startDay = formatDay(startDate)
  const daysToStart = stage === 'waiting' ? daysBetween(today, startDate) : null

  return {
    slug,
    goal,
    dare,
    today,
    stage,
    day: stage === 'active' ? state.day : null,
    daysToStart,
    startDay,
    startLine: getStartLine(stage, startDay, daysToStart),
    you,
    savedYesterday: checkIns.some(({ memberId, day }) => memberId === you?.id && daysBetween(day, today) === 1),
    rows,
    isFull: members.length >= MAX_MEMBERS,
    inviter: members.find((m) => m.id === createdBy)?.nickname ?? null,
    result: stage === 'finished' ? getResult(state, rows) : null,
    dareBand: stage === 'finished' ? getFinalDare(state, rows, dare) : { label: 'First one out:', text: dare },
  }
}

/** Offer "nudge" only when view.stage is "active", and "out" only when view.you?.status is "out". */
export function shareText(kind: 'invite' | 'nudge' | 'out' | 'result', view: PactView): string {
  switch (kind) {
    case 'invite':
      return `${view.goal}, ${PACT_DAYS} days from ${view.startDay}. You in?`
    case 'nudge':
      return `${view.goal}, day ${view.day}. Checked in yet?`
    case 'out':
      return `I'm out of ${view.goal}. Day ${view.you?.outOnDay}.`
    case 'result':
      return `${view.goal} is over. ${view.result?.headline === NOBODY_WON ? `${NOBODY_WON}.` : 'See who won.'}`
  }
}

function getStatus(member: MemberState, state: PactState): MemberRow['status'] {
  if (state.status === 'upcoming' || state.status === 'did-not-start') return 'joined'
  if (state.winnerIds.includes(member.id)) {
    if (member.outOnDay !== null) return 'won-out'
    return state.day === PACT_DAYS ? 'made-it' : 'outlasted'
  }
  if (member.outOnDay !== null) return 'out'
  return member.doneToday ? 'done' : 'not-yet'
}

// Still in first, by most check-ins. Then people who are out, latest first.
// Sorting keeps equal rows in the order they had, which is joining order.
function byRank(a: MemberRow, b: MemberRow) {
  const lastDay = (row: MemberRow) => row.outOnDay ?? Infinity
  if (lastDay(a) !== lastDay(b)) return lastDay(a) > lastDay(b) ? -1 : 1
  return b.checkIns - a.checkIns
}

function getStartLine(stage: PactView['stage'], startDay: string, daysToStart: number | null) {
  if (stage === 'did-not-start') return 'Didn’t start'
  if (daysToStart === null) return `Started ${startDay}`
  return daysToStart === 1 ? 'Starts tomorrow' : `Starts ${startDay}, in ${daysToStart} days`
}

function getResult({ winnerIds, day }: PactState, rows: MemberRow[]) {
  if (winnerIds.length === 0) {
    return { headline: NOBODY_WON, subline: `Everyone went out on day ${day}.` }
  }

  const endedEarly = day !== PACT_DAYS
  return {
    headline: `${getWinners(namesOf(winnerIds, rows), rows.length)} won`,
    subline: endedEarly ? `It ended on day ${day}.` : null,
  }
}

function getWinners(names: string[], memberCount: number) {
  if (names.length === memberCount) return 'Everyone'

  // [...text] counts an emoji as one character, like the database does. "length" counts two.
  const isLong = [...names.join('')].length > 24
  // One winner is always named, because "1 people won" is wrong.
  if (names.length > 3 || (isLong && names.length > 1)) return `${names.length} people`
  return joinNames(names)
}

function getFinalDare({ dareIds }: PactState, rows: MemberRow[], dare: string) {
  if (dareIds.length === 0) return { label: 'Nobody went out:', text: 'no dare this time' }
  if (dareIds.length === rows.length) return { label: 'Everyone owes the dare:', text: dare }
  if (dareIds.length > 2) return { label: `${dareIds.length} people owe the dare:`, text: dare }

  const verb = dareIds.length === 1 ? 'owes' : 'owe'
  return { label: `${joinNames(namesOf(dareIds, rows))} ${verb} the dare:`, text: dare }
}

function namesOf(ids: string[], rows: MemberRow[]) {
  return rows.filter((row) => ids.includes(row.id)).map((row) => row.nickname)
}

// "Aung", "Aung and Su" or "Aung, Su and May"
function joinNames(names: string[]) {
  const safe = names.map(keepDirection)
  if (safe.length === 1) return safe[0]
  return `${safe.slice(0, -1).join(', ')} and ${safe.at(-1)}`
}

// Arabic and Hebrew run from right to left, and would pull the words around them along: "won محمد".
// These two invisible characters do the same as <bdi>, which cannot go inside a text.
function keepDirection(name: string) {
  return /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/.test(name) ? `\u2068${name}\u2069` : name
}

function daysBetween(from: string, to: string) {
  return (Date.parse(to) - Date.parse(from)) / (24 * 60 * 60 * 1000)
}

// "Jan 1". The language and time zone are fixed, so the server and every phone write the same text.
export function formatDay(date: string) {
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
}
