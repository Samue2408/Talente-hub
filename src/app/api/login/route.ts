import { NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { verifyPassword } from '@/lib/auth/password';
import { getUserByEmail } from '@/lib/users/users.service';

interface LoginBody {
  email?: string;
  password?: string;
}

export async function POST(request: Request) {
  try {
    const { env: cloudflareEnv } = await getCloudflareContext();
    const env = cloudflareEnv as CloudflareEnv;

    const body = (await request.json()) as LoginBody;
    const email = body.email?.trim().toLowerCase();
    const password = body.password;

    if (!email || !password) {
      return NextResponse.json(
        {
          success: false,
          error: 'Email y contraseña son obligatorios',
        },
        { status: 400 },
      );
    }

    const user = await getUserByEmail(env.DB, email);

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: 'Credenciales inválidas',
        },
        { status: 401 },
      );
    }

    if (user.activo !== 1) {
      return NextResponse.json(
        {
          success: false,
          error: 'Usuario inactivo',
        },
        { status: 403 },
      );
    }

    const passwordIsValid = await verifyPassword(password, user.password_hash);

    if (!passwordIsValid) {
      return NextResponse.json(
        {
          success: false,
          error: 'Credenciales inválidas',
        },
        { status: 401 },
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Inicio de sesión correcto',
        user: {
          id: user.id,
          nombres: user.nombres,
          apellidos: user.apellidos,
          email: user.email,
          rol_fk: user.rol_fk,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error('Error al iniciar sesión:', error);

    if (error instanceof Error) {
      console.error('Mensaje:', error.message);
      console.error('Stack:', error.stack);
    }
    return NextResponse.json(
      {
        success: false,
        error: 'Error interno del servidor',
      },
      { status: 500 },
    );
  }
}
