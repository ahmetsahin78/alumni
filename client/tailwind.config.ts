import type { Config } from "tailwindcss";

/**
 * AlumniTrack tasarım token'ları (DESIGN.md §2–§4).
 * Renkler CSS değişkenlerinden gelir; açık/koyu tema globals.css içinde tanımlıdır.
 */
const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-dm-sans)", "DM Sans", "system-ui", "sans-serif"],
      },
      colors: {
        ground: "var(--ground)",
        surface: "var(--surface)",
        raised: "var(--raised)",
        line: "var(--border)",
        rule: "var(--rule)",
        control: "var(--control)",
        ink: "var(--text)",
        muted: "var(--muted)",
        accent: {
          DEFAULT: "var(--accent)",
          hover: "var(--accent-hover)",
          soft: "var(--accent-soft)",
          track: "var(--accent-track)",
          ink: "var(--accent-ink)",
        },
        positive: "var(--positive)",
        negative: "var(--negative)",
        warning: "var(--warning)",
      },
      borderRadius: {
        card: "8px",
        control: "6px",
      },
      fontSize: {
        title: ["30px", { lineHeight: "1.15", letterSpacing: "-0.02em", fontWeight: "700" }],
        section: ["18px", { lineHeight: "1.3", fontWeight: "600" }],
        kpi: ["24px", { lineHeight: "1.2", fontWeight: "600" }],
      },
      spacing: {
        gap: "24px",
        sidebar: "240px",
      },
    },
  },
  plugins: [],
};

export default config;
