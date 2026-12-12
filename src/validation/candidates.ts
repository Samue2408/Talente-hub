import { z } from "zod";
import {
  candidateGenderSchema,
  manualProfessionSchema,
} from "@/validation/candidate-profile";

const optionalText = z
  .union([z.string().trim(), z.null()])
  .optional()
  .transform((value) => value ?? null);

const uniqueIds = z
  .array(z.number().int().positive())
  .default([])
  .refine((ids) => new Set(ids).size === ids.length);

const cuocSelections = z
  .array(
    z.object({
      codigo: z.string().trim().min(1).max(10),
      denominacion: z.string().trim().max(160).nullable().optional(),
    }),
  )
  .default([])
  .refine((items) => new Set(items.map((i) => i.codigo)).size === items.length);

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email();

export const createCandidateSchema = z.object({
  nombres: z.string().trim().min(1),
  apellidos: z.string().trim().min(1),
  fecha_nacimiento: z.iso.date(),
  genero: candidateGenderSchema,
  profesion_manual: manualProfessionSchema,
  telefono: z.string().trim().min(1),
  email: emailSchema,
  nivel_academico_fk: z.number().int().positive(),
  disponibilidad_fk: z.number().int().positive(),
  referido_por: optionalText,
  observacion_cand: optionalText,
  notas: optionalText,
  cargos: uniqueIds,
  tags: uniqueIds,
  profesiones_cuoc: cuocSelections,
  propietario_psicologa_fk: z.number().int().positive().nullable().optional(),
});

export const updateCandidateSchema = createCandidateSchema.omit({
  propietario_psicologa_fk: true,
});

export const updateCandidateOwnerSchema = z.object({
  propietario_psicologa_fk: z.number().int().positive().nullable(),
});

export type CreateCandidateRequest = z.infer<typeof createCandidateSchema>;
export type UpdateCandidateRequest = z.infer<typeof updateCandidateSchema>;
export type UpdateCandidateOwnerRequest = z.infer<typeof updateCandidateOwnerSchema>;
