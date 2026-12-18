import "server-only";
import seed from "@/data/assumptions.json";

type Query = <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T[]>;

let queryPromise: Promise<Query> | null = null;

async function connect(): Promise<Query> {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (url) {
    const { neon } = await import("@neondatabase/serverless");
    const sql = neon(url);
    return (async (text: string, params: unknown[] = []) => (await sql.query(text, params)) as never) as Query;
  }
  if (process.env.VERCEL) {
    throw new Error("DATABASE_URL is not set. Add a Neon Postgres database to this Vercel project (Storage tab), then redeploy.");
  }
  // Local development only: an embedded Postgres stored in ./.pglite
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite(process.env.PGLITE_DIR || "./.pglite");
  return (async (text: string, params: unknown[] = []) => (await db.query(text, params)).rows as never) as Query;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'agent',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS assumption_versions (
    id SERIAL PRIMARY KEY,
    version TEXT UNIQUE NOT NULL,
    data JSONB NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS proposals (
    ref TEXT PRIMARY KEY,
    agent_email TEXT NOT NULL,
    agent_name TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    inputs JSONB NOT NULL,
    assumptions_version_id INTEGER NOT NULL REFERENCES assumption_versions(id),
    totals JSONB NOT NULL,
    client_logo TEXT,
    client_logo_dark TEXT,
    email_status TEXT NOT NULL DEFAULT 'not_sent',
    email_error TEXT,
    emailed_at TIMESTAMPTZ,
    email_log JSONB NOT NULL DEFAULT '[]'::jsonb
  )`,
  `CREATE INDEX IF NOT EXISTS proposals_agent_idx ON proposals (agent_email, created_at DESC)`,
];

let ready: Promise<void> | null = null;

async function migrate(q: Query) {
  for (const s of SCHEMA) await q(s);
  const rows = await q<{ n: number }>("SELECT count(*)::int AS n FROM assumption_versions");
  if (rows[0].n === 0) {
    await q(
      "INSERT INTO assumption_versions (version, data, note, created_by) VALUES ($1, $2, $3, $4) ON CONFLICT (version) DO NOTHING",
      [seed.version, JSON.stringify(seed), "Version 1: seeded from the APGC skill's assumptions.json", "seed"],
    );
  }
}

export async function query<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  if (!queryPromise) queryPromise = connect();
  const q = await queryPromise;
  if (!ready) ready = migrate(q).catch((e) => { ready = null; throw e; });
  await ready;
  return q<T>(text, params);
}
