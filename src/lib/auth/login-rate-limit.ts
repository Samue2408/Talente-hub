import { getCloudflareContext } from "@opennextjs/cloudflare";
import { hashToken } from "./session";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const RETENTION_MS = 24 * 60 * 60 * 1000;

type RateLimitConfig = {
  maxAttempts: number;
  windowMs: number;
};

const DEFAULT_LIMIT: RateLimitConfig = {
  maxAttempts: MAX_ATTEMPTS,
  windowMs: WINDOW_MS,
};

async function rateLimitKey(scope: string, ...parts: string[]): Promise<string> {
  return hashToken([scope, ...parts].join("|"));
}

async function getDb() {
  const { env: cloudflareEnv } = await getCloudflareContext();
  return (cloudflareEnv as CloudflareEnv).DB;
}

async function isRateLimited(
  scope: string,
  parts: string[],
  config: RateLimitConfig = DEFAULT_LIMIT,
): Promise<boolean> {
  const db = await getDb();
  const keyHash = await rateLimitKey(scope, ...parts);
  const windowStart = Date.now() - config.windowMs;

  const result = await db
    .prepare(
      `
        SELECT COUNT(*) AS total
        FROM login_rate_limits
        WHERE key_hash = ?
          AND attempted_at >= ?
      `,
    )
    .bind(keyHash, windowStart)
    .first<{ total: number }>();

  return (result?.total ?? 0) >= config.maxAttempts;
}

async function recordFailure(
  scope: string,
  parts: string[],
): Promise<void> {
  const db = await getDb();
  const keyHash = await rateLimitKey(scope, ...parts);
  const now = Date.now();

  await db
    .prepare(
      `
        INSERT INTO login_rate_limits (key_hash, attempted_at)
        VALUES (?, ?)
      `,
    )
    .bind(keyHash, now)
    .run();

  await db
    .prepare(
      `
        DELETE FROM login_rate_limits
        WHERE attempted_at < ?
      `,
    )
    .bind(now - RETENTION_MS)
    .run();
}

async function clearFailures(scope: string, parts: string[]): Promise<void> {
  const db = await getDb();
  const keyHash = await rateLimitKey(scope, ...parts);

  await db
    .prepare(
      `
        DELETE FROM login_rate_limits
        WHERE key_hash = ?
      `,
    )
    .bind(keyHash)
    .run();
}

export async function isLoginRateLimited(
  email: string,
  ip: string,
): Promise<boolean> {
  return isRateLimited("login", [email, ip]);
}

export async function recordLoginFailure(
  email: string,
  ip: string,
): Promise<void> {
  await recordFailure("login", [email, ip]);
}

export async function clearLoginFailures(
  email: string,
  ip: string,
): Promise<void> {
  await clearFailures("login", [email, ip]);
}

const PUBLIC_ACTION_LIMIT: RateLimitConfig = {
  maxAttempts: 20,
  windowMs: WINDOW_MS,
};

export async function isPublicActionRateLimited(
  action: string,
  ip: string,
): Promise<boolean> {
  return isRateLimited(`public:${action}`, [ip], PUBLIC_ACTION_LIMIT);
}

export async function recordPublicActionAttempt(
  action: string,
  ip: string,
): Promise<void> {
  await recordFailure(`public:${action}`, [ip]);
}
