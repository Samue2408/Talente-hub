import { z } from "zod";

export const catalogNameSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, "El nombre es obligatorio")
    .max(80, "El nombre no puede superar 80 caracteres"),
});

export type CatalogNameRequest = z.infer<typeof catalogNameSchema>;
