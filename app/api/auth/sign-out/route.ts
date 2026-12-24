import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { getSupabaseEnv } from '@/lib/supabase/env';
import { describeError } from '@/lib/auth/describe-error';

async function performSignOut(request: NextRequest) {
  const cookieStore = await cookies();
  const { supabaseUrl, supabasePublishableKey } = getSupabaseEnv();

  // 1. Cerrar sesión en Supabase a nivel de servidor
  try {
    const supabase = createServerClient(supabaseUrl, supabasePublishableKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        },
      },
    });
    await supabase.auth.signOut();
  } catch (err) {
    console.warn('[sign-out] Error en supabase.auth.signOut:', describeError(err));
  }

  // 2. Destruir explícitamente las cookies de autenticación, incluidas las que dejó
  // el antiguo acceso con Logto en navegadores que lo usaron
  const allCookies = cookieStore.getAll();
  const cookiesToClear: string[] = [];

  for (const c of allCookies) {
    if (
      c.name.startsWith('sb-') ||
      c.name.startsWith('logto') ||
      c.name === 'futpro_role_preference'
    ) {
      cookiesToClear.push(c.name);
      try {
        cookieStore.set(c.name, '', {
          path: '/',
          maxAge: 0,
          expires: new Date(0),
        });
        cookieStore.delete(c.name);
      } catch {}
    }
  }

  const response = NextResponse.redirect(`${request.nextUrl.origin}/login?signed_out=1`);

  // 3. Adjuntar cabeceras Set-Cookie para expirar cookies en el navegador inmediatamente
  for (const name of cookiesToClear) {
    response.cookies.set(name, '', {
      path: '/',
      maxAge: 0,
      expires: new Date(0),
    });
  }

  return response;
}

export async function GET(request: NextRequest) {
  return performSignOut(request);
}

export async function POST(request: NextRequest) {
  return performSignOut(request);
}
