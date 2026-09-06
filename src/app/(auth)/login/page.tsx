'use client'

import { useActionState, useState, type SubmitEvent } from 'react'
import Image from 'next/image'
import InputsHub from '@/components/inputs-hub'
import ButtonsHub from '@/components/buttons-hub'
import { validateLoginForm, type LoginFormState } from '@/validation/auth'
import { actions } from '@/actions'

const INITIAL_STATE: LoginFormState = {
  fields: {
    email: '',
    password: '',
  },
  errors: null,
  message: undefined,
  success: false
}  

export default function Login() {
  const [formState, formAction, pending] = useActionState(actions.auth.loginUserAction, INITIAL_STATE)
  console.log(formAction)
  
  return (
    <div className="grid grid-cols-2 h-screen w-full items-center">
      <div className="m-auto bg-white p-20 w-5/6 rounded-2xl max-w-2xl">
        <h1 className="text-5xl text-(--color-primary) font-bold mb-12">
          INICIO DE <span className="text-(--color-tertiary)">SESION</span>
        </h1>

        <form action={formAction} className="flex flex-col gap-7 m-auto">
          <InputsHub
            icon="user"
            id="email"
            name="email"
            placeholder="Escriba su usuario"
            label="Email"
            error={formState.errors?.email?.[0]}
            defaultValue={formState.fields?.email}
          />
          <InputsHub
            icon="lock"
            type="password"
            id="password"
            name="password"
            placeholder="******"
            label="Contraseña"
            error={formState.errors?.password?.[0]}
            defaultValue={formState.fields?.password}
          />


          <ButtonsHub type="submit" disabled={pending} className={pending ? 'opacity-70 cursor-not-allowed' : ''}>
            <span className="m-auto">{pending ? 'Ingresando...' : 'Ingresar'}</span>
          </ButtonsHub>
          {formState.message && (
            <p className={formState.success ? 'text-green-600 text-sm' : 'text-red-600 text-sm'}>
              {formState.message}
            </p>
          )}
        </form>
      </div>

      <div className="">
        <Image
          loading="eager"
          className="mx-auto mb-6"
          width={497}
          height={222}
          src="/logo.png"
          alt="talent hub"
        />
      </div>
    </div>
  )
}
