// A very small Redis client, shared by the Daily Folio and the contact form's rate limit.
// On Vercel it talks to Upstash over HTTPS (env KV_REST_API_URL and KV_REST_API_TOKEN, added by the
// Upstash integration). Without those variables, for example when developing locally without
// `vercel env pull`, it keeps everything in memory, which is lost when the server restarts.

type Cmd = (string | number)[];

const URL_ = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;

export const usingMemory = !URL_ || !TOKEN;

/** Runs commands in one round trip and returns their results in order. Throws if Redis reports an error. */
export async function redis(cmds: Cmd[]): Promise<unknown[]> {
  if (usingMemory) return cmds.map(memory);
  const res = await fetch(`${URL_}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmds.map((c) => c.map(String))),
    cache: "no-store",
    // never let a slow Redis hold up a request: callers fail open or report an error
    signal: AbortSignal.timeout(4_000),
  });
  if (!res.ok) throw new Error(`Redis HTTP ${res.status}`);
  const out = (await res.json()) as { result?: unknown; error?: string }[];
  return out.map((r) => {
    if (r.error) throw new Error(`Redis: ${r.error}`);
    return r.result;
  });
}

/* ------------------------------------------------------------------ in-memory stand-in */

type Value = { kind: "str"; v: string } | { kind: "hash"; v: Map<string, string> } | { kind: "zset"; v: Map<string, number> };
const g = globalThis as typeof globalThis & { redisMemory?: Map<string, { value: Value; exp: number }> };
g.redisMemory ??= new Map();
const mem = g.redisMemory;

function get(key: string): Value | undefined {
  const e = mem.get(key);
  if (!e) return undefined;
  if (e.exp && e.exp < Date.now()) {
    mem.delete(key);
    return undefined;
  }
  return e.value;
}
function put(key: string, value: Value, exp = 0) {
  mem.set(key, { value, exp });
}
function zsorted(z: Map<string, number>) {
  return [...z.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? 1 : -1));
}

function memory(cmd: Cmd): unknown {
  const [name, ...a] = cmd.map(String);
  const key = a[0];
  switch (name.toUpperCase()) {
    case "GET": {
      const v = get(key);
      return v?.kind === "str" ? v.v : null;
    }
    case "SET": {
      const nx = a.includes("NX");
      const ex = a.indexOf("EX");
      if (nx && get(key)) return null;
      put(key, { kind: "str", v: a[1] }, ex > 0 ? Date.now() + Number(a[ex + 1]) * 1000 : 0);
      return "OK";
    }
    case "INCR": {
      const v = get(key);
      const n = (v?.kind === "str" ? Number(v.v) : 0) + 1;
      put(key, { kind: "str", v: String(n) }, mem.get(key)?.exp ?? 0);
      return n;
    }
    case "TTL": {
      const e = mem.get(key);
      if (!e || (e.exp && e.exp < Date.now())) return -2;
      return e.exp ? Math.ceil((e.exp - Date.now()) / 1000) : -1;
    }
    case "EXPIRE": {
      const e = mem.get(key);
      if (!e) return 0;
      e.exp = Date.now() + Number(a[1]) * 1000;
      return 1;
    }
    case "HSET": {
      const v = get(key);
      const h = v?.kind === "hash" ? v.v : new Map<string, string>();
      for (let i = 1; i < a.length; i += 2) h.set(a[i], a[i + 1]);
      put(key, { kind: "hash", v: h }, mem.get(key)?.exp ?? 0);
      return 1;
    }
    case "HGETALL": {
      const v = get(key);
      return v?.kind === "hash" ? [...v.v.entries()].flat() : [];
    }
    case "HMGET": {
      const v = get(key);
      return a.slice(1).map((f) => (v?.kind === "hash" ? v.v.get(f) ?? null : null));
    }
    case "ZADD": {
      const v = get(key);
      const z = v?.kind === "zset" ? v.v : new Map<string, number>();
      z.set(a[2], Number(a[1]));
      put(key, { kind: "zset", v: z }, mem.get(key)?.exp ?? 0);
      return 1;
    }
    case "ZCARD": {
      const v = get(key);
      return v?.kind === "zset" ? v.v.size : 0;
    }
    case "ZREVRANK": {
      const v = get(key);
      if (v?.kind !== "zset" || !v.v.has(a[1])) return null;
      return zsorted(v.v).findIndex(([m]) => m === a[1]);
    }
    case "ZSCORE": {
      const v = get(key);
      return v?.kind === "zset" && v.v.has(a[1]) ? String(v.v.get(a[1])) : null;
    }
    case "ZREVRANGE": {
      const v = get(key);
      if (v?.kind !== "zset") return [];
      const list = zsorted(v.v).slice(Number(a[1]), Number(a[2]) + 1);
      return a.includes("WITHSCORES") ? list.flatMap(([m, s]) => [m, String(s)]) : list.map(([m]) => m);
    }
    default:
      throw new Error(`memory store: ${name} is not supported`);
  }
}
