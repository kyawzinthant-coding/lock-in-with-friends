// The page shell: full width on a phone, a centered 480px column on anything larger.
export function Screen({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-column flex-col bg-white">{children}</main>
  )
}
