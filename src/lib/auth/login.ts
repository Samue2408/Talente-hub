import { getUserByEmail } from "@/lib/users/users.service";
import { verifyPassword } from "./password";
import {
  clearLoginFailures,
  isLoginRateLimited,
  recordLoginFailure,
} from "./login-rate-limit";
import { generateSession } from "./session";

const GENERIC_LOGIN_ERROR = "No se pudo iniciar sesión";
const RATE_LIMIT_ERROR = "Demasiados intentos. Inténtalo más tarde";

const DUMMY_PASSWORD_HASH =
  "pbkdf2$sha256$100000$YWFhYWFhYWFhYWFhYWFhYQ==$YWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWE=";

export type LoginSuccess = {
  ok: true;
  token: string;
  expiresAt: string;
  passwordResetRequired: boolean;
};

export type LoginFailure = {
  ok: false;
  status: 401 | 429;
  message: string;
};

export async function loginWithCredentials(
  email: string,
  password: string,
  ip: string,
): Promise<LoginSuccess | LoginFailure> {
  const normalizedEmail = email.trim().toLowerCase();

  if (await isLoginRateLimited(normalizedEmail, ip)) {
    return {
      ok: false,
      status: 429,
      message: RATE_LIMIT_ERROR,
    };
  }

  const user = await getUserByEmail(normalizedEmail);
  const passwordHash = user?.password_hash ?? DUMMY_PASSWORD_HASH;
  const passwordIsValid = await verifyPassword(password, passwordHash);

  if (!user || user.activo !== 1 || !passwordIsValid) {
    await recordLoginFailure(normalizedEmail, ip);
    return {
      ok: false,
      status: 401,
      message: GENERIC_LOGIN_ERROR,
    };
  }

  await clearLoginFailures(normalizedEmail, ip);

  const session = await generateSession(user.id);

  return {
    ok: true,
    token: session.token,
    expiresAt: session.expiresAt,
    passwordResetRequired: user.password_reset_required === 1,
  };
}

export function getClientIp(headerList: Headers): string {
  const cfIp = headerList.get("cf-connecting-ip")?.trim();
  if (cfIp) {
    return cfIp;
  }

  const realIp = headerList.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  return "unknown";
}
