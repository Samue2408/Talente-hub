import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().trim().email({ message: 'Email inválido' }),
  password: z
    .string()
    .min(8, { message: 'La contraseña debe tener al menos 8 caracteres' }),
})

export type LoginFormState = {
  errors?: {
    email?: string[]
    password?: string[]
  }
  message?: string
  success?: boolean
}

export function validateLoginForm(data: { email: string; password: string }) {
  return loginSchema.safeParse(data)
}

export async function loginUser(formData: FormData): Promise<LoginFormState> {
  const validatedFields = validateLoginForm({
    email: String(formData.get('email') ?? ''),
    password: String(formData.get('password') ?? ''),
  })

  if (!validatedFields.success) {
    return {
      success: false,
      errors: validatedFields.error.flatten().fieldErrors,
    }
  }

  console.log('Validación del login OK:', validatedFields.data)

  return {
    success: true,
    message: 'Credenciales válidas.',
  }
}