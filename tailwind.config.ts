import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#171630",
        card: "#232042",
        card2: "#27254a",
        line: "#d9bc8440",
        ink: "#f6ead0",
        muted: "#a9b3c4",
        gold: "#d9bc84",
        goldink: "#14100a",
        ok: "#7fbf8f",
        warn: "#e8c45a",
        issue: "#e08a4f",
        danger: "#c24848",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "-apple-system", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "Times New Roman", "serif"],
      },
    },
  },
  plugins: [],
};
export default config;
