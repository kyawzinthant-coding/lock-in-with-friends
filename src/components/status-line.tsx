import type { Status } from '../lib/status'
import { DoneIcon, NotYetIcon } from './icons'

const looks = {
  quiet: 'text-muted',
  'not-yet': 'text-muted',
  done: 'font-semibold text-green',
  out: 'font-semibold text-red',
  won: 'font-semibold text-ink',
}

export function StatusLine({ status }: { status: Status }) {
  return (
    <p className={`flex items-center gap-1.5 text-status ${looks[status.look]}`}>
      {status.look === 'done' && <DoneIcon />}
      {status.look === 'not-yet' && <NotYetIcon />}
      {status.text}
    </p>
  )
}
