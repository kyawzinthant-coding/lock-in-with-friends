import { CopyLink } from './copy-link'

/** Goes in the bottom bar instead of the Google button, because Google refuses sign-in inside other apps. */
export function OpenInBrowser({ title, path }: { title: string; path: string }) {
  return (
    <>
      <p className="font-display text-xl leading-[1.15] font-extrabold">{title}</p>
      <p className="text-status leading-[1.35]">
        Google sign-in doesn’t work in this app. Paste the link into Safari or Chrome.
      </p>
      <CopyLink path={path} />
    </>
  )
}
