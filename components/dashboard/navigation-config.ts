import {
  Home,
  Trophy,
  Shield,
  Users,
  Calendar,
  CreditCard,
  User,
  UserCog,
  Mail,
  HardDrive,
  Megaphone,
  Sliders,
  Activity,
  BookOpen,
  type LucideIcon,
} from "lucide-react";

export type UserDashboardRole =
  | "super_admin"
  | "league_admin"
  | "referee"
  | "team_staff"
  | "viewer";

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
}

export interface RoleNavigationConfig {
  primary: DashboardNavItem[]; // For BottomNav (up to 4 items + "Más")
  drawer: DashboardNavItem[];  // For Drawer / secondary items
  all: DashboardNavItem[];     // All items for desktop sidebar
}

/**
 * La única opción del menú que se marca como activa para la URL actual, o
 * `null`. Entre varias que coinciden gana el `href` más largo, así
 * `/dashboard/leagues/admin` marca "Admin ligas" y no también "Ligas".
 * Un `href` con query (`?myMatches=1`) exige la misma ruta y esos parámetros.
 */
export function getActiveNavHref(
  items: ReadonlyArray<Pick<DashboardNavItem, "href" | "exact">>,
  pathname: string,
  search = ""
): string | null {
  const current = new URLSearchParams(search);
  let activeHref: string | null = null;

  for (const item of items) {
    const [path, query] = item.href.split("?");
    const onlyExact = item.exact || path === "/dashboard" || Boolean(query);

    if (pathname !== path && (onlyExact || !pathname.startsWith(`${path}/`))) continue;

    const hasQuery = Array.from(new URLSearchParams(query)).every(
      ([key, value]) => current.get(key) === value
    );
    if (!hasQuery) continue;

    if (activeHref === null || item.href.length > activeHref.length) activeHref = item.href;
  }

  return activeHref;
}

export function getNavigationForRole(role: UserDashboardRole): RoleNavigationConfig {
  switch (role) {
    case "super_admin":
      return {
        primary: [
          { label: "Panel", href: "/dashboard", icon: Home, exact: true },
          { label: "Ligas", href: "/dashboard/leagues", icon: Trophy },
          { label: "Partidos", href: "/dashboard/matches", icon: Calendar },
          { label: "Auditoría", href: "/dashboard/audit", icon: Shield },
        ],
        drawer: [
          { label: "Usuarios", href: "/dashboard/users", icon: UserCog },
          { label: "Admin ligas", href: "/dashboard/leagues/admin", icon: Trophy },
          { label: "Mensajes", href: "/dashboard/contact-messages", icon: Mail },
          { label: "Almacenamiento", href: "/dashboard/storage", icon: HardDrive },
          { label: "Avisos", href: "/dashboard/notifications/broadcast", icon: Megaphone },
          { label: "Equipos", href: "/dashboard/teams", icon: Users },
          { label: "Jugadores", href: "/dashboard/players", icon: Users },
          { label: "Suscripciones", href: "/dashboard/subscriptions", icon: CreditCard },
          { label: "Tipos", href: "/dashboard/types", icon: Sliders },
          { label: "Tutoriales", href: "/dashboard/ayuda", icon: BookOpen },
          { label: "Mi perfil", href: "/dashboard/profile", icon: User },
        ],
        all: [
          { label: "Panel de control", href: "/dashboard", icon: Home, exact: true },
          { label: "Ligas", href: "/dashboard/leagues", icon: Trophy },
          { label: "Admin ligas", href: "/dashboard/leagues/admin", icon: Trophy },
          { label: "Partidos", href: "/dashboard/matches", icon: Calendar },
          { label: "Auditoría", href: "/dashboard/audit", icon: Shield },
          { label: "Usuarios", href: "/dashboard/users", icon: UserCog },
          { label: "Mensajes", href: "/dashboard/contact-messages", icon: Mail },
          { label: "Almacenamiento", href: "/dashboard/storage", icon: HardDrive },
          { label: "Avisos", href: "/dashboard/notifications/broadcast", icon: Megaphone },
          { label: "Equipos", href: "/dashboard/teams", icon: Users },
          { label: "Jugadores", href: "/dashboard/players", icon: Users },
          { label: "Suscripciones", href: "/dashboard/subscriptions", icon: CreditCard },
          { label: "Tipos", href: "/dashboard/types", icon: Sliders },
          { label: "Tutoriales", href: "/dashboard/ayuda", icon: BookOpen },
          { label: "Mi perfil", href: "/dashboard/profile", icon: User },
        ],
      };

    case "league_admin":
      return {
        primary: [
          { label: "Panel", href: "/dashboard", icon: Home, exact: true },
          { label: "Partidos", href: "/dashboard/matches", icon: Calendar },
          { label: "Equipos", href: "/dashboard/teams", icon: Users },
          { label: "Ligas", href: "/dashboard/leagues", icon: Trophy },
        ],
        drawer: [
          { label: "Jugadores", href: "/dashboard/players", icon: Users },
          { label: "Auditoría", href: "/dashboard/audit", icon: Shield },
          { label: "Tutoriales", href: "/dashboard/ayuda", icon: BookOpen },
          { label: "Mi perfil", href: "/dashboard/profile", icon: User },
        ],
        all: [
          { label: "Panel de control", href: "/dashboard", icon: Home, exact: true },
          { label: "Partidos", href: "/dashboard/matches", icon: Calendar },
          { label: "Equipos", href: "/dashboard/teams", icon: Users },
          { label: "Ligas", href: "/dashboard/leagues", icon: Trophy },
          { label: "Jugadores", href: "/dashboard/players", icon: Users },
          { label: "Auditoría", href: "/dashboard/audit", icon: Shield },
          { label: "Tutoriales", href: "/dashboard/ayuda", icon: BookOpen },
          { label: "Mi perfil", href: "/dashboard/profile", icon: User },
        ],
      };

    case "referee":
      return {
        primary: [
          { label: "Panel", href: "/dashboard", icon: Home, exact: true },
          { label: "Mis partidos", href: "/dashboard/matches?myMatches=1", icon: Calendar },
          { label: "Partidos", href: "/dashboard/matches", icon: Activity },
          { label: "Mi perfil", href: "/dashboard/profile", icon: User },
        ],
        drawer: [
          { label: "Ligas", href: "/dashboard/leagues", icon: Trophy },
          { label: "Equipos", href: "/dashboard/teams", icon: Users },
          { label: "Tutoriales", href: "/dashboard/ayuda", icon: BookOpen },
        ],
        all: [
          { label: "Panel de control", href: "/dashboard", icon: Home, exact: true },
          { label: "Mis partidos", href: "/dashboard/matches?myMatches=1", icon: Calendar },
          { label: "Todos los partidos", href: "/dashboard/matches", icon: Activity },
          { label: "Ligas", href: "/dashboard/leagues", icon: Trophy },
          { label: "Equipos", href: "/dashboard/teams", icon: Users },
          { label: "Tutoriales", href: "/dashboard/ayuda", icon: BookOpen },
          { label: "Mi perfil", href: "/dashboard/profile", icon: User },
        ],
      };

    case "team_staff":
      return {
        primary: [
          { label: "Panel", href: "/dashboard", icon: Home, exact: true },
          { label: "Mi equipo", href: "/dashboard/teams", icon: Users },
          { label: "Partidos", href: "/dashboard/matches", icon: Calendar },
          { label: "Jugadores", href: "/dashboard/players", icon: Users },
        ],
        drawer: [
          { label: "Ligas", href: "/dashboard/leagues", icon: Trophy },
          { label: "Tutoriales", href: "/dashboard/ayuda", icon: BookOpen },
          { label: "Mi perfil", href: "/dashboard/profile", icon: User },
        ],
        all: [
          { label: "Panel de control", href: "/dashboard", icon: Home, exact: true },
          { label: "Mi equipo", href: "/dashboard/teams", icon: Users },
          { label: "Partidos", href: "/dashboard/matches", icon: Calendar },
          { label: "Jugadores", href: "/dashboard/players", icon: Users },
          { label: "Ligas", href: "/dashboard/leagues", icon: Trophy },
          { label: "Tutoriales", href: "/dashboard/ayuda", icon: BookOpen },
          { label: "Mi perfil", href: "/dashboard/profile", icon: User },
        ],
      };

    default: // viewer
      return {
        primary: [
          { label: "Panel", href: "/dashboard", icon: Home, exact: true },
          { label: "Ligas", href: "/dashboard/leagues", icon: Trophy },
          { label: "Partidos", href: "/dashboard/matches", icon: Calendar },
          { label: "Equipos", href: "/dashboard/teams", icon: Users },
        ],
        drawer: [
          { label: "Jugadores", href: "/dashboard/players", icon: Users },
          { label: "Tutoriales", href: "/dashboard/ayuda", icon: BookOpen },
          { label: "Mi perfil", href: "/dashboard/profile", icon: User },
        ],
        all: [
          { label: "Panel de control", href: "/dashboard", icon: Home, exact: true },
          { label: "Ligas", href: "/dashboard/leagues", icon: Trophy },
          { label: "Partidos", href: "/dashboard/matches", icon: Calendar },
          { label: "Equipos", href: "/dashboard/teams", icon: Users },
          { label: "Jugadores", href: "/dashboard/players", icon: Users },
          { label: "Tutoriales", href: "/dashboard/ayuda", icon: BookOpen },
          { label: "Mi perfil", href: "/dashboard/profile", icon: User },
        ],
      };
  }
}

export function getRoleDisplayName(role: UserDashboardRole): string {
  switch (role) {
    case "super_admin":
      return "Super administrador";
    case "league_admin":
      return "Administrador de liga";
    case "referee":
      return "Árbitro oficial";
    case "team_staff":
      return "Cuerpo técnico";
    default:
      return "Usuario / consulta";
  }
}
