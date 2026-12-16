import type { Config } from "tailwindcss";

/**
 * Slate design tokens — locked to the DailyFlutterUI wallet video.
 * ink header/nav · paper body · white surfaces · thin line borders.
 */
const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0B0C10",
        ink2: "#14161D",
        surface: "var(--c-surface)",
        paper: {
          DEFAULT: "var(--c-paper)",
          2: "var(--c-paper2)",
        },
        line: "var(--c-line)",
        fg: {
          DEFAULT: "var(--c-fg)",
          soft: "var(--c-soft)",
        },
        accent: {
          DEFAULT: "var(--c-accent)",
          ink: "var(--c-accent-ink)",
        },
        income: "#19C37D",
        expense: "#F04E4E",
        transfer: "#4D7CFE",
        gold: "#E9B44C",
        ice: "#BFE7FF",
      },
      fontFamily: {
        sans: ["var(--font-space)", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
      },
      borderRadius: {
        card: "22px",
        sheet: "26px",
        pill: "999px",
        plus: "16px",
      },
      maxWidth: {
        phone: "430px",
      },
    },
  },
  plugins: [],
};

export default config;
