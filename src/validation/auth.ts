import { z } from 'zod'

export const loginSchema = z.object({
  email: z.email({ message: 'Email inválido' }),
  password: z
    .string()
    .min(8, { message: 'La contraseña debe tener al menos 8 caracteres' }),
})

export const registerSchema = z.object({
  email: z.email({ message: 'Email inválido' }),
  password: z
    .string()
    .min(8, { message: 'La contraseña debe tener al menos 8 caracteres' }),
  confirmPassword: z.string().min(8, {
    message: 'La confirmación de la contraseña debe tener al menos 8 caracteres',
  }),
  name: z.string().min(1, { message: 'El nombre es obligatorio' }),
  lastName: z.string().min(1, { message: 'El apellido es obligatorio' })
})

export function validateLoginForm(data: { email: string; password: string }) {
  return loginSchema.safeParse(data)
}

export type LoginFormState = {
  fields: {
    email: string
    password: string
  }
  errors?: {
    email?: string[]
    password?: string[]
  } | null
  message?: string
  success?: boolean
  systemError?: unknown
}