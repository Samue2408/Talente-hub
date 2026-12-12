"use server";

import { loginWithCredentials, getClientIp } from "@/lib/auth/login";
import { setSessionCookie } from "@/lib/auth/session";
import { type LoginFormState, validateLoginForm } from "@/validation/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

const GENERIC_LOGIN_ERROR = "No se pudo iniciar sesión";

export async function loginUserAction(
  prevState: LoginFormState,
  formData: FormData,
): Promise<LoginFormState> {
  const fields = {
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  };

  const validation = validateLoginForm(fields);

  if (!validation.success) {
    return {
      ...prevState,
      fields: {
        email: fields.email,
        password: "",
      },
      message: undefined,
      success: false,
      errors: validation.error.flatten().fieldErrors,
    };
  }

  let redirectPath = "/dashboard";
  try {
    const headerList = await headers();
    const result = await loginWithCredentials(
      validation.data.email,
      validation.data.password,
      getClientIp(headerList),
    );

    if (!result.ok) {
      return {
        ...prevState,
        fields: {
          email: fields.email,
          password: "",
        },
        success: false,
        message: result.message,
        errors: {},
      };
    }

    await setSessionCookie(result.token, result.expiresAt);
    if (result.passwordResetRequired) {
      redirectPath = "/cambiar-contrasena";
    }
  } catch {
    return {
      ...prevState,
      fields: {
        email: fields.email,
        password: "",
      },
      success: false,
      message: GENERIC_LOGIN_ERROR,
      errors: {},
    };
  }

  redirect(redirectPath);
}
