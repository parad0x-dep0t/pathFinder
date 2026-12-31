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
          dark: "#0a0c10",
          card: "#14171d",
          cardHover: "#191d24",
          border: "#242a33",
          borderGlow: "#30373f",
          emerald: "#3fb950",
          gold: "#d4a94e",
          cyan: "#9aa3af",
          violet: "#9aa3af",
          amber: "#d29922",
          rose: "#f85149",
          slate: "#6b7280",
        },
        // Modern clean dashboard: the decorative neon accents (cyan/blue/violet/
        // purple) are remapped to one neutral ramp, so gold is the single accent
        // and rose/amber/green remain for danger/warn/success.
        cyan: {
          50: "#e7e9ee", 100: "#d4d8de", 200: "#b8bec7", 300: "#9aa3af",
          400: "#7e8795", 500: "#6b7280", 600: "#565e6b", 700: "#3a424e",
          800: "#242a33", 900: "#191d24", 950: "#101319",
        },
        blue: {
          50: "#e7e9ee", 100: "#d4d8de", 200: "#b8bec7", 300: "#9aa3af",
          400: "#7e8795", 500: "#6b7280", 600: "#565e6b", 700: "#3a424e",
          800: "#242a33", 900: "#191d24", 950: "#101319",
        },
        violet: {
          50: "#e7e9ee", 100: "#d4d8de", 200: "#b8bec7", 300: "#9aa3af",
          400: "#7e8795", 500: "#6b7280", 600: "#565e6b", 700: "#3a424e",
          800: "#242a33", 900: "#191d24", 950: "#101319",
        },
        purple: {
          50: "#e7e9ee", 100: "#d4d8de", 200: "#b8bec7", 300: "#9aa3af",
          400: "#7e8795", 500: "#6b7280", 600: "#565e6b", 700: "#3a424e",
          800: "#242a33", 900: "#191d24", 950: "#101319",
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
