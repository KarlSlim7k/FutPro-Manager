# Prompts y contexto para agentes de IA · FutPro Manager

Las reglas, comandos y convenciones están en [AGENTS.md](../../AGENTS.md). Aquí solo hay material de apoyo:

- [AI_CONTEXT.md](./AI_CONTEXT.md): dominio, tablas y modelo de acceso.
- [MODULO_TUTORIALES_PROMPTS.md](./MODULO_TUTORIALES_PROMPTS.md): prompts del módulo Tutoriales.

## Orden sugerido para una funcionalidad nueva

1. Alcance y modelo de datos.
2. Schema y RLS, si hacen falta (requieren permiso del dueño).
3. Server Actions e interfaz.
4. Revisión de seguridad: sin bypass de RLS ni fuga de datos entre ligas.
5. `npm run verify`.
6. Documentación afectada (ver [RULES.md](../guidelines/RULES.md)).

## Cómo pedir un cambio

* **Proveer contexto de rol:** Especifica siempre para qué rol (`super_admin`, `league_admin`, `team_admin`, `coach`, `referee`, `viewer` o aficionado público) estás diseñando la funcionalidad.
* **Referenciar archivos existentes:** Indica las rutas relativas de componentes y actions existentes para reutilizar patrones en lugar de crear código duplicado.
* **Solicitar verificación explícita:** Pide al modelo que confirme que no se requiere `service_role` y que se maneje la auditoría best-effort.
* **Consultar el contexto consolidado:** Antes de tareas de refactorización complejas, pide al asistente leer [`AI_CONTEXT.md`](./AI_CONTEXT.md).
