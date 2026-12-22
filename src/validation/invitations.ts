import { z } from "zod";
import {
  OPEN_INVITATION_MAX_USOS_MAX,
  OPEN_INVITATION_MAX_USOS_MIN,
} from "@/lib/invitation-limits";
import {
  candidateGenderSchema,
  cityCodeSchema,
  departmentCodeSchema,
  documentNumberSchema,
  documentTypeSchema,
  manualProfessionSchema,
  refineCandidateIdentity,
} from "@/validation/candidate-profile";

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

const optionalText = z
  .union([z.string().trim(), z.null()])
  .optional()
  .transform((value) => value ?? null);

export const createInvitationSchema = z.object({
  expiresInDays: z.union([z.literal(7), z.literal(14), z.literal(30)]).default(7),
});

export const createRegistrationInvitationSchema = z.object({
  expiresInDays: z.union([z.literal(7), z.literal(14), z.literal(30)]).default(7),
  propietario_psicologa_fk: z.number().int().positive().nullable().optional(),
});

const openInvitationExpirationSchema = z
  .union([z.literal(7), z.literal(14), z.literal(30)])
  .nullable()
  .default(null);

const openInvitationMaxUsosSchema = z
  .number()
  .int()
  .min(OPEN_INVITATION_MAX_USOS_MIN, "El límite de registros debe ser al menos 1")
  .max(
    OPEN_INVITATION_MAX_USOS_MAX,
    `El límite de registros no puede superar ${OPEN_INVITATION_MAX_USOS_MAX}`,
  );

export const createOpenRegistrationInvitationSchema = z.object({
  maxUsos: openInvitationMaxUsosSchema,
  expiresInDays: openInvitationExpirationSchema,
  propietario_psicologa_fk: z.number().int().positive().nullable().optional(),
});

export const activateOpenRegistrationInvitationSchema = z.object({
  maxUsos: openInvitationMaxUsosSchema,
  expiresInDays: openInvitationExpirationSchema,
});

const invitationIdentityFields = {
  tipo_documento: documentTypeSchema,
  numero_documento: documentNumberSchema,
  departamento_codigo: departmentCodeSchema,
  ciudad_codigo: cityCodeSchema,
};

export const invitationUpdateSchema = refineCandidateIdentity(
  z.object({
    ...invitationIdentityFields,
    telefono: z.string().trim().min(1).max(40),
    email: z.string().trim().toLowerCase().email().max(160),
    genero: candidateGenderSchema,
    profesion_manual: manualProfessionSchema,
    nivel_academico_fk: z.number().int().positive(),
    disponibilidad_fk: z.number().int().positive(),
    cargos: uniqueIds,
    profesiones_cuoc: cuocSelections,
  }),
);

export const invitationRegisterSchema = refineCandidateIdentity(
  z.object({
    ...invitationIdentityFields,
    nombres: z.string().trim().min(1),
    apellidos: z.string().trim().min(1),
    fecha_nacimiento: z.iso.date(),
    genero: candidateGenderSchema,
    profesion_manual: manualProfessionSchema,
    telefono: z.string().trim().min(1).max(40),
    email: z.string().trim().toLowerCase().email().max(160),
    nivel_academico_fk: z.number().int().positive(),
    disponibilidad_fk: z.number().int().positive(),
    referido_por: optionalText,
    observacion_cand: optionalText,
    notas: optionalText,
    cargos: uniqueIds,
    profesiones_cuoc: cuocSelections,
  }),
);

export type CreateInvitationRequest = z.infer<typeof createInvitationSchema>;
export type CreateRegistrationInvitationRequest = z.infer<typeof createRegistrationInvitationSchema>;
export type CreateOpenRegistrationInvitationRequest = z.infer<typeof createOpenRegistrationInvitationSchema>;
export type ActivateOpenRegistrationInvitationRequest = z.infer<typeof activateOpenRegistrationInvitationSchema>;
export type InvitationUpdateRequest = z.infer<typeof invitationUpdateSchema>;
export type InvitationRegisterRequest = z.infer<typeof invitationRegisterSchema>;
