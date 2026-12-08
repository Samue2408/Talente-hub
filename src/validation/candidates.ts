import { z } from "zod";

const optionalText = z
  .union([z.string().trim(), z.null()])
  .optional()
  .transform((value) => value ?? null);

const uniqueIds = z
  .array(z.number().int().positive())
  .default([])
  .refine((ids) => new Set(ids).size === ids.length);

export const createCandidateSchema = z.object({
  nombres: z.string().trim().min(1),
  apellidos: z.string().trim().min(1),
  fecha_nacimiento: z.iso.date(),
  telefono: z.string().trim().min(1),
  email: z.string().trim().email(),
  nivel_academico_fk: z.number().int().positive(),
  disponibilidad_fk: z.number().int().positive(),
  referido_por: optionalText,
  observacion_cand: optionalText,
  notas: optionalText,
  cargos: uniqueIds,
  tags: uniqueIds,
  propietario_psicologa_fk: z.number().int().positive().nullable().optional(),
});

export type CreateCandidateRequest = z.infer<typeof createCandidateSchema>;
