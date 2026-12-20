import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier/flat";

export default defineConfig([
  globalIgnores(["**/.next/**", "**/out/**", "**/build/**", "**/next-env.d.ts"]),
  {
    files: ["apps/web/**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}"],
    extends: [nextVitals, nextTs],
    settings: { next: { rootDir: "apps/web/" } },
  },
  {
    files: ["apps/api/**/*.{ts,mts,cts}", "packages/**/*.{ts,mts,cts}"],
    extends: [tseslint.configs.recommended],
  },
  prettier,
]);
