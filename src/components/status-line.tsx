import type { Status } from '../lib/status'
import { DoneIcon, NotYetIcon } from './icons'

type Props = {
  status: Status
  size?: 'normal' | 'crowd' | 'solo'
  tight?: boolean // on the narrowest phones, "Not yet today" goes without its icon, because the words need the room
}

const sizes = {
  normal: 'gap-[5px] text-sm small:text-label',
  crowd: 'mb-0.5 gap-1 text-label leading-[1.35]',
  solo: 'gap-[5px] text-base',
}

export function StatusLine({ status: { text, icon }, size = 'normal', tight }: Props) {
  const look = `flex-none ${size === 'crowd' ? 'size-[13px] small:hidden' : 'size-[15px] small:size-[13px]'}`
  return (
    <p className={`inline-flex items-center font-extrabold ${icon ? 'whitespace-nowrap' : ''} ${sizes[size]}`}>
      {icon === 'done' && <DoneIcon className={look} />}
      {icon === 'not-yet' && <NotYetIcon className={tight ? `${look} small:hidden` : look} />}
      {text}
    </p>
  )
}
