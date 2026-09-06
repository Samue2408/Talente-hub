"use server";
import { generateSession } from "@/lib/auth/session";
import { User } from "@/lib/users/users.service";
import { LoginFormState } from "@/validation/auth";
import { validateLoginForm } from "@/validation/auth";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

interface LoginResponse {
  success: boolean;
  message?: string;
  user: User;
}

interface LogoutResponse {
  success: boolean;
  message?: string;
}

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
    const flattenedErrors = z.flattenError(validation.error);

    return {
      ...prevState,
      fields,
      message: undefined,
      success: false,
      errors: flattenedErrors.fieldErrors,
    };
  }

  try {
    const requestHeaders = await headers();
    const host =
      requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
    const protocol = requestHeaders.get("x-forwarded-proto") ?? "http";

    if (!host) {
      throw new Error("No se pudo determinar el origen de la solicitud");
    }

    const response = await fetch(
      new URL("/api/auth/login", `${protocol}://${host}`),
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(fields),
      },
    );

    const contentType = response.headers.get("content-type");

    if (!contentType?.includes("application/json")) {
      throw new Error(`El servidor respondió con ${response.status}`);
    }

    const data = (await response.json()) as LoginResponse;

    if (!response.ok) {
      console.log(data);
      throw new Error(data.message ?? "No se pudo iniciar sesión");
    }
    const { token, expiresAt } = await generateSession(data.user.id);

    const cookie = await cookies();
    const sessionMaxAge = Math.max(
      0,
      Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000),
    );

    cookie.set("session", token, {
      maxAge: sessionMaxAge,
      path: "/",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict" as const,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Ocurrió un error inesperado";

    return {
      ...prevState,
      fields,
      success: false,
      message,
      errors: {},
      systemError: err,
    };
  }

  redirect("/dashboard");
}

// export async function logoutUserAction(): Promise<LogoutResponse>  {
//   try {
//     const response = await fetch(
//       new URL("/api/auth/logout", `${protocol}://${host}`),
//       {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json",
//         },
//       },
//     );

//     const data = (await response.json()) as LogoutResponse;

//     if (!response.ok) {
//       throw new Error( data.message ?? "No se pudo cerrar sesión");
//     }

//   } catch (error) {
//     console.log("Error cerrando sesión:", error);

//   }

//   redirect("/(auth)/login");
// }
