import type { NextConfig } from 'next'

const config: NextConfig = {
  // Both of these make "next dev" write to AGENTS.md. This project keeps its rules in CLAUDE.md.
  // agentUpgrade also warns about security updates to Next.js, so use GitHub's Dependabot alerts for those.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // These readers get the title and the link preview in the <head>, before anything else. Next.js has its own
  // list, but it leaves out some chat apps. Real browsers all start with "Mozilla/", and only bots add these words.
  htmlLimitedBots: /^(?!Mozilla\/)|bot|crawler|spider|preview|externalhit|compatible;|viber|zalo/i,
}

export default config
