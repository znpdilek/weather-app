import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", ".vercel"] },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ["src/**/*.{ts,tsx}"],
    extends: [reactHooks.configs.flat.recommended],
    languageOptions: { globals: globals.browser },
    rules: {
      // Veri kütüphanesi kullanmadığımız için yeni istek başlarken durum effect içinde sıfırlanıyor.
      "react-hooks/set-state-in-effect": "off"
    }
  },
  {
    files: ["api/**/*.ts", "server/**/*.ts", "*.{js,ts}"],
    languageOptions: { globals: globals.node }
  }
);
