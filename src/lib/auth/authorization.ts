import { NextResponse } from "next/server";
import { redirect } from "next/navigation";
import type { UserRole } from "@/lib/users/users.service";
import { getCurrentSession, type AuthContext } from "./session";

export type { AuthContext, AuthenticatedUser } from "./session";

export class AuthorizationError extends Error {
  readonly status: 401 | 403 | 404;

  constructor(status: 401 | 403 | 404, message: string) {
    super(message);
    this.name = "AuthorizationError";
    this.status = status;
  }
}

export type CandidateOwnerRecord = {
  id: number;
  /** Usuario que registró originalmente el candidato; no determina su acceso. */
  creado_por_usuario_fk: number | null;
  /** Psicóloga que actualmente tiene asignado el candidato. */
  propietario_psicologa_fk: number | null;
};

export type CandidateAccessContext = Pick<AuthContext["user"], "id" | "role">;

export type AuthSuccess = {
  ok: true;
  auth: AuthContext;
};

export type AuthFailure = {
  ok: false;
  response: NextResponse;
};

type AuthOptions = {
  allowPasswordReset?: boolean;
};

function jsonError(status: 401 | 403 | 404, error: string): NextResponse {
  return NextResponse.json({ success: false, error }, { status });
}

export async function getAuthContext(): Promise<AuthContext | null> {
  return getCurrentSession();
}

export async function requireAuth(
  options: AuthOptions = {},
): Promise<AuthSuccess | AuthFailure> {
  const auth = await getAuthContext();

  if (!auth) {
    return {
      ok: false,
      response: jsonError(401, "No autenticado"),
    };
  }

  if (auth.user.passwordResetRequired && !options.allowPasswordReset) {
    return {
      ok: false,
      response: jsonError(403, "Debes cambiar tu contraseña antes de continuar"),
    };
  }

  return { ok: true, auth };
}

export async function requireRole(
  roles: UserRole | readonly UserRole[],
): Promise<AuthSuccess | AuthFailure> {
  const result = await requireAuth();

  if (!result.ok) {
    return result;
  }

  const allowed: readonly UserRole[] = Array.isArray(roles) ? roles : [roles];

  if (!allowed.includes(result.auth.user.role)) {
    return {
      ok: false,
      response: jsonError(403, "No autorizado"),
    };
  }

  return result;
}

export async function requirePageAuth(): Promise<AuthContext> {
  const auth = await getAuthContext();

  if (!auth) {
    redirect("/login");
  }

  if (auth.user.passwordResetRequired) {
    redirect("/cambiar-contrasena");
  }

  return auth;
}

export async function requirePasswordResetPageAuth(): Promise<AuthContext> {
  const auth = await getAuthContext();

  if (!auth) {
    redirect("/login");
  }

  return auth;
}

export function isPsychologistOwnerRole(role: UserRole): boolean {
  return role === "PSICOLOGA";
}

type CandidateAccessPolicy =
  | { scope: "all" }
  | { scope: "owner"; userId: number }
  | { scope: "none" };

function candidateAccessPolicy(user: CandidateAccessContext): CandidateAccessPolicy {
  if (user.role === "SUPERADMIN") {
    return { scope: "all" };
  }

  if (isPsychologistOwnerRole(user.role)) {
    return { scope: "owner", userId: user.id };
  }

  return { scope: "none" };
}

export function canAccessCandidate(
  auth: AuthContext,
  candidate: CandidateOwnerRecord,
): boolean {
  const policy = candidateAccessPolicy(auth.user);
  switch (policy.scope) {
    case "all":
      return true;
    case "owner":
      return candidate.propietario_psicologa_fk === policy.userId;
    case "none":
      return false;
  }
}

export function assertCandidateAccess(
  auth: AuthContext,
  candidate: CandidateOwnerRecord | null,
): asserts candidate is CandidateOwnerRecord {
  if (!candidate || !canAccessCandidate(auth, candidate)) {
    throw new AuthorizationError(404, "Recurso no encontrado");
  }
}

export function candidateListScope(auth: AuthContext): {
  whereSql: string;
  params: number[];
} {
  const policy = candidateAccessPolicy(auth.user);
  switch (policy.scope) {
    case "all":
      return { whereSql: "1 = 1", params: [] };
    case "owner":
      return {
        whereSql: "c.propietario_psicologa_fk = ?",
        params: [policy.userId],
      };
    case "none":
      return { whereSql: "1 = 0", params: [] };
  }
}

export function authorizationErrorResponse(error: AuthorizationError): NextResponse {
  return jsonError(error.status, error.message);
}
