// `next build` para verificar que compila, siempre contra un Supabase ficticio:
// no necesita `.env.local` y nunca lee ni escribe en un proyecto real.
// Los ECONNREFUSED y TimeoutError del log son esperados. El `.next` que deja
// no sirve para `npm start`; para eso usa `npm run build` con tus variables.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");

const { status } = spawnSync(process.execPath, [next, "build"], {
  stdio: "inherit",
  env: {
    ...process.env,
    // Las variables del proceso ganan a las de los archivos `.env*`.
    NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "placeholder-local",
    SUPABASE_SERVICE_ROLE_KEY: "",
  },
});

process.exit(status ?? 1);
