# Icono y limpieza de lint — 11 de octubre de 2026

## Resultado

- npm run lint: cero errores y cero advertencias. El script ahora exige
  --max-warnings 0 para detectar nuevas advertencias.
- npm test: 179 pruebas aprobadas en 31 archivos.
- npm run build: compilación, TypeScript y generación de 139 páginas aprobados.
- git diff --check: aprobado.

## Revisión visual con Playwright

Se utilizó Chromium mediante Chrome instalado, en modo headless, contra
la compilación de producción servida en 127.0.0.1:3100.
Se revisaron inicio, login y explorar en tres tamaños: 1440x900, 390x844 y
320x740. En las nueve combinaciones el logo mide 36x36, mantiene su contorno
circular, carga la misma imagen y no genera desbordamiento horizontal ni
excepciones de JavaScript. Se inspeccionaron las capturas, incluidas las
cabeceras más estrechas de login y explorar.

Las capturas están en [capturas-icono](./capturas-icono/), y las comprobaciones
de dimensiones, carga y errores en [resultados.json](./capturas-icono/resultados.json).

## Limpieza realizada

Se eliminaron imports y variables sin uso, se reemplazaron any explícitos por
tipos de dominio y tipos de resultados de consultas, y los errores capturados
se tratan como unknown. Los mocks de las pruebas mantienen su alcance parcial
mediante conversiones explícitas a SupabaseClient.

Favoritos y pronósticos consultan localStorage mediante useSyncExternalStore,
con un snapshot estable para el servidor y suscripciones a cambios de la misma
pestaña y otras pestañas. Se añadieron ocho pruebas de carga, actualización,
cambio de clave, almacenamiento corrupto o bloqueado. Los campos de pronóstico
permanecen deshabilitados hasta cargar el estado del navegador.

La búsqueda reinicia su estado al cerrar el diálogo y cancela peticiones
anteriores para evitar resultados obsoletos. Los estados dependientes de props
en firmas y eventos se ajustan cuando cambia la entrada, sin efectos adicionales.
La fecha inicial del generador de calendario usa un inicializador diferido.

El estado de conexión se suscribe a eventos online/offline; la sincronización
usa una protección contra llamadas simultáneas y evita reintentos inmediatos
provocados por cambios en isSyncing. Dos pruebas con servidor simulado comprueban
la reconexión, el polling durante una llamada pendiente y la conservación de
datos ante un fallo. No se ejecutó una sincronización real de partidos.

## Excepciones justificadas

Las reglas generales permanecen activas. Se documentaron excepciones puntuales:

- Cuatro archivos opengraph-image.tsx usan img nativo porque ImageResponse/Satori
  genera imágenes en el servidor y no renderiza componentes next/image.
- Dos líneas de salida de sesión conservan navegación completa al endpoint API,
  que destruye cookies y redirige al proveedor de identidad. No son navegación
  entre páginas mediante el router de Next.js.

## Pruebas de interacción en navegador

[interacciones.json](./capturas-icono/interacciones.json) registra:

- Actualización y eliminación de favoritos desde almacenamiento local.
- Botón de favoritos, persistencia al recargar y actualización entre pestañas.
- Foco del buscador, consulta anterior cancelada, consulta corta y cierre/reapertura.
  Las respuestas de búsqueda fueron simuladas en Playwright.
- Edición y persistencia de pronósticos al recargar, solo en almacenamiento del navegador.

No se detectaron excepciones de JavaScript. Las páginas consultaron los datos
públicos configurados en .env.local; las interacciones no escribieron en la base
de datos. No se realizó una validación manual con sesión de administrador,
pagos reales ni firma o sincronización contra el servidor.

Estas comprobaciones se ejecutaron localmente antes de publicar los cambios en main.
