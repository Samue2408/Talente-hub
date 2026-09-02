import { NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';

export async function GET() {
  try {
    console.log('AUTH HEALTH: entrando');

    const context = await getCloudflareContext();

    console.log('AUTH HEALTH: contexto obtenido');

    const env = context.env as CloudflareEnv;

    console.log('AUTH HEALTH: env obtenido');
    console.log('AUTH HEALTH: DB existe:', !!env.DB);

    return NextResponse.json({
      success: true,
      db: !!env.DB,
    });
  } catch (error) {
    console.error('AUTH HEALTH ERROR:', error);

    if (error instanceof Error) {
      console.error('AUTH HEALTH MESSAGE:', error.message);
      console.error('AUTH HEALTH STACK:', error.stack);
    }

    return NextResponse.json(
      {
        success: false,
        error: 'Error interno',
      },
      { status: 500 }
    );
  }
}
