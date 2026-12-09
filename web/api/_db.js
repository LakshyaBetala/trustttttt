// Neon Postgres over its HTTP SQL endpoint (what @neondatabase/serverless does, without the dependency). Not a route.
// Env: DATABASE_URL (set by the Vercel <-> Neon integration). Every query is parameterised: values travel in `params`, never in the text.
// The schema creates itself: a query that hits a missing table runs migrate() once and retries. `node web/api/_db.js` runs it by hand.
'use strict';

const SCHEMA = [
  `create table if not exists players (
    id uuid primary key default gen_random_uuid(),
    name text,                                  -- optional, shown on boards; unique ignoring case
    token_hash text not null unique,            -- sha256 of the device token (the token itself is never stored)
    recovery_hash text,                         -- unused since v2.61 (sign-in is Google or an email code)
    platform text not null default 'web',
    banned boolean not null default false,      -- hidden from every board
    deaths integer not null default 0,          -- lifetime deaths: only ever goes up (Hall of Shame)
    created_at timestamptz not null default now(),
    last_seen timestamptz not null default now())`,
  `create unique index if not exists players_name_ci on players (lower(name))`,
  `create table if not exists world_bests (
    player_id uuid not null references players(id) on delete cascade,
    world smallint not null,
    best_deaths integer not null, best_deaths_ms integer not null,   -- fewest deaths, and the time of that run
    best_ms integer not null, best_ms_deaths integer not null,       -- fastest time, and the deaths of that run
    version text, at timestamptz not null default now(),
    primary key (player_id, world))`,
  `create table if not exists daily_bests (
    player_id uuid not null references players(id) on delete cascade,
    day date not null, deaths integer not null, ms integer not null, at timestamptz not null default now(),
    primary key (player_id, day))`,
  `create index if not exists daily_bests_day on daily_bests (day, deaths, ms)`,
  // web purchases linked to an account; deleting the player keeps the payment row (what payment records need) without the link
  `create table if not exists purchases (
    payment_id text primary key, sku text not null,
    player_id uuid references players(id) on delete set null,
    created_at timestamptz not null default now())`,
  `create index if not exists purchases_player on purchases (player_id)`,
  // fixed-window counters for rate limits; keys are 'kind:<player id or sha256 of ip>'
  `create table if not exists rate (key text primary key, start timestamptz not null default now(), n integer not null default 0)`,
  // v2.59: a Google account behind a player (its 'sub', never the email) and the game's save, so progress follows the player
  `alter table players add column if not exists google_sub text`,
  `create unique index if not exists players_google on players (google_sub)`,
  `alter table players add column if not exists save_data text`,
  `alter table players add column if not exists save_at timestamptz`,
  // v2.61: email sign-in (a hash of the address, never the address) and its one-time codes
  `alter table players add column if not exists email_hash text`,
  `create unique index if not exists players_email on players (email_hash)`,
  // v2.65: total aura (aura + what the owned skins cost), worked out from the cloud save, for the AURA board
  `alter table players add column if not exists aura_total integer`,
  `create table if not exists otps (email_hash text primary key, code_hash text not null, at timestamptz not null default now(), tries integer not null default 0)`,
];

const endpoint = () => { const u = process.env.DATABASE_URL; if (!u) throw Object.assign(new Error('no database'), { status: 503 }); return { url: u, at: 'https://' + new URL(u).hostname + '/sql' }; };
async function post(body) {
  const e = endpoint(), r = await fetch(e.at, { method: 'POST', headers: { 'Neon-Connection-String': e.url, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.message || 'db ' + r.status), { code: j.code });
  return j;
}
const migrate = () => post({ queries: SCHEMA.map(query => ({ query, params: [] })) }); // one transaction
// sql(text, params) -> rows (objects). int columns come back as numbers, bigint (count(*)) as strings: cast ::int.
async function sql(query, params = []) {
  try { return (await post({ query, params })).rows; } catch (e) {
    if (e.code !== '42P01' && e.code !== '42703') throw e; // undefined table or column: a fresh database, or one from before a new column
    await migrate(); return (await post({ query, params })).rows;
  }
}
// Adds `amount` to a fixed window counter and returns the total inside the current window of `secs` seconds.
async function bump(key, secs, amount = 1) {
  if (Math.random() < 0.01) sql(`delete from rate where start < now() - interval '1 day'`).catch(() => {}); // housekeeping
  const r = await sql(`insert into rate (key, start, n) values ($1, now(), $3) on conflict (key) do update set
      n = case when rate.start < now() - make_interval(secs => $2) then $3 else rate.n + $3 end,
      start = case when rate.start < now() - make_interval(secs => $2) then now() else rate.start end
    returning n`, [key, secs, amount]);
  return r[0].n;
}

module.exports = { sql, migrate, bump, SCHEMA };
if (require.main === module) migrate().then(() => console.log('schema ok'), e => { console.error('migrate failed:', e.message); process.exit(1); });
