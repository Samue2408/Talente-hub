import { z } from "zod";
import { CANDIDATE_GENDERS } from "@/lib/candidate-profile";
import {
  DOCUMENT_TYPE_CODES,
  isValidCityForDepartment,
  isValidDepartmentCode,
  normalizeDocumentNumber,
  validateDocumentNumber,
} from "@/lib/candidate-catalogs";

export const candidateGenderSchema = z
  .enum(CANDIDATE_GENDERS)
  .nullable()
  .optional()
  .transform((value) => value ?? null);

export const manualProfessionSchema = z
  .union([z.string().trim().max(160), z.null()])
  .optional()
  .transform((value) => value?.trim() || null);

export const documentTypeSchema = z
  .string()
  .transform((value) => value.trim().toUpperCase())
  .pipe(
    z.enum(DOCUMENT_TYPE_CODES, {
      error: "Selecciona un tipo de documento válido",
    }),
  );

export const documentNumberSchema = z
  .string()
  .transform((value) => normalizeDocumentNumber(value));

export const departmentCodeSchema = z.string().trim();
export const cityCodeSchema = z.string().trim();

export type CandidateIdentityInput = {
  tipo_documento: string;
  numero_documento: string;
  departamento_codigo: string;
  ciudad_codigo: string;
};

export type CandidateIdentityIssue = {
  path: keyof CandidateIdentityInput;
  message: string;
};

export function getCandidateIdentityIssues(
  input: CandidateIdentityInput,
): CandidateIdentityIssue[] {
  const issues: CandidateIdentityIssue[] = [];

  const numberError = validateDocumentNumber(input.tipo_documento, input.numero_documento);
  if (numberError) {
    issues.push({ path: "numero_documento", message: numberError });
  }

  if (!isValidDepartmentCode(input.departamento_codigo)) {
    issues.push({ path: "departamento_codigo", message: "Selecciona un departamento válido" });
  } else if (!isValidCityForDepartment(input.departamento_codigo, input.ciudad_codigo)) {
    issues.push({
      path: "ciudad_codigo",
      message: "Selecciona una ciudad válida para el departamento",
    });
  }

  return issues;
}

/**
 * Añade la validación cruzada de documento y ubicación a un schema de aspirante.
 */
export function refineCandidateIdentity<T extends z.ZodRawShape>(schema: z.ZodObject<T>) {
  return schema.superRefine((data, ctx) => {
    for (const issue of getCandidateIdentityIssues(data as unknown as CandidateIdentityInput)) {
      ctx.addIssue({
        code: "custom",
        path: [issue.path],
        message: issue.message,
      });
    }
  });
}
