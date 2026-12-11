// app/api/contact/rateLimit.ts
// Rate limit per IP address, kept in Upstash Redis so it holds across Vercel's serverless instances
// (an in-memory map is empty again in every new instance). Without the Redis variables, for example in
// local development, lib/redis falls back to memory. If Redis is unreachable the form stays open
// rather than locking everybody out; the other bot traps still apply.

import { createHash } from "node:crypto";
import { redis } from "@/lib/redis";

const WINDOW_S = 15 * 60;
const MAX_REQUESTS_ALL = 10; // attempts per IP per window
const MAX_REQUESTS_SUCCESS = 3; // sent messages per IP per window

/** IP addresses are personal data, so only a hash of them is stored, and only for 15 minutes. */
const key = (kind: "all" | "ok", ip: string) => `rl:contact:${kind}:${createHash("sha256").update(ip).digest("hex").slice(0, 32)}`;

export const normalizeIp = (value: string | null | undefined) => {
  if (typeof value !== "string") return "unknown-ip";
  return value.trim().slice(0, 64) || "unknown-ip";
};

export const checkRateLimit = async (ip: string): Promise<{ exceeded: false } | { exceeded: true; retryAfter: string }> => {
  if (ip === "unknown-ip") return { exceeded: false };
  try {
    const [all, ok, ttl] = await redis([
      ["INCR", key("all", ip)],
      ["GET", key("ok", ip)],
      ["TTL", key("all", ip)],
    ]);
    if (Number(all) === 1 || Number(ttl) < 0) await redis([["EXPIRE", key("all", ip), WINDOW_S]]);
    if (Number(all) > MAX_REQUESTS_ALL || Number(ok ?? 0) >= MAX_REQUESTS_SUCCESS) {
      return { exceeded: true, retryAfter: String(Number(ttl) > 0 ? ttl : WINDOW_S) };
    }
    return { exceeded: false };
  } catch (error) {
    console.error("Contact form: rate limit store unavailable", { error });
    return { exceeded: false };
  }
};

export const recordSuccess = async (ip: string) => {
  if (ip === "unknown-ip") return;
  try {
    const [n] = await redis([["INCR", key("ok", ip)]]);
    if (Number(n) === 1) await redis([["EXPIRE", key("ok", ip), WINDOW_S]]);
  } catch (error) {
    console.error("Contact form: rate limit store unavailable", { error });
  }
};
