import { AlertIcon } from './icons'

type Props = React.ComponentProps<'input'> & { name: string; label: string; hint: string; error?: string }

/** A text or date box with its label, a hint, and what is wrong with it. */
export function Field({ name, label, hint, error, ...props }: Props) {
  const hintId = `${name}-hint`
  const errorId = `${name}-error`
  return (
    <div>
      <label htmlFor={name} className="block font-display text-xl leading-[1.2] font-normal text-balance">
        {label}
      </label>
      <p id={hintId} className="mt-0.5 text-note text-balance">
        {hint}
      </p>
      {/* The scroll margins keep the label and the box clear of the bottom bar when the box gets the focus. */}
      <input
        {...props}
        id={name}
        name={name}
        aria-describedby={error ? `${hintId} ${errorId}` : hintId}
        aria-invalid={error ? true : undefined}
        className={`mt-2 block h-14 w-full min-w-0 scroll-mt-20 scroll-mb-40 appearance-none rounded-field border-[2.5px] border-ink px-3.5 text-name leading-[1.3] focus-visible:outline-offset-2 ${
          error ? 'bg-sun' : 'bg-white'
        }`}
      />
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </div>
  )
}

export function FieldError({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <p id={id} className="mt-2 flex items-center gap-1.5 text-note font-bold">
      <AlertIcon />
      {children}
    </p>
  )
}
