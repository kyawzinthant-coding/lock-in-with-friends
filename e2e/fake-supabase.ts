// A small stand-in for Supabase, for tests only. Database calls run in a real Postgres (PGlite) with
// our real migration. Google sign-in is instant: whoever "google" is set to comes back signed in.
import { createHash, generateKeyPairSync, randomUUID, sign } from 'node:crypto'
import { once } from 'node:events'
import { createServer, type IncomingMessage } from 'node:http'
import type { AddressInfo } from 'node:net'
import { createTestDb, type TestDb } from '../src/db/test-db'

export const KEY = 'sb_publishable_test'

const person = (n: number, name: string) => ({
  id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
  name,
  email: `person${n}@example.com`,
  photo: `https://photos.example.com/${n}`,
})
export const people = { aung: person(1, 'Aung Kyaw'), may: person(2, 'May Thu') }
type Person = (typeof people)['aung']
export const crowd = Array.from({ length: 19 }, (_, i) => person(i + 3, `Friend ${i + 3}`)) // to fill a pact

type Reply = { status: number; body?: unknown; location?: string }
type Row = { result: unknown }

const base64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')
const now = () => Math.floor(Date.now() / 1000)
const authError = (code: string): Reply => ({ status: 400, body: { error_code: code, msg: code } })

export type FakeSupabase = Awaited<ReturnType<typeof startFakeSupabase>>

/** Starting Postgres takes most of a second, so the tests share one. startFakeSupabase empties it. */
export const createDb = () => createTestDb([...Object.values(people), ...crowd].map(({ id }) => id))

export async function startFakeSupabase(port: number, db: TestDb) {
  // Undo everything a test can change: the current person, the pacts and the day.
  await db.call('reset role')
  await db.call('truncate public.pacts cascade')
  await db.call('create or replace function private.today() returns date language sql as $$ select private.bangkok_day(now()) $$')

  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
  const kid = randomUUID() // the app remembers keys by this name, so each fake needs its own

  const controls = {
    google: people.aung as Person | null, // who signs in next. null presses "Cancel"
    failing: null as RegExp | null, // addresses that match this answer 503
    signInSeconds: 3600, // how long a new sign-in lasts. A refresh always gives an hour
  }
  const codes = new Map<string, { person: Person; challenge: string | null }>()
  const refreshTokens = new Map<string, Person>()
  const replacedBy = new Map<string, { token: string; reply: Reply }>() // used refresh tokens, and what they gave
  const accessTokens = new Map<string, { person: Person; expires: number; refresh_token: string }>()

  function newSession(person: Person, seconds = 3600, oldToken?: string): Reply {
    const user_metadata = {
      full_name: person.name,
      name: person.name,
      email: person.email,
      avatar_url: person.photo,
      picture: person.photo,
    }
    const user = { id: person.id, aud: 'authenticated', email: person.email, user_metadata }
    const expires_at = now() + seconds
    const claims = { sub: person.id, aud: user.aud, role: user.aud, email: person.email, user_metadata }
    const session = { iss: `http://localhost:${port}/auth/v1`, iat: now(), exp: expires_at, session_id: randomUUID() }
    const content = `${base64({ alg: 'ES256', typ: 'JWT', kid })}.${base64({ ...claims, ...session })}`
    const signature = sign('sha256', Buffer.from(content), { key: privateKey, dsaEncoding: 'ieee-p1363' })
    const access_token = `${content}.${signature.toString('base64url')}`
    const refresh_token = randomUUID()
    accessTokens.set(access_token, { person, expires: expires_at, refresh_token })
    refreshTokens.set(refresh_token, person)
    const body = { access_token, refresh_token, token_type: 'bearer', expires_in: seconds, expires_at, user }
    const reply = { status: 200, body }
    if (oldToken) replacedBy.set(oldToken, { token: refresh_token, reply })
    return reply
  }

  // The app sends the browser here. The real one shows Google's page first.
  function authorize(query: URLSearchParams): Reply {
    const back = new URL(query.get('redirect_to') ?? '')
    if (controls.google) {
      const code = randomUUID()
      codes.set(code, { person: controls.google, challenge: query.get('code_challenge') })
      back.searchParams.set('code', code)
    } else {
      back.searchParams.set('error', 'access_denied')
      back.searchParams.set('error_description', 'The user denied the request')
    }
    return { status: 302, location: back.href }
  }

  // Codes and refresh tokens work once. But like the real one, the token before the newest gives the newest again,
  // for an app that never got the answer: https://supabase.com/docs/guides/auth/sessions
  function token(grant: string | null, body: Record<string, string>): Reply {
    if (grant === 'pkce') {
      const saved = codes.get(body.auth_code)
      codes.delete(body.auth_code)
      const challenge = createHash('sha256').update(body.code_verifier).digest('base64url')
      if (saved?.challenge !== challenge) return authError('bad_code_verifier')
      return newSession(saved.person, controls.signInSeconds)
    }
    const replaced = replacedBy.get(body.refresh_token)
    if (replaced && refreshTokens.has(replaced.token)) return replaced.reply
    const person = refreshTokens.get(body.refresh_token)
    refreshTokens.delete(body.refresh_token)
    return person ? newSession(person, 3600, body.refresh_token) : authError('refresh_token_not_found')
  }

  async function rpc(name: string, args: Record<string, unknown>, userId: string | null): Promise<Reply> {
    const names = Object.keys(args)
    if (![name, ...names].every((word) => /^\w+$/.test(word))) return { status: 404 }
    const list = names.map((arg, i) => `${arg} => $${i + 1}`).join(', ')
    await db.as(userId)
    try {
      const [row] = await db.call<Row>(`select public.${name}(${list}) as result`, Object.values(args))
      return row.result === '' ? { status: 204 } : { status: 200, body: row.result } // '' is "returns void"
    } catch (error) {
      const { code, message } = error as { code: string; message: string }
      const status = code !== '42501' ? 400 : userId ? 403 : 401 // 42501 is "permission denied"
      return { status, body: { code, message, details: null, hint: null } }
    }
  }

  async function answer(request: IncomingMessage): Promise<Reply> {
    const { pathname, searchParams } = new URL(request.url ?? '', 'http://localhost')
    if (controls.failing?.test(request.url ?? '')) return { status: 503, body: { message: 'Down' } }
    if (pathname === '/auth/v1/authorize') return authorize(searchParams)
    if (request.headers.apikey !== KEY) return { status: 401, body: { message: 'Invalid API key' } }
    if (pathname === '/auth/v1/.well-known/jwks.json') {
      const key = { ...publicKey.export({ format: 'jwk' }), kid, alg: 'ES256', use: 'sig' }
      return { status: 200, body: { keys: [key] } }
    }

    const text = (await request.toArray()).join('')
    const body = text ? JSON.parse(text) : {}
    if (pathname === '/auth/v1/token') return token(searchParams.get('grant_type'), body)

    const bearer = request.headers.authorization?.replace('Bearer ', '') ?? KEY
    const session = accessTokens.get(bearer)
    if (bearer !== KEY && !(session && session.expires > now())) {
      return { status: 401, body: { code: 'PGRST303', message: 'JWT expired' } }
    }
    if (pathname === '/auth/v1/logout') {
      const local = searchParams.get('scope') === 'local' // otherwise all devices of this person
      for (const [token, owner] of refreshTokens) {
        if (local ? token === session?.refresh_token : owner === session?.person) refreshTokens.delete(token)
      }
      return { status: 204 }
    }
    const name = pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/)?.[1]
    return name ? rpc(name, body, session?.person.id ?? null) : { status: 404 }
  }

  // The database remembers who is asking, so everything that uses it waits for its turn.
  let queue: Promise<unknown> = Promise.resolve()
  function inTurn<T>(work: () => Promise<T>): Promise<T> {
    const result = queue.then(work)
    queue = result.catch(() => {})
    return result
  }

  const server = createServer(async (request, response) => {
    const reply = await inTurn(() => answer(request)).catch((error): Reply => {
      console.error('The fake Supabase broke:', error)
      return { status: 500, body: { message: String(error) } }
    })
    const headers = { connection: 'close', 'content-type': 'application/json' }
    response.writeHead(reply.status, reply.location ? { ...headers, location: reply.location } : headers)
    response.end(reply.body === undefined ? undefined : JSON.stringify(reply.body))
  })
  await once(server.listen(port), 'listening')

  return Object.assign(controls, {
    port: (server.address() as AddressInfo).port, // for port 0, which picks a free one
    newSession,
    refuseTokens: () => accessTokens.clear(), // as if the project's signing key was replaced
    setToday: (day: string) => inTurn(() => db.setToday(day)),
    // Calls a database function as this person, without going through the app.
    async as<T>(person: Person, name: string, args: Record<string, unknown>) {
      const { status, body } = await inTurn(() => rpc(name, args, person.id))
      if (status >= 400) throw new Error(`${name}: ${JSON.stringify(body)}`)
      return body as T
    },
    async stop() {
      server.close()
      await once(server, 'close')
    },
  })
}
