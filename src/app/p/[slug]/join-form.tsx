'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { BottomBar } from '../../../components/bottom-bar'
import { Button } from '../../../components/button'
import { NotSaved } from '../../../components/error-note'
import { FieldError } from '../../../components/field'
import { textError } from '../../../lib/text-error'
import { joinPact, type ActionResult } from '../../actions'
import { useShowNewState } from './use-show-new-state'

type Props = { slug: string; filled: string; children: React.ReactNode }

/** One big box for the nickname, already filled in. "children" goes between the box and the button. */
export function JoinForm({ slug, filled, children }: Props) {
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
      <form id="join" onSubmit={save} noValidate className="mt-4 bg-white px-side pt-5 pb-4">
        <label htmlFor="nickname" className="block font-display text-xl leading-[1.2] font-normal text-balance">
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
          className={`mt-3 block h-20 w-full min-w-0 scroll-mt-20 scroll-mb-40 appearance-none rounded-field border-[2.5px] border-ink px-4 font-display text-[2rem] leading-[1.3] font-normal focus-visible:outline-offset-2 ${
            badNickname === null ? 'bg-white' : 'bg-sun'
          }`}
        />
        {badNickname !== null && (
          <FieldError id="nickname-error">{textError(badNickname, 'nickname', 24)}</FieldError>
        )}
        <p id="nickname-hint" className="mt-3 text-note text-balance">
          Friends see this name. They never see your email or photo.
        </p>
      </form>
      {children}
      <BottomBar>
        {notSaved && <NotSaved />}
        <Button form="join" saving={saving}>
          I’m in
        </Button>
      </BottomBar>
    </>
  )
}
