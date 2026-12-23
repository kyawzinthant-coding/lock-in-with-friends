import type { NextConfig } from 'next'

const config: NextConfig = {
  // Both of these make "next dev" write to AGENTS.md. This project keeps its rules in CLAUDE.md.
  // agentUpgrade also warns about security updates to Next.js, so use GitHub's Dependabot alerts for those.
  agentRules: false,
  experimental: { agentUpgrade: false },
}

export default config
