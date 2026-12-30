// Runs before Vercel's script. A challenge is open to anyone with its link, and the part after "?" can hold a
// nickname, a goal or a dare. So we cut both out of every address before it is sent.
const CLEAN = `
window.vaq = [['beforeSend', (event) => ({
  ...event,
  url: event.url.replace(/[?#].*/, '').replace(/\\/p\\/.*/, '/p/challenge'),
})]]
window.va = (...args) => window.vaq.push(args)`

/** Counts visits with Vercel Web Analytics. Vercel serves the script itself, so it only exists on the live site. */
export function VisitorCount() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: CLEAN }} />
      <script defer src="/_vercel/insights/script.js" />
    </>
  )
}
