import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        mono: ["'JetBrains Mono'", "monospace"],
        display: ["'Syne'", "sans-serif"],
        body: ["'DM Sans'", "sans-serif"],
      },
      colors: {
        // These map directly to CSS variables in globals.css
        // Opacity modifiers (e.g. bg-signal/20) work because we use the
        // Tailwind CSS variable pattern: color/opacity via `rgb(var(--x) / <alpha>)`
        void:        "rgb(var(--bg-rgb) / <alpha-value>)",
        "void-2":    "rgb(var(--bg2-rgb) / <alpha-value>)",
        "void-3":    "rgb(var(--bg3-rgb) / <alpha-value>)",
        surface:     "rgb(var(--surface-rgb) / <alpha-value>)",
        "surface-2": "rgb(var(--surface2-rgb) / <alpha-value>)",
        noise:       "rgb(var(--border-rgb) / <alpha-value>)",
        primary:     "rgb(var(--text-rgb) / <alpha-value>)",
        secondary:   "rgb(var(--text2-rgb) / <alpha-value>)",
        muted:       "rgb(var(--text3-rgb) / <alpha-value>)",
        signal: {
          DEFAULT: "rgb(var(--signal-rgb) / <alpha-value>)",
          dim:     "rgb(var(--signal-dim-rgb) / <alpha-value>)",
          subtle:  "rgb(var(--signal-bg-rgb) / <alpha-value>)",
        },
      },
      animation: {
        "fade-in":    "fadeIn 0.3s ease forwards",
        "slide-up":   "slideUp 0.3s ease forwards",
        "pulse-soft": "pulseSoft 2s ease-in-out infinite",
        "blink":      "blink 1s step-end infinite",
      },
      keyframes: {
        fadeIn: {
          from: { opacity: "0" },
          to:   { opacity: "1" },
        },
        slideUp: {
          from: { opacity: "0", transform: "translateY(8px)" },
          to:   { opacity: "1", transform: "translateY(0)" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "1" },
          "50%":      { opacity: "0.5" },
        },
        blink: {
          "0%, 100%": { opacity: "1" },
          "50%":      { opacity: "0" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
