"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PublicButton } from "@/components/public/public-button";
import {
  calculatePasswordStrength,
  mapAuthError,
  validateRegistrationInput,
} from "@/lib/auth/auth-utils";

export type AuthMode = "login" | "register" | "forgot_password";

type RoleOption = {
  id: "league_admin" | "team_admin" | "referee" | "viewer";
  label: string;
  badge: string;
};

const ROLE_OPTIONS: RoleOption[] = [
  {
    id: "league_admin",
    label: "Organizador",
    badge: "Administro torneos",
  },
  {
    id: "team_admin",
    label: "Entrenador / Club",
    badge: "Dirijo un equipo",
  },
  {
    id: "referee",
    label: "Árbitro / Oficial",
    badge: "Cédula en cancha",
  },
  {
    id: "viewer",
    label: "Jugador / Fan",
    badge: "Seguimiento y stats",
  },
];

// Estilos del formulario sobre el panel de papel (misma base que el formulario de contacto).
const focusClass =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pub-accent-strong";
const fieldBase =
  "block h-11 w-full rounded-lg border bg-white px-3 text-base text-stone-900 transition-colors duration-150 placeholder:text-stone-500 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-pub-accent-strong disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-stone-500 sm:text-sm";
const neutralBorder =
  "border-stone-400 hover:border-stone-500 focus-visible:border-pub-accent-strong";
const inputClass = `${fieldBase} ${neutralBorder}`;
const labelClass = "text-sm font-medium text-stone-700";
const linkClass = `rounded text-pub-accent-strong underline underline-offset-2 transition-colors duration-150 hover:text-pub-accent-strong-hover hover:no-underline ${focusClass}`;
const eyeButtonClass = `absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-lg text-stone-600 transition-colors duration-150 hover:text-stone-900 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-pub-accent-strong`;
const tabClass = `flex min-h-11 items-center justify-center rounded-md border px-3 text-sm font-medium transition-colors duration-150 touch-manipulation ${focusClass}`;
const tabActiveClass = "border-pub-accent-strong bg-white text-stone-900";
const tabIdleClass = "border-transparent text-stone-600 hover:bg-white/60 hover:text-stone-900";

// Tono del medidor de contraseña por puntaje (contraste suficiente sobre papel).
const STRENGTH_TONES = [
  { text: "text-red-700", bar: "bg-stone-300" },
  { text: "text-red-700", bar: "bg-red-700" },
  { text: "text-amber-800", bar: "bg-amber-700" },
  { text: "text-pub-accent-strong", bar: "bg-pub-accent-strong" },
  { text: "text-pub-accent-strong", bar: "bg-pub-accent-strong" },
];

type LoginFormProps = {
  initialMode?: AuthMode;
  onModeChange?: (mode: AuthMode) => void;
  suspendedNotice?: boolean;
  signedOutNotice?: boolean;
  authError?: string;
};

export function LoginForm({
  initialMode = "login",
  onModeChange,
  suspendedNotice,
  signedOutNotice,
  authError,
}: LoginFormProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [selectedRole, setSelectedRole] = useState<RoleOption["id"]>("league_admin");

  const initialError = useMemo(() => {
    if (suspendedNotice) {
      return "Tu cuenta ha sido suspendida. Contacta al administrador de la plataforma.";
    }
    if (authError === "cancelled") {
      return "Se canceló el inicio de sesión con Google.";
    }
    if (authError === "oauth_failed") {
      return "No se pudo completar la autenticación con Google. Inténtalo nuevamente.";
    }
    if (authError === "link_invalid") {
      return "El enlace no es válido o ya caducó. Si tu cuenta sigue sin confirmar, inicia sesión para pedir otro correo.";
    }
    if (authError === "confirm_other_device") {
      return "No pudimos iniciar tu sesión desde el enlace. Si acabas de confirmar tu correo, entra con tu contraseña.";
    }
    if (authError === "email_unverified") {
      return "Verifica tu correo electrónico antes de iniciar sesión con esta cuenta.";
    }
    return null;
  }, [suspendedNotice, authError]);

  const [error, setError] = useState<string | null>(initialError);
  const [success, setSuccess] = useState<string | null>(
    signedOutNotice && !authError ? "Has cerrado sesión correctamente." : null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const isLogin = mode === "login";
  const isRegister = mode === "register";
  const isForgotPassword = mode === "forgot_password";

  const passwordStrength = useMemo(
    () => calculatePasswordStrength(password),
    [password]
  );

  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch =
    confirmPassword.length > 0 && password !== confirmPassword;

  function switchMode(next: AuthMode) {
    setMode(next);
    setError(null);
    setSuccess(null);
    setNeedsConfirmation(false);
    if (onModeChange) {
      onModeChange(next);
    }
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("mode", next === "login" ? "login" : next);
      window.history.replaceState(null, "", url.toString());
    }
  }

  const resendConfirmation = async () => {
    if (isLoading) return;
    setIsLoading(true);
    setError(null);
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      if (resendError) {
        setError(mapAuthError(resendError.message));
      } else {
        setNeedsConfirmation(false);
        setSuccess("Te enviamos un nuevo enlace de confirmación. Revisa también tu carpeta de spam.");
      }
    } catch (error) {
      setError(mapAuthError(error instanceof Error ? error.message : "Failed to fetch"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isLoading) return;
    try {
      setError(null);
      setSuccess(null);
      setNeedsConfirmation(false);

      if (isForgotPassword) {
        if (!email || !email.includes("@")) {
          setError("Por favor ingresa un correo electrónico válido.");
          return;
        }

        setIsLoading(true);
        const redirectTo = `${window.location.origin}/auth/callback?next=/update-password`;
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo,
        });

        if (resetError) {
          const msg = resetError.message?.toLowerCase() || "";
          if (msg.includes("rate limit") || msg.includes("too many requests")) {
            setError("Demasiados intentos. Por favor espera unos minutos antes de volver a intentar.");
            setIsLoading(false);
            return;
          }
          if (msg.includes("network") || msg.includes("fetch") || (resetError.status ?? 0) >= 500) {
            setError(mapAuthError(resetError.message));
            setIsLoading(false);
            return;
          }
          // Defensa contra enumeración: no revelar si el email no existe
        }

        setSuccess(
          "Si la dirección de correo está registrada, te hemos enviado un enlace seguro para restablecer tu contraseña. Revisa tu bandeja de entrada o spam."
        );
        setIsLoading(false);
        return;
      }

      if (isLogin) {
        if (!email || !password) {
          setError("Por favor completa tu correo y contraseña.");
          return;
        }

        setIsLoading(true);
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (signInError) {
          setError(mapAuthError(signInError.message));
          setNeedsConfirmation(signInError.code === "email_not_confirmed");
          setIsLoading(false);
          return;
        }

        // Verificacion de suspension: si la cuenta fue suspendida por un super_admin,
        // se cierra la sesion recien iniciada con un mensaje claro.
        const { data: suspendedProfile } = await supabase
          .from("profiles")
          .select("is_suspended")
          .eq("id", (await supabase.auth.getUser()).data.user?.id ?? "")
          .maybeSingle();
        if (suspendedProfile?.is_suspended) {
          await supabase.auth.signOut();
          setError("Tu cuenta ha sido suspendida. Contacta al administrador de la plataforma.");
          setIsLoading(false);
          return;
        }

        router.replace("/dashboard");
        router.refresh();
        return;
      }

      if (isRegister) {
        const validation = validateRegistrationInput({
          fullName,
          email,
          password,
          confirmPassword,
          acceptedTerms,
        });

        if (!validation.valid) {
          setError(validation.error ?? "Verifica los datos ingresados.");
          return;
        }

        setIsLoading(true);
        const emailRedirectTo = `${window.location.origin}/auth/callback`;
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo,
            data: {
              full_name: fullName.trim(),
              display_name: fullName.trim(),
              role_preference: selectedRole,
            },
          },
        });

        const alreadyRegistered = signUpError?.message
          ?.toLowerCase()
          .includes("already registered");
        if (signUpError && !alreadyRegistered) {
          setError(mapAuthError(signUpError.message));
          setIsLoading(false);
          return;
        }

        // El rol elegido (`role_preference`) se aplica en el servidor al abrir el panel.
        if (data.session) {
          router.replace("/dashboard");
          router.refresh();
          return;
        }

        // `switchMode` limpia los avisos: el mensaje se muestra después. Es el mismo
        // para correos ya registrados, que Supabase no distingue en su respuesta.
        switchMode("login");
        setSuccess(
          "Revisa tu correo (también la carpeta de spam): si la dirección es nueva, te enviamos un enlace para activar tu cuenta. Si ya tenías una, inicia sesión o recupera tu contraseña."
        );
        setPassword("");
        setConfirmPassword("");
        setIsLoading(false);
      }
    } catch (error) {
      setError(mapAuthError(error instanceof Error ? error.message : "Failed to fetch"));
      setIsLoading(false);
    }
  };

  const errorId = "auth-error";
  const describedBy = (...ids: Array<string | false | null | undefined>) =>
    ids.filter(Boolean).join(" ") || undefined;
  const formErrorId = error ? errorId : null;
  const confirmStatusId =
    passwordsMatch || passwordsMismatch ? "confirm-password-status" : null;
  const strengthTone = STRENGTH_TONES[passwordStrength.score] ?? STRENGTH_TONES[0];

  return (
    <div className="w-full">
      {/* Encabezado del formulario */}
      <div className="mb-6">
        <h2 className="font-display text-2xl font-semibold text-stone-900 sm:text-3xl">
          {isForgotPassword
            ? "Recuperar contraseña"
            : isRegister
            ? "Crea tu cuenta gratis"
            : "Iniciar sesión"}
        </h2>
        <p className="mt-2 text-sm leading-6 text-stone-600">
          {isForgotPassword
            ? "Recibe un enlace en tu correo para restablecer tu acceso sin complicaciones."
            : isRegister
            ? "Digitaliza tu torneo, administra equipos, cédulas y estadísticas desde hoy."
            : "Ingresa tus credenciales para acceder al panel de administración de tu liga."}
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        {/* Selector de modo Login / Registro */}
        {!isForgotPassword && (
          <div className="grid grid-cols-2 gap-1 rounded-[10px] bg-stone-200/70 p-1">
            <button
              type="button"
              onClick={() => switchMode("login")}
              aria-pressed={isLogin}
              className={`${tabClass} ${isLogin ? tabActiveClass : tabIdleClass}`}
            >
              Iniciar sesión
            </button>

            <button
              type="button"
              onClick={() => switchMode("register")}
              aria-pressed={isRegister}
              className={`${tabClass} ${isRegister ? tabActiveClass : tabIdleClass}`}
            >
              Registrarme
            </button>
          </div>
        )}

        {/* Notificación informativa en Forgot Password */}
        {isForgotPassword && (
          <div className="rounded-xl border border-stone-300 bg-white p-4 text-sm leading-6">
            <p className="font-medium text-stone-900">Restablecimiento de contraseña</p>
            <p className="mt-1 text-stone-600">
              Escribe la dirección de correo con la que te registraste. Te enviaremos un enlace con vigencia de 1 hora.
            </p>
          </div>
        )}

        {/* Campos exclusivos de Registro */}
        {isRegister && (
          <div className="space-y-4">
            {/* Nombre completo */}
            <div className="space-y-2">
              <label htmlFor="full-name" className={labelClass}>
                Nombre completo
              </label>
              <input
                id="full-name"
                type="text"
                autoComplete="name"
                required
                disabled={isLoading}
                placeholder="Ej. Roberto Carlos Morales"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                aria-describedby={describedBy(formErrorId)}
                className={inputClass}
              />
            </div>

            {/* Selector de rol / objetivo en la plataforma */}
            <div role="group" aria-labelledby="role-label" className="space-y-2">
              <p id="role-label" className={labelClass}>
                ¿Cuál es tu rol principal en el torneo?
              </p>
              <div className="grid grid-cols-2 gap-2">
                {ROLE_OPTIONS.map((opt) => {
                  const isSelected = selectedRole === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedRole(opt.id)}
                      aria-pressed={isSelected}
                      className={`flex min-h-14 flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition-colors duration-150 touch-manipulation ${focusClass} ${
                        isSelected
                          ? "border-pub-accent-strong bg-emerald-50 outline outline-1 outline-pub-accent-strong"
                          : "border-stone-300 bg-white hover:border-stone-500"
                      }`}
                    >
                      <span className="text-sm font-medium text-stone-900">{opt.label}</span>
                      <span className="mt-0.5 text-xs text-stone-600">{opt.badge}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Correo electrónico */}
        <div className="space-y-2">
          <label htmlFor="email" className={labelClass}>
            Correo electrónico
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            disabled={isLoading}
            placeholder="tu-correo@ejemplo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-describedby={describedBy(formErrorId)}
            className={inputClass}
          />
        </div>

        {/* Contraseña (para login y registro) */}
        {!isForgotPassword && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="password" className={labelClass}>
                Contraseña
              </label>
              {isLogin && (
                <button
                  type="button"
                  onClick={() => switchMode("forgot_password")}
                  className={`-my-3 inline-flex items-center py-3 text-sm font-medium ${linkClass}`}
                >
                  ¿Olvidaste tu contraseña?
                </button>
              )}
            </div>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete={isLogin ? "current-password" : "new-password"}
                required
                minLength={6}
                disabled={isLoading}
                placeholder={isRegister ? "Crea una contraseña segura" : "Ingresa tu contraseña"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-describedby={describedBy(
                  isRegister && password.length > 0 && "password-strength",
                  formErrorId
                )}
                className={`${inputClass} pr-12`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                className={eyeButtonClass}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                ) : (
                  <Eye className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                )}
              </button>
            </div>

            {/* Medidor visual de seguridad de contraseña (en Registro) */}
            {isRegister && password.length > 0 && (
              <div id="password-strength" className="space-y-2 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
                  <span className="text-stone-600">Seguridad de la clave:</span>
                  <span className={`font-medium ${strengthTone.text}`}>
                    {passwordStrength.label}
                  </span>
                </div>
                <div className="grid h-2 grid-cols-4 gap-1">
                  {[1, 2, 3, 4].map((step) => (
                    <div
                      key={step}
                      className={`rounded-sm transition-colors duration-150 ${
                        passwordStrength.score >= step ? strengthTone.bar : "bg-stone-300"
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Confirmar contraseña (en Registro) */}
        {isRegister && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="confirm-password" className={labelClass}>
                Confirmar contraseña
              </label>
              {passwordsMatch && (
                <span
                  id="confirm-password-status"
                  className="inline-flex items-center gap-1 text-sm font-medium text-pub-accent-strong"
                >
                  <Check className="h-4 w-4" strokeWidth={1.5} aria-hidden /> Coinciden
                </span>
              )}
              {passwordsMismatch && (
                <span
                  id="confirm-password-status"
                  className="text-sm font-medium text-amber-800"
                >
                  No coinciden
                </span>
              )}
            </div>
            <div className="relative">
              <input
                id="confirm-password"
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={6}
                disabled={isLoading}
                placeholder="Repite tu contraseña"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                aria-describedby={describedBy(confirmStatusId, formErrorId)}
                className={`${fieldBase} pr-12 ${
                  passwordsMatch
                    ? "border-pub-accent-strong"
                    : passwordsMismatch
                    ? "border-amber-700"
                    : neutralBorder
                }`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((v) => !v)}
                aria-label={showConfirmPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                className={eyeButtonClass}
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                ) : (
                  <Eye className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                )}
              </button>
            </div>
          </div>
        )}

        {/* Aceptación de términos y condiciones (en Registro) */}
        {isRegister && (
          <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-stone-300 bg-white p-3 text-sm leading-6 text-stone-600">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(event) => setAcceptedTerms(event.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 rounded-sm border-stone-400 accent-pub-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pub-accent-strong"
            />
            <span>
              Acepto el{" "}
              <Link href="/privacidad" target="_blank" className={`font-medium ${linkClass}`}>
                aviso de privacidad
              </Link>{" "}
              y los{" "}
              <Link href="/terminos" target="_blank" className={`font-medium ${linkClass}`}>
                términos y condiciones
              </Link>{" "}
              del servicio de FutPro Manager.
            </span>
          </label>
        )}

        {/* Alerta de Error */}
        {error && (
          <div
            id={errorId}
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden />
            <div className="leading-6">
              <p>{error}</p>
              {needsConfirmation && (
                <button
                  type="button"
                  onClick={resendConfirmation}
                  disabled={isLoading}
                  className="pub-focus min-h-11 rounded font-semibold underline underline-offset-2 hover:text-red-950 disabled:opacity-60"
                >
                  Reenviar correo de confirmación
                </button>
              )}
            </div>
          </div>
        )}

        {/* Alerta de Éxito */}
        {success && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden />
            <p className="leading-6">{success}</p>
          </div>
        )}

        {/* Botón principal de acción */}
        <PublicButton type="submit" size="lg" disabled={isLoading} className="w-full">
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} aria-hidden />
              <span>Procesando...</span>
            </>
          ) : isForgotPassword ? (
            <span>Enviar enlace de recuperación</span>
          ) : isLogin ? (
            <span>Entrar al panel de control</span>
          ) : (
            <span>Crear mi cuenta gratuita</span>
          )}
        </PublicButton>

        {/* Pie y acciones secundarias */}
        {isForgotPassword ? (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => switchMode("login")}
              className={`inline-flex min-h-11 items-center gap-2 px-2 text-sm font-medium ${linkClass}`}
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden /> Volver a iniciar sesión
            </button>
          </div>
        ) : isLogin ? (
          <div className="pt-2 text-center text-sm text-stone-600">
            ¿Aún no tienes cuenta?{" "}
            <button
              type="button"
              onClick={() => switchMode("register")}
              className={`inline-flex min-h-11 items-center px-1 font-medium ${linkClass}`}
            >
              Regístrate aquí gratis
            </button>
          </div>
        ) : (
          <div className="pt-2 text-center text-sm text-stone-600">
            ¿Ya tienes una cuenta registrada?{" "}
            <button
              type="button"
              onClick={() => switchMode("login")}
              className={`inline-flex min-h-11 items-center px-1 font-medium ${linkClass}`}
            >
              Inicia sesión aquí
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
