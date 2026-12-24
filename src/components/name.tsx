import { needsTallLines } from '../lib/goal-size'
import { Tag } from './tag'

// For short names, and for names over 9 characters.
const sizes = {
  normal: ['text-name', 'text-[0.9375rem]'],
  panel: ['text-name short:text-base', 'text-[0.9375rem]'],
  crowd: ['text-base', 'text-sm'],
  list: ['text-[0.9375rem]', 'text-label'],
  solo: ['font-display text-[2rem]', 'font-display text-[1.375rem]'],
}

type Props = { name: string; isYou?: boolean; size?: keyof typeof sizes }

/** A nickname, with a "You" tag if it is yours. Long names wrap and are never cut off. */
export function Name({ name, isYou, size = 'normal' }: Props) {
  const isLong = [...name].length > 9 // [...text] counts an emoji as one character
  const isTall = needsTallLines(name)
  const lines = isTall ? 'leading-normal' : size === 'solo' ? 'leading-[1.05]' : 'leading-[1.2]'
  const weight = size === 'solo' && !isTall ? 'font-normal' : 'font-extrabold'
  return (
    <p className={`max-w-full wrap-anywhere text-balance ${sizes[size][isLong ? 1 : 0]} ${lines} ${weight}`}>
      <bdi>{name}</bdi>{' '}
      {isYou && (
        <span className="ml-1 align-[2px] leading-none">
          <Tag>You</Tag>
        </span>
      )}
    </p>
  )
}
