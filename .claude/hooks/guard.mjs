// PreToolUse hook. Claude Code runs this before each tool call and sends the call
// as JSON on stdin. Exit 0 lets it through. Exit 2 blocks it and shows Claude stderr.
//
// It splits a shell command into words instead of searching the raw text, so a
// commit message that mentions "git push --force" is not mistaken for one.
import { readFileSync } from 'node:fs'

const WRAPPERS = new Set(
  'sudo env command exec time nohup xargs npx bunx pnpm npm yarn dlx x if then else elif while until do ! { timeout nice'.split(' '),
)
const SHELLS = new Set(['bash', 'sh', 'zsh', 'dash'])

const isEnvFile = (word) =>
  /(^|[/=:@])\.env([.*?[].*)?$/.test(word) && !/\.env\.example$/.test(word)

// "{a,b}.ts" becomes ["a.ts", "b.ts"]. The innermost braces go first.
function expandBraces(glob) {
  const [, before, list, after] = glob.match(/^(.*)\{([^{}]*)\}(.*)$/s) ?? []
  if (list === undefined) return [glob]
  return list.split(',').flatMap((item) => expandBraces(before + item + after))
}

// Whether a search glob such as "*" or "*.{ts,local}" would include an .env file.
// Grep accepts several globs in one text, separated by commas or spaces.
function globHitsEnvFile(glob) {
  return expandBraces(glob)
    .flatMap((text) => text.split(/[\s,]+/))
    .some((one) => {
      const pattern = one
        .split('/')
        .pop()
        .replace(/[.+^$()|{}\\]/g, '\\$&')
        .replace(/\*+/g, '.*')
        .replace(/\?/g, '.')
      const names = ['.env', '.env.local', '.env.production']
      return isEnvFile(one) || names.some((name) => new RegExp(`^${pattern}$`).test(name))
    })
}

// Turns "a 'b c' && d > f" into [{ words: ['a', 'b c'], files: [] }, { words: ['d'], files: ['f'] }].
function parse(input) {
  const text = input
    .replace(/\\\n/g, ' ')
    // Heredoc bodies are data, unless they are fed to a shell.
    .replace(/^(.*)(?<!<)<<-?(?!<)[ \t]*(['"]?)(\w+)\2(.*)\n(?:[\s\S]*?\n)??[ \t]*\3[ \t]*$/gm, (all, before, _q, _tag, after) =>
      /\b(ba|z|da)?sh\b/.test(before) ? all : before + after,
    )
  const commands = []
  const nested = [] // code inside "$(...)" or "`...`"
  let current = { words: [], files: [] }
  let word = null
  let redirect = false
  let live = false

  const endWord = () => {
    if (word !== null) {
      current[redirect ? 'files' : 'words'].push(word)
      if (live) nested.push(...[...word.matchAll(/\$\(([\s\S]*)\)|`([^`]*)`/g)].map((m) => m[1] ?? m[2]))
      redirect = false
    }
    word = null
    live = false
  }
  const endCommand = () => {
    endWord()
    if (current.words.length || current.files.length) commands.push(current)
    current = { words: [], files: [] }
    redirect = false
  }

  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === "'") {
      const end = text.indexOf("'", i + 1)
      word = (word ?? '') + text.slice(i + 1, end < 0 ? undefined : end)
      if (end < 0) break
      i = end
    } else if (c === '"') {
      word ??= ''
      for (i++; i < text.length && text[i] !== '"'; i++) {
        if (text[i] === '\\') i++
        else if (text[i] === '`' || (text[i] === '$' && text[i + 1] === '(')) live = true
        word += text[i] ?? ''
      }
    } else if (c === '\\') {
      word = (word ?? '') + (text[++i] ?? '')
    } else if (c === '#' && word === null) {
      while (i + 1 < text.length && text[i + 1] !== '\n') i++
    } else if (c === '<' || c === '>' || (c === '&' && text[i + 1] === '>')) {
      if (/^\d+$/.test(word ?? '')) word = null // the 2 in 2>file
      endWord()
      while (/[<>&]/.test(text[i + 1] ?? '')) i++
      redirect = true
    } else if (/[;&|()`\n]/.test(c)) {
      endCommand()
    } else if (/\s/.test(c)) {
      endWord()
    } else {
      word = (word ?? '') + c
    }
  }
  endCommand()
  return [...commands, ...nested.flatMap(parse)]
}

// The arguments that are not flags. `takesValue` lists flags whose next word is their value.
function positional(args, takesValue = []) {
  return args.filter((a, i) => !a.startsWith('-') && !takesValue.includes(args[i - 1]))
}

function checkGit(args) {
  const skip = ['-C', '-c', '--git-dir', '--work-tree']
  let i = 0
  while (args[i]?.startsWith('-')) i += skip.includes(args[i]) ? 2 : 1
  const sub = args[i]
  const rest = args.slice(i + 1)

  if (sub === 'add' && rest.some((a) => a === '--force' || /^-[a-zA-Z]*f/.test(a)))
    return 'git add --force can commit ignored files such as .env.'
  if (sub !== 'push') return
  if (rest.some((a) => /^--(force|mirror|all|branches)/.test(a) || /^-[a-zA-Z]*f/.test(a)))
    return 'Force pushes and pushes of every branch are not allowed.'
  const refs = positional(rest, ['-o', '--push-option', '--receive-pack', '--exec']).slice(1)
  if (!refs.length) return 'Name the branch: git push -u origin <branch>.'
  for (const ref of refs) {
    if (ref.startsWith('+')) return 'Force pushes are not allowed.'
    const target = ref.split(':').pop().replace(/^refs\/heads\//, '')
    if (target === 'main') return 'Do not push to main. Open a pull request.'
    if (/^(HEAD|@)?$/.test(target) || /[$*`]/.test(target))
      return 'Name the branch literally, so the hook can see it is not main.'
  }
}

function checkGh(args) {
  const valued = ['-R', '--repo', '-X', '--method', '-f', '-F', '--field', '--raw-field', '-H', '--header', '--input', '-q', '--jq']
  const [area, action] = positional(args, valued)
  const all = args.join(' ')
  if (area === 'pr' && action === 'merge') return 'Merge only with scripts/merge-pr.sh <number>.'
  if (area === 'repo' && action === 'create' && args.includes('--push')) return 'This pushes to main.'
  if (area === 'alias' && action !== 'list') return 'A gh alias could hide a merge.'
  if (area !== 'api') return
  if (/\/merges?\b|mergePullRequest|PullRequestAutoMerge|enqueuePullRequest|mergeBranch|createCommitOnBranch|updateRef/.test(all))
    return 'Merge only with scripts/merge-pr.sh <number>.'
  if (/\/(contents|git\/refs)\b/.test(all) && args.some((a) => /^(-X|-f|-F|--(method|field|raw-field|input))/.test(a)))
    return 'Change branches with git and a pull request, not the GitHub API.'
}

function checkVercel(args) {
  // A list of safe commands, because a bare `vercel` deploys, and a project's first deploy is production.
  const safe = ['build', 'dev', 'env', 'help', 'inspect', 'link', 'list', 'login', 'logs', 'ls', 'project', 'pull', 'whoami']
  const [action] = positional(args, ['-t', '--token', '-S', '--scope', '--cwd', '-A', '--local-config'])
  if (safe.includes(action) || args.includes('--version') || args.includes('--help')) return
  return 'Vercel deploys only through its GitHub integration.'
}

// The development project. Brian allowed "supabase db push" to it on 2026-12-23.
// Remove this before real people use that database.
const DEV_PROJECT = 'ohocukocfuurqlomrybn'
const LOCAL = /\b(localhost|127\.0\.0\.1)\b/

function checkSupabase(args) {
  // Only commands known to be safe pass, so a new command or flag is blocked until someone adds it.
  const valued = ['--workdir', '--project-ref', '--db-url', '--profile', '-o', '--output', '--output-format', '--log-level', '--agent']
  const [area, action] = positional(args, valued)
  const safeAreas = ['help', 'init', 'inspect', 'issues', 'link', 'login', 'logs', 'services', 'start', 'status', 'stop', 'unlink', 'whoami']
  const safe = ['db advisors', 'db diff', 'db dump', 'db lint', 'db start', 'functions new', 'functions serve', 'gen types', 'migration list', 'migration new', 'orgs list', 'projects list']
  if (!area || safeAreas.includes(area) || safe.includes(`${area} ${action}`) || args.includes('--help')) return

  // Only these exact words, so no other flag or project can slip in.
  const [first, second, ...rest] = args
  const pushOptions = [`--remote=${DEV_PROJECT}`, '--dry-run', '--yes']
  if (first === 'db' && second === 'push' && rest.includes(pushOptions[0]) && rest.every((a) => pushOptions.includes(a))) return

  const url = args.find((a, i) => a.startsWith('--db-url=') || args[i - 1] === '--db-url')
  const remote = args.some((a) => /^--(remote|linked|project-ref)/.test(a)) || (url && !LOCAL.test(url))
  if (remote || !(url || args.includes('--local')))
    return 'This can change a hosted Supabase project. Add --local if you mean a local one.'
}

function checkCommand({ words, files }) {
  if (files.some(isEnvFile)) return 'Do not read or write .env files. Use .env.example.'

  // Skip what comes before the program, such as "FOO=1 sudo" or "pnpm dlx".
  const isSetting = (w) => /^\w+=/.test(w)
  let i = 0
  while (i < words.length && (WRAPPERS.has(words[i]) || isSetting(words[i]) || (i > 0 && /^(-|\d)/.test(words[i])))) i++

  // In "pnpm -C dir supabase", "dir" may be the program or the value of -C. Check both readings.
  const afterFlag = i > 0 && words[i - 1].startsWith('-')
  if (afterFlag && i < words.length) {
    const reason = checkCommand({ words: ['env', ...words.slice(i + 1)], files: [] })
    if (reason) return reason
  }
  // In "npx -c 'supabase db push'", the value is a whole command.
  const inner = words.slice(0, i + 1).filter((w, n) => n > 0 && /\s/.test(w)).map((w) => w.replace(/^--?[\w-]+=/, ''))
  return inner.map(checkBash).find(Boolean) ?? checkProgram(words, words.slice(i))
}

function checkProgram(words, [program = '', ...args]) {
  const name = program.split('/').pop().replace(/(.)@.*$/, '$1')
  const all = words.join(' ')

  // ls and test show that a file exists, not what is in it.
  if (!['ls', 'test', '['].includes(name) && words.some(isEnvFile))
    return 'Do not read or commit .env files. Use .env.example.'

  if (SHELLS.has(name)) return args.map(checkBash).find(Boolean)
  if (name === 'eval') return checkBash(args.join(' '))
  if (name === 'git') return checkGit(args)
  if (name === 'gh') return checkGh(args)
  if (name === 'vercel' || name === 'vc') return checkVercel(args)
  if (name === 'supabase') return checkSupabase(args)
  if (['psql', 'pg_restore', 'dropdb', 'createdb'].includes(name) && !LOCAL.test(all))
    return 'Use an address with localhost or 127.0.0.1. Remote databases are off limits.'
  if (name === 'curl' || name === 'wget') {
    // Short flags can be joined, as in -sX.
    const writes = args.some((a) => /^(-[a-zA-Z]*[XdFT]|--(request|data|json|form|upload-file|method|post|body))/.test(a))
    if (writes && /supabase\.(co|com)\b|api\.vercel\.com|api\.github\.com/.test(all))
      return 'Do not change Supabase, Vercel or GitHub through their web APIs.'
  }
}

function checkBash(command) {
  return parse(command).map(checkCommand).find(Boolean)
}

function check({ tool_name: tool, tool_input: input }) {
  if (tool === 'Bash') return checkBash(input.command)
  if ([input.file_path, input.path].some((p) => p && isEnvFile(p))) return 'Do not read or edit .env files. Use .env.example.'
  if (input.glob && globHitsEnvFile(input.glob)) return 'This would search .env files. Name the file type, such as "*.ts".'
}

// Any crash must block. Node exits 1 on a crash, which Claude Code would let through.
try {
  const reason = check(JSON.parse(readFileSync(0, 'utf8')))
  if (reason) {
    console.error(`Blocked by .claude/hooks/guard.mjs: ${reason}`)
    process.exitCode = 2
  }
} catch (error) {
  console.error(`Blocked: guard.mjs failed: ${error.message}`)
  process.exitCode = 2
}
