"use client";

import { useActionState } from "react";
import Image from "next/image";
import InputsHub from "@/components/inputs-hub";
import ButtonsHub from "@/components/buttons-hub";
import FeedbackBanner from "@/components/feedback-banner";
import { type LoginFormState } from "@/validation/auth";
import { actions } from "@/actions";

const INITIAL_STATE: LoginFormState = {
  fields: { email: "", password: "" },
  errors: null,
  message: undefined,
  success: false,
};

function OrbitMotif() {
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox="0 0 600 600"
        className="pointer-events-none absolute -right-44 top-1/2 h-[620px] w-[620px] -translate-y-1/2 text-white/[0.09]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <circle cx="300" cy="300" r="250" />
        <circle cx="300" cy="300" r="178" />
        <circle cx="300" cy="300" r="104" />
        <circle cx="300" cy="300" r="36" />
      </svg>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-[60%] top-[40%] size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--color-secondary) ring-4 ring-(--color-secondary)/20"
      />
    </>
  );
}

export default function Login() {
  const [formState, formAction, pending] = useActionState(actions.auth.loginUserAction, INITIAL_STATE);

  return (
    <main className="min-h-dvh bg-(--background) lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <section className="relative hidden overflow-hidden bg-(--brand) px-12 py-12 text-(--brand-ink) lg:flex lg:flex-col lg:justify-between">
        <OrbitMotif />
        <Image
          loading="eager"
          className="relative h-auto w-44"
          width={497}
          height={222}
          src="/logo_blanco.png"
          alt="Talent Hub"
        />
        <div className="relative max-w-md">
          <h1 className="text-[2.5rem] font-semibold leading-[1.12]">
            La base de aspirantes de tu equipo.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-(--brand-ink-soft)">
            Registra perfiles recomendados, organízalos con cargos y etiquetas, y encuéntralos
            cuando surja una vacante.
          </p>
        </div>
        <p className="relative text-xs text-(--brand-ink-soft)">
          Acceso privado. Solo para cuentas autorizadas.
        </p>
      </section>

      <section className="flex min-h-dvh flex-col justify-center px-5 py-10 sm:px-8 lg:min-h-0 lg:px-12">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-10 lg:hidden">
            <Image
              loading="eager"
              className="h-auto w-36 dark:hidden"
              width={497}
              height={222}
              src="/logo.png"
              alt="Talent Hub"
            />
            <Image
              loading="eager"
              className="hidden h-auto w-36 dark:block"
              width={180}
              height={80}
              src="/logo_blanco.png"
              alt="Talent Hub"
            />
          </div>

          <header className="mb-7 space-y-2">
            <h1 className="text-2xl font-semibold text-(--color-primary)">Inicia sesión</h1>
            <p className="text-sm text-(--muted)">Usa las credenciales de tu cuenta para continuar.</p>
          </header>

          <form action={formAction} className="space-y-5">
            <InputsHub
              icon="user"
              id="email"
              name="email"
              type="email"
              placeholder="Escribe tu correo"
              label="Correo electrónico"
              autoComplete="username"
              error={formState.errors?.email?.[0]}
              defaultValue={formState.fields?.email}
            />
            <InputsHub
              icon="lock"
              type="password"
              showPasswordToggle
              id="password"
              name="password"
              placeholder="Contraseña"
              label="Contraseña"
              autoComplete="current-password"
              error={formState.errors?.password?.[0]}
              defaultValue={formState.fields?.password}
            />

            <ButtonsHub type="submit" variant="primary" disabled={pending} className="w-full">
              {pending ? "Ingresando…" : "Ingresar"}
            </ButtonsHub>
            {formState.message && (
              <FeedbackBanner tone={formState.success ? "success" : "error"}>
                {formState.message}
              </FeedbackBanner>
            )}
          </form>
        </div>
      </section>
    </main>
  );
}
