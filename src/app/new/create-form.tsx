'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { BottomBar } from '../../components/bottom-bar'
import { Button } from '../../components/button'
import { ErrorNote } from '../../components/error-note'
import { Field } from '../../components/field'
import { createPath, type CreateFields } from '../../lib/create-path'
import { textError } from '../../lib/text-error'
import { createPact, type ActionError, type ActionResult } from '../actions'

type Day = { date: string; label: string } // "2027-01-22" and "Jan 22"
type Props = { filled: CreateFields; first: Day; last: Day }

export function CreateForm({ filled, first, last }: Props) {
  const router = useRouter()
  const form = useRef<HTMLFormElement>(null)
  const [saving, setSaving] = useState(false)
  // What went wrong with the last try, and what was sent, because the words depend on both.
  const [failure, setFailure] = useState<{ errors: ActionError[]; sent: Required<CreateFields> } | null>(null)

  // Runs after the errors are on the page.
  useEffect(() => {
    if (failure) form.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus()
  }, [failure])

  function readFields() {
    const data = new FormData(form.current!)
    const read = (name: string) => String(data.get(name))
    return { goal: read('goal'), dare: read('dare'), start: read('start'), nickname: read('nickname') }
  }

  // The boxes keep their own text (defaultValue, not value), so an error never clears them.
  async function save(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault() // otherwise the browser sends the form itself and loads a new page
    if (saving) return // a double tap

    const sent = readFields()
    setSaving(true)
    setFailure(null)

    const { goal, dare, start, nickname } = sent
    const result = await createPact({ goal, dare, startDate: start, nickname }).catch(
      (): ActionResult => ({ ok: false, errors: ['failed'] }), // the connection dropped
    )
    if (result.ok) {
      // "replace", so that Back goes to Home and not to this form. The button says "Saving…" until then.
      router.replace(`/p/${result.slug}`)
      return
    }
    if (result.errors.includes('not_signed_in')) {
      // Shows the Google button instead. The address brings everything back after signing in.
      router.replace(`${createPath(sent)}&signin=expired`)
      return
    }

    setSaving(false)
    setFailure({ errors: result.errors, sent })
    // Midnight may have passed since this page opened. This gets the new first and last day.
    if (result.errors.includes('bad_start_date')) router.refresh()
  }

  // Puts the fields into this page's address, so Back opens the form filled in.
  function keepFields() {
    window.history.replaceState(null, '', createPath(readFields()))
  }

  const has = (error: ActionError) => failure?.errors.includes(error)
  const errorIn = (name: 'goal' | 'dare' | 'nickname', max: number) =>
    failure && has(`bad_${name}`) ? textError(failure.sent[name], name, max) : undefined

  return (
    <>
      <form id="create" ref={form} onSubmit={save} noValidate className="mt-4 grid grow content-start gap-5.5 bg-white px-side pt-5 pb-6">
        <Field
          name="goal"
          label="Goal"
          hint="Like “No sugar”"
          defaultValue={filled.goal}
          error={errorIn('goal', 60)}
        />
        <Field
          name="dare"
          label="Dare for the first one out"
          hint="Like “sing karaoke at Siam”"
          defaultValue={filled.dare}
          error={errorIn('dare', 80)}
        />
        <Field
          name="start"
          type="date"
          label="First day"
          hint={`From tomorrow to ${last.label}`}
          defaultValue={filled.start}
          min={first.date}
          max={last.date}
          error={has('bad_start_date') ? `Pick a day from ${first.label} to ${last.label}` : undefined}
        />
        <Field
          name="nickname"
          label="Your nickname"
          hint="Friends see this, never your email or photo"
          autoComplete="nickname"
          defaultValue={filled.nickname}
          error={errorIn('nickname', 24)}
        />
      </form>
      <BottomBar>
        {failure?.errors.some((error) => !error.startsWith('bad_')) && (
          <ErrorNote>
            <b>That didn’t save.</b> Check <HomeLink keepFields={keepFields} /> before you try again.
          </ErrorNote>
        )}
        <Button form="create" saving={saving}>
          Create challenge
        </Button>
      </BottomBar>
    </>
  )
}

// A plain <a>, not <Link>: Back must load the form again from its new address. With <Link>, Next.js
// would show its own copy of the page from before. "after:" makes the tap area at least 44px high.
function HomeLink({ keepFields }: { keepFields: () => void }) {
  return (
    // eslint-disable-next-line @next/next/no-html-link-for-pages -- see above, <Link> loses the text
    <a
      href="/"
      onClick={keepFields}
      className="relative font-semibold underline underline-offset-3 after:absolute after:-inset-x-2 after:-top-5 after:-bottom-2"
    >
      Home
    </a>
  )
}
