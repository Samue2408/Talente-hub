import colombiaCatalog from "@/data/colombia.json";
import documentTypesCatalog from "@/data/document-types.json";

export const DOCUMENT_TYPE_CODES = ["CC", "TI", "CE", "PPT"] as const;

export type DocumentTypeCode = (typeof DOCUMENT_TYPE_CODES)[number];

type DocumentTypeDefinition = {
  code: DocumentTypeCode;
  label: string;
  format: "digits" | "alphanumeric";
  minLength: number;
  maxLength: number;
};

export type City = {
  code: string;
  name: string;
};

export type Department = {
  code: string;
  name: string;
  cities: City[];
};

const documentTypes = (documentTypesCatalog as { documentTypes: DocumentTypeDefinition[] })
  .documentTypes;
const documentTypeByCode = new Map(documentTypes.map((type) => [type.code, type]));

export const DOCUMENT_TYPE_OPTIONS = documentTypes.map((type) => ({
  value: type.code,
  label: type.label,
}));

const departments = (colombiaCatalog as { departments: Department[] }).departments;
const departmentByCode = new Map(departments.map((department) => [department.code, department]));
const cityByCode = new Map(
  departments.flatMap((department) =>
    department.cities.map((city) => [city.code, { city, departmentCode: department.code }] as const),
  ),
);

export const COLOMBIA_DEPARTMENTS: Department[] = departments;

export const DEPARTMENT_OPTIONS = departments.map((department) => ({
  value: department.code,
  label: department.name,
}));

export function getDocumentType(code: string): DocumentTypeDefinition | undefined {
  return documentTypeByCode.get(code as DocumentTypeCode);
}

export function isValidDocumentType(code: string): code is DocumentTypeCode {
  return documentTypeByCode.has(code as DocumentTypeCode);
}

export function getDocumentTypeLabel(code: string | null | undefined): string | null {
  if (!code) return null;
  return getDocumentType(code)?.label ?? null;
}

export function normalizeDocumentNumber(value: string): string {
  return value.trim().toUpperCase();
}

/**
 * Valida el número de documento según el formato del tipo.
 * Devuelve el mensaje de error o null si es válido.
 */
export function validateDocumentNumber(typeCode: string, value: string): string | null {
  const type = getDocumentType(typeCode);
  if (!type) return "Selecciona un tipo de documento válido";

  const number = normalizeDocumentNumber(value);
  if (!number) return "Ingresa el número de documento";

  if (number.length < type.minLength || number.length > type.maxLength) {
    return `El número de documento debe tener entre ${type.minLength} y ${type.maxLength} caracteres`;
  }

  if (type.format === "digits") {
    if (!/^\d+$/.test(number)) {
      return `El número de ${type.label.toLowerCase()} debe contener solo dígitos`;
    }
    return null;
  }

  if (!/^[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])$/.test(number)) {
    return `El número de ${type.label.toLowerCase()} solo admite letras, números y guiones intermedios`;
  }

  return null;
}

export function isValidDepartmentCode(code: string): boolean {
  return departmentByCode.has(code);
}

export function isValidCityForDepartment(departmentCode: string, cityCode: string): boolean {
  const entry = cityByCode.get(cityCode);
  return entry !== undefined && entry.departmentCode === departmentCode;
}

export function getCitiesByDepartment(departmentCode: string): City[] {
  return departmentByCode.get(departmentCode)?.cities ?? [];
}

export function getDepartmentName(code: string | null | undefined): string | null {
  if (!code) return null;
  return departmentByCode.get(code)?.name ?? null;
}

export function getCityName(
  departmentCode: string | null | undefined,
  cityCode: string | null | undefined,
): string | null {
  if (!departmentCode || !cityCode) return null;
  if (!isValidCityForDepartment(departmentCode, cityCode)) return null;
  return cityByCode.get(cityCode)?.city.name ?? null;
}
