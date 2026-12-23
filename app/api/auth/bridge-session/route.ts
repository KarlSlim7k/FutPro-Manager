import { redirect } from 'next/navigation';
import type { NextRequest } from 'next/server';
import { bridgeSupabaseSession } from '@/lib/logto/bridge-session';
import { describeError } from '@/lib/auth/describe-error';
import { safeInternalPath } from '@/lib/auth/safe-redirect';

/**
 * Endpoint de auto-puente:
 * Cuando un usuario tiene sesión activa en Logto pero no en Supabase (ej. sesión
 * preexistente, cookies de Supabase expiradas o navegación directa a subpáginas),
 * middleware lo redirige aquí para establecer la sesión Supabase transparentemente
 * y enviarlo a su destino original (`next`).
 */
export async function GET(request: NextRequest) {
  const target = safeInternalPath(request.nextUrl.searchParams.get('next'));

  try {
    const result = await bridgeSupabaseSession();
    if (!result.success) {
      // `result.error` puede citar el correo; el puente ya registra el código.
      console.warn('[bridge-session route] Bridge failed');
      // `signed_out` evita que proxy.ts regrese a /dashboard y cree un bucle.
      redirect(`/login?signed_out=1&error=${result.code ?? 'oauth_failed'}`);
    }
  } catch (err) {
    // Si redirect lanzó NEXT_REDIRECT, relanzar
    if (err && typeof err === 'object' && 'digest' in err) {
      throw err;
    }
    console.error('[bridge-session route] Error:', describeError(err));
    redirect('/login?signed_out=1&error=oauth_failed');
  }

  const separator = target.includes('?') ? '&' : '?';
  redirect(`${target}${separator}bridged=1`);
}

export async function POST(request: NextRequest) {
  return GET(request);
}

