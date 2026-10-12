# Revisión de dependencias — 11 de octubre de 2026

Se actualizó Next.js de 16.2.4 a 16.4.0, se alineó eslint-config-next a
16.4.0 y se actualizaron dependencias transitivas mediante npm audit fix.
Ambas versiones directas quedaron fijadas en package.json y package-lock.json.
No se utilizó npm audit fix --force.

## Impacto

La instalación inicial reportaba 15 paquetes vulnerables: uno crítico, 12 altos,
uno moderado y uno bajo. El código usa App Router, Server Actions, proxy de
autenticación, optimización de imágenes e ImageResponse. Los avisos de Next.js
son relevantes para estas superficies; esta revisión no demuestra explotación
ni compromiso de datos.

- Seguridad: ejecución remota de código, omisión del proxy y problemas de
  procesamiento de imágenes. El aviso específico de Windows es relevante si
  el servidor vulnerable está alojado en Windows.
- Disponibilidad: algunos avisos permiten agotar CPU, memoria o conexiones.
  No implican por sí solos lentitud durante uso normal.
- Existe verificación adicional de identidad en app/dashboard/layout.tsx;
  esto no sustituye actualizar el framework ni demuestra protección de todas
  las rutas.

Fuentes:

- https://github.com/advisories/GHSA-p293-qw3h-jr36
- https://github.com/advisories/GHSA-26hh-7cqf-hhc6
- https://github.com/advisories/GHSA-vfj7-8cjw-p6xm

## Riesgo restante

npm audit --omit=dev reporta cero vulnerabilidades conocidas.
La auditoría completa conserva cinco alertas altas de una misma cadena:
eslint-config-next -> @next/eslint-plugin-next -> fast-glob -> micromatch ->
braces@3.0.3. El aviso de braces no tiene versión corregida publicada.
No se identificaron imports de estos paquetes en app, components ni lib.
El riesgo residual está en las herramientas de desarrollo y CI que procesan
patrones no confiables; no se identificó una ruta desde las solicitudes web.
No se rebajó ESLint a Next 14 como sugiere audit --force, porque rompe la
alineación con el framework actual. Reevaluar cuando exista un parche compatible.

### Política aplicada para el riesgo residual

Se conservan las alertas de auditoría y todas las reglas de ESLint. Las exclusiones
son patrones literales versionados; no se permite generarlas desde solicitudes,
archivos subidos o variables externas. settings.next.rootDir permanece sin definir:
se verificó que el plugin usa context.cwd en ese caso y solo invoca fast-glob
cuando rootDir se configura como patrón. Ejecutar npm run lint desde la raíz del
repositorio, con configuración revisada. Las contribuciones no confiables deben
validarse en CI aislado sin secretos, como cualquier código de terceros.
Esta política limita la exposición; no corrige braces ni elimina sus alertas.

## Validación local

Estos resultados corresponden a la actualización de dependencias. La limpieza
posterior y validación visual están en [QA_ICONO_Y_LINT_2026-10-11.md](./QA_ICONO_Y_LINT_2026-10-11.md).

- 29 archivos de pruebas y 169 pruebas aprobados.
- Lint completo: cero errores, 107 advertencias; no se ocultaron reglas.
- Build de producción y TypeScript aprobados; 139 páginas generadas.
- Inicio, login, explorar, imagen optimizada y OpenGraph: HTTP 200.
- Dashboard sin sesión: HTTP 307 hacia login.
- Medianas de tres solicitudes posteriores al calentamiento, incluyendo lectura
  del cuerpo: inicio 13 ms, login 33 ms, explorar 27 ms, imagen 4 ms, OpenGraph 6 ms.
  Son mediciones locales sin carga concurrente; no hay benchmark comparable
  previo ni medición de Core Web Vitals. No prueban mejoras de rendimiento.
- .env.local permanece excluido de Git. No se modificaron datos ni se desplegó.

Una auditoría sin alertas en producción cubre avisos conocidos de dependencias,
no certifica la seguridad completa de la aplicación.
