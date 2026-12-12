import { z } from "zod";
import { CANDIDATE_GENDERS } from "@/lib/candidate-profile";

export const candidateGenderSchema = z
  .enum(CANDIDATE_GENDERS)
  .nullable()
  .optional()
  .transform((value) => value ?? null);

export const manualProfessionSchema = z
  .union([z.string().trim().max(160), z.null()])
  .optional()
  .transform((value) => value?.trim() || null);
