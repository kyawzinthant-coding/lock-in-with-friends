'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { BottomBar } from '../../../components/bottom-bar'
import { Button } from '../../../components/button'
import { NotSaved } from '../../../components/error-note'
import { FieldError } from '../../../components/field'
import { textError } from '../../../lib/text-error'
import { joinPact, type ActionResult } from '../../actions'
import { useShowNewState } from './use-show-new-state'

type Props = {
  slug: string
  filled: string
  character: React.ReactNode // stands on the box
  children: React.ReactNode // goes between the box and the button
}

/** One big box for the nickname, already filled in. */
export function JoinForm({ slug, filled, character, children }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const showNewState = useShowNewState(slug)
  // "saving" stays true until the page has changed too, so the button never comes back for a moment.
  const [saving, startSaving] = useTransition()
  const [notSaved, setNotSaved] = useState(false)
  // The first value only. It can change later, and would then replace a name nobody has touched.
  const [startValue] = useState(filled)
  const [badNickname, setBadNickname] = useState<string | null>(null) // the one that was refused

  // Runs after the error is on the page.
  useEffect(() => {
    if (badNickname !== null) input.current?.focus()
  }, [badNickname])

  function save(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault() // otherwise the browser sends the form itself and loads a new page
    if (saving) return // a double tap

    const nickname = input.current!.value
    setNotSaved(false)
    setBadNickname(null)
    startSaving(async () => {
      const result = await joinPact(slug, nickname).catch(
        (): ActionResult => ({ ok: false, errors: ['failed'] }), // the connection dropped
      )
      if (result.ok) return // the answer brought the new page along, without this form

      const [error] = result.errors
      if (error === 'bad_nickname') setBadNickname(nickname)
      else if (error === 'failed') setNotSaved(true)
      else await showNewState(error, { nickname })
    })
  }

  // The box keeps its own text (defaultValue, not value), so an error never clears it.
  return (
    <>
      {/* "grow" takes the spare height, so there is no gap above the button. */}
      <div className="flex grow flex-col">
        {/* The feet go a bit behind the white. */}
        <div className="mt-auto -mb-1 px-side pt-4">
          <div className="ml-2 w-32 short:w-24">{character}</div>
        </div>
        <form id="join" onSubmit={save} noValidate className="relative bg-white px-side pt-5 pb-6">
          <label htmlFor="nickname" className="block font-display text-2xl leading-[1.1] font-normal text-balance">
            What do your friends call you?
          </label>
          <input
            ref={input}
            id="nickname"
            name="nickname"
            defaultValue={startValue}
            autoComplete="nickname"
            autoCapitalize="words"
            enterKeyHint="go"
            aria-describedby={badNickname === null ? 'nickname-hint' : 'nickname-hint nickname-error'}
            aria-invalid={badNickname === null ? undefined : true}
            className={`mt-2 block h-18 w-full min-w-0 scroll-mt-20 scroll-mb-40 appearance-none rounded-field border-[2.5px] border-ink px-3.5 font-display text-[2rem] leading-[1.3] font-normal focus-visible:outline-offset-2 ${
              badNickname === null ? 'bg-white' : 'bg-sun'
            }`}
          />
          {badNickname !== null && (
            <FieldError id="nickname-error">{textError(badNickname, 'nickname', 24)}</FieldError>
          )}
          <p id="nickname-hint" className="mt-2.5 text-note text-pretty">
            Friends see this name. They never see your email or photo.
          </p>
        </form>
        {children}
      </div>
      <BottomBar>
        {notSaved && <NotSaved />}
        <Button form="join" saving={saving}>
          I’m in
        </Button>
      </BottomBar>
    </>
  )
}
