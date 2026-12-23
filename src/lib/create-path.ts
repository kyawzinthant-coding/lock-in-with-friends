export type CreateFields = { goal?: string; dare?: string; start?: string; nickname?: string }

/** The address of the Create form with these fields filled in. Any text is safe here, also "&" and "#". */
export function createPath(fields: CreateFields): string {
  const filled = Object.entries(fields).filter(([, text]) => text)
  return filled.length > 0 ? `/new?${new URLSearchParams(filled)}` : '/new'
}
