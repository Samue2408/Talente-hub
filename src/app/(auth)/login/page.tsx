'use client'

import { useState, type SubmitEvent } from 'react'
import Image from 'next/image'
import InputsHub from '@/components/inputs-hub'
import ButtonsHub from '@/components/buttons-hub'
import { validateLoginForm, type LoginFormState } from '@/app/actions'

const initialState: LoginFormState = {
  success: false,
  message: '',
}

export default function Login() {
  const [state, setState] = useState<LoginFormState>(initialState)
  const [isLoading, setIsLoading] = useState(false)

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') ?? '')
    const password = String(formData.get('password') ?? '')

    const validation = validateLoginForm({ email, password })

    if (!validation.success) {
      setState({
        success: false,
        errors: validation.error.flatten().fieldErrors,
      })
      return
    }

    setIsLoading(true)
    setState({ success: false, message: '' })

    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      })

      const contentType = response.headers.get('content-type')

      if (!contentType?.includes('application/json')) {
        throw new Error(
          `El servidor respondió con ${response.status}`
        )
      }

      const data = await response.json()

      setState({
        success: true,
        message: 'Inicio de sesión correcto',
      })

      console.log('Login correcto:', data)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Ocurrió un error inesperado'
      setState({
        success: false,
        message,
      })
      console.error('Error en login:', err)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="grid grid-cols-2 h-screen w-full items-center">
      <div className="m-auto bg-white p-20 w-5/6 rounded-2xl max-w-2xl">
        <h1 className="text-5xl text-(--color-primary) font-bold mb-12">
          INICIO DE <span className="text-(--color-tertiary)">SESION</span>
        </h1>

        <form onSubmit={onSubmit} className="flex flex-col gap-7 m-auto">
          <InputsHub
            icon="user"
            id="email"
            name="email"
            placeholder="Escriba su usuario"
            label="Email"
            error={state.errors?.email?.[0]}
          />
          <InputsHub
            icon="lock"
            type="password"
            id="password"
            name="password"
            placeholder="******"
            label="Contraseña"
            error={state.errors?.password?.[0]}
          />


          <ButtonsHub type="submit" disabled={isLoading} className={isLoading ? 'opacity-70 cursor-not-allowed' : ''}>
            <span className="m-auto">{isLoading ? 'Ingresando...' : 'Ingresar'}</span>
          </ButtonsHub>
          {state.message && (
            <p className={state.success ? 'text-green-600 text-sm' : 'text-red-600 text-sm'}>
              {state.message}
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
