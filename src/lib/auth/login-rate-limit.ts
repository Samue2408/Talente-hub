import { getCloudflareContext } from "@opennextjs/cloudflare";
import { hashToken } from "./session";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const RETENTION_MS = 24 * 60 * 60 * 1000;

async function rateLimitKey(email: string, ip: string): Promise<string> {
  return hashToken(`${email}|${ip}`);
}

async function getDb() {
  const { env: cloudflareEnv } = await getCloudflareContext();
  return (cloudflareEnv as CloudflareEnv).DB;
}

export async function isLoginRateLimited(
  email: string,
  ip: string,
): Promise<boolean> {
  const db = await getDb();
  const keyHash = await rateLimitKey(email, ip);
  const windowStart = Date.now() - WINDOW_MS;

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

  return (result?.total ?? 0) >= MAX_ATTEMPTS;
}

export async function recordLoginFailure(
  email: string,
  ip: string,
): Promise<void> {
  const db = await getDb();
  const keyHash = await rateLimitKey(email, ip);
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

export async function clearLoginFailures(
  email: string,
  ip: string,
): Promise<void> {
  const db = await getDb();
  const keyHash = await rateLimitKey(email, ip);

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
