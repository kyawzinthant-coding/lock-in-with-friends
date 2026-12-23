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

const MS_PER_DAY = 24 * 60 * 60 * 1000

export function getPactState({ startDate, today, memberIds, checkIns }: PactInput): PactState {
  // Date.parse reads YYYY-MM-DD as UTC midnight, so every day is exactly 24 hours long.
  const dayNumber = (date: string) => (Date.parse(date) - Date.parse(startDate)) / MS_PER_DAY + 1

  const members: MemberState[] = memberIds.map((id) => ({
    id,
    checkIns: 0,
    misses: 0,
    outOnDay: null,
    doneToday: false,
  }))
  const currentDay = dayNumber(today)

  if (currentDay < 1) {
    return { status: 'upcoming', day: null, members, winnerIds: [], dareIds: [] }
  }
  if (members.length < 2) {
    return { status: 'did-not-start', day: null, members, winnerIds: [], dareIds: [] }
  }

  const checkedInDays = new Map(memberIds.map((id) => [id, new Set<number>()]))
  for (const { memberId, day } of checkIns) {
    checkedInDays.get(memberId)?.add(dayNumber(day))
  }

  let finishedOnDay: number | null = null
  for (let day = 1; day <= currentDay && finishedOnDay === null; day++) {
    for (const member of members) {
      if (member.outOnDay !== null) continue

      const checkedIn = checkedInDays.get(member.id)?.has(day) ?? false
      if (checkedIn) {
        member.checkIns++
        member.doneToday = day === currentDay
      } else if (day < currentDay) {
        // Today is not a miss yet: there is still time to check in.
        member.misses++
        if (member.misses === MAX_MISSES) member.outOnDay = day
      }
    }

    const stillIn = members.filter((m) => m.outOnDay === null)
    if (day < currentDay && (stillIn.length <= 1 || day === PACT_DAYS)) finishedOnDay = day
  }

  const idsOutOn = (day: number | null) =>
    members.filter((m) => m.outOnDay === day).map((m) => m.id)
  const outDays = members.flatMap((member) => member.outOnDay ?? [])
  const firstOutDay = Math.min(...outDays)
  const dareIds = idsOutOn(firstOutDay)

  if (finishedOnDay === null) {
    return { status: 'active', day: currentDay, members, winnerIds: [], dareIds }
  }

  let winnerIds = idsOutOn(null) // everyone still in
  if (winnerIds.length === 0 && finishedOnDay !== firstOutDay) {
    // Nobody is left, so the last ones out win, unless everyone went out together.
    winnerIds = idsOutOn(finishedOnDay)
  }
  return { status: 'finished', day: finishedOnDay, members, winnerIds, dareIds }
}
