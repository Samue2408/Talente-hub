import { z } from "zod";

const uniqueIds = z
  .array(z.number().int().positive())
  .default([])
  .refine((ids) => new Set(ids).size === ids.length);

export const createInvitationSchema = z.object({
  expiresInDays: z.union([z.literal(7), z.literal(14), z.literal(30)]).default(7),
});

export const invitationUpdateSchema = z.object({
  telefono: z.string().trim().min(1).max(40),
  email: z.string().trim().toLowerCase().email().max(160),
  nivel_academico_fk: z.number().int().positive(),
  disponibilidad_fk: z.number().int().positive(),
  cargos: uniqueIds,
  tags: uniqueIds,
});

export type CreateInvitationRequest = z.infer<typeof createInvitationSchema>;
export type InvitationUpdateRequest = z.infer<typeof invitationUpdateSchema>;
