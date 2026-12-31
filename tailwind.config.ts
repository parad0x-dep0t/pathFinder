import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Muted gold accent ramp (CTF Mode). Softer / less neon than amber.
        gold: {
          50: "#faf6ea",
          100: "#f1e7c6",
          200: "#e8d9a8",
          300: "#e0c67e",
          400: "#d4a94e",
          500: "#b4893a",
          600: "#8f6b2e",
          700: "#6b4f22",
          800: "#4a3717",
          900: "#2e2210",
          950: "#1c1509",
        },
        cyber: {
          dark: "#050811",
          card: "#0b1120",
          cardHover: "#111a2e",
          border: "#1e293b",
          borderGlow: "#334155",
          emerald: "#10b981",
          gold: "#d4a94e",
          cyan: "#06b6d4",
          violet: "#8b5cf6",
          amber: "#f59e0b",
          rose: "#f43f5e",
          slate: "#64748b",
        },
      },
      fontFamily: {
        mono: [
          "JetBrains Mono",
          "Fira Code",
          "Consolas",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "monospace",
        ],
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      boxShadow: {
        // Modern clean dashboard: soft neutral shadows, no neon glow.
        "cyber-sm": "0 1px 2px rgba(0, 0, 0, 0.25)",
        "cyber-md": "0 4px 12px rgba(0, 0, 0, 0.22)",
        "cyber-cyan": "0 1px 2px rgba(0, 0, 0, 0.25)",
        "cyber-rose": "0 1px 2px rgba(0, 0, 0, 0.25)",
      },
      animation: {
        "pulse-subtle": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "glow-border": "glow 2s ease-in-out infinite alternate",
      },
      keyframes: {
        glow: {
          "0%": { borderColor: "rgba(212, 169, 78, 0.25)" },
          "100%": { borderColor: "rgba(212, 169, 78, 0.65)" },
        },
      },
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
  ],
};

export default config;
