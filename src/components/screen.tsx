// The page shell: full width on a phone, a centered 480px column on anything larger.
// "overflow-x-clip" is for the stamp on the board. It starts so large that phones would zoom out for a moment.
export function Screen({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-column flex-col overflow-x-clip bg-white">{children}</main>
  )
}
