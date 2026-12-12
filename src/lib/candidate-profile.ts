export const CANDIDATE_GENDERS = [
  "Mujer",
  "Hombre",
  "No binario",
  "Otro",
  "Prefiero no responder",
] as const;

export type CandidateGender = (typeof CANDIDATE_GENDERS)[number];

export const CANDIDATE_GENDER_OPTIONS = CANDIDATE_GENDERS.map((gender) => ({
  value: gender,
  label: gender,
}));
