"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PublicButton } from "@/components/public/public-button";
import { PublicShell } from "@/components/public/public-shell";
import { Input } from "@/components/ui/input";

export default function UpdatePasswordPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifyingSession, setIsVerifyingSession] = useState(true);
  const [hasValidSession, setHasValidSession] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function initRecovery() {
      // Si llega un code de intercambio PKCE en la query string
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const code = params.get("code");
        if (code) {
          try {
            await supabase.auth.exchangeCodeForSession(code);
          } catch {
            // Continuar verificación con getUser
          }
        }
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (isMounted) {
        setHasValidSession(!!user);
        setIsVerifyingSession(false);
      }
    }

    initRecovery();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event: string, session: unknown) => {
      if (event === "PASSWORD_RECOVERY" || session) {
        if (isMounted) {
          setHasValidSession(true);
          setIsVerifyingSession(false);
        }
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden. Verifica que sean iguales.");
      return;
    }

    setIsLoading(true);

    const { error: updateError } = await supabase.auth.updateUser({
      password,
    });

    if (updateError) {
      setError(updateError.message || "No se pudo actualizar la contraseña. Inténtalo de nuevo.");
      setIsLoading(false);
      return;
    }

    setSuccess("Tu contraseña ha sido actualizada con éxito. Redirigiendo al panel...");
    setIsLoading(false);

    setTimeout(() => {
      router.replace("/dashboard");
      router.refresh();
    }, 1500);
  };

  return (
    <PublicShell header="brand">
      <main className="mx-auto flex w-full max-w-md flex-col justify-center px-4 py-10 sm:px-6 sm:py-16">
        <div className="mb-6">
          <h1 className="font-display text-3xl font-semibold text-pub-ink">
            Nueva contraseña
          </h1>
          <p className="mt-2 text-base leading-7 text-pub-soft">
            Ingresa y confirma tu nueva contraseña para acceder a tu cuenta.
          </p>
        </div>

        <section className="[color-scheme:light] rounded-2xl border border-pub-line bg-pub-on-accent p-6 text-stone-900 sm:p-8">
          {isVerifyingSession ? (
            <div
              role="status"
              className="flex flex-col items-center justify-center py-8 text-center"
            >
              <Loader2
                className="mb-3 h-8 w-8 animate-spin text-pub-accent-strong"
                strokeWidth={1.5}
                aria-hidden
              />
              <p className="text-sm font-medium text-stone-700">Verificando enlace de recuperación...</p>
            </div>
          ) : !hasValidSession ? (
            <div className="space-y-4 py-2">
              <AlertCircle className="h-6 w-6 text-amber-700" strokeWidth={1.5} aria-hidden />
              <h2 className="font-display text-xl font-medium text-stone-900">
                Enlace no válido o expirado
              </h2>
              <p className="text-sm leading-6 text-stone-600">
                El enlace de recuperación ha caducado o no se detectó una sesión válida. Solicita uno nuevo para continuar.
              </p>
              <div className="pt-2">
                <PublicButton href="/login?mode=forgot_password" className="w-full">
                  Solicitar nuevo enlace
                </PublicButton>
              </div>
              <div className="flex justify-center">
                <Link
                  href="/login"
                  className="pub-focus inline-flex min-h-11 items-center gap-2 rounded text-sm font-medium text-stone-600 transition-colors duration-150 hover:text-stone-900 hover:underline"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                  Volver a inicio de sesión
                </Link>
              </div>
            </div>
          ) : (
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <label
                  htmlFor="new-password"
                  className="text-sm font-medium text-stone-700"
                >
                  Nueva contraseña
                </label>
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  disabled={isLoading}
                  placeholder="Mínimo 6 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="rounded-lg border-stone-400 placeholder:text-stone-500"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="confirm-password"
                  className="text-sm font-medium text-stone-700"
                >
                  Confirmar contraseña
                </label>
                <Input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  disabled={isLoading}
                  placeholder="Repite tu contraseña"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="rounded-lg border-stone-400 placeholder:text-stone-500"
                />
              </div>

              {error ? (
                <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
                  {error}
                </p>
              ) : null}

              {success ? (
                <p role="status" className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                  {success}
                </p>
              ) : null}

              <PublicButton type="submit" size="lg" className="w-full" disabled={isLoading}>
                {isLoading ? "Actualizando..." : "Guardar nueva contraseña"}
              </PublicButton>

              <div className="flex justify-center">
                <Link
                  href="/login"
                  className="pub-focus inline-flex min-h-11 items-center gap-2 rounded text-sm font-medium text-stone-600 transition-colors duration-150 hover:text-stone-900 hover:underline"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                  Volver a inicio de sesión
                </Link>
              </div>
            </form>
          )}
        </section>
      </main>
    </PublicShell>
  );
}
