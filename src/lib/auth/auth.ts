export {
  assertCandidateAccess,
  AuthorizationError,
  authorizationErrorResponse,
  canAccessCandidate,
  candidateListScope,
  getAuthContext,
  isPsychologistOwnerRole,
  requireAuth,
  requirePageAuth,
  requirePasswordResetPageAuth,
  requireRole,
} from "./authorization";

export type {
  AuthContext,
  AuthenticatedUser,
  CandidateAccessContext,
  CandidateOwnerRecord,
} from "./authorization";
