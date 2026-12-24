// Holds the main action. It stays at the bottom of the screen, clear of the iPhone home bar.
export function BottomBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 z-1 mt-auto grid gap-2 border-t border-line bg-white px-5 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
      {children}
    </div>
  )
}
