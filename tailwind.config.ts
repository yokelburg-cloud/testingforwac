import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      colors: {
        velvet: { 950: "#1a0409", 900: "#26070f", 800: "#360c17", 700: "#4d1322", 600: "#6b1a2e", 500: "#8d2a41" },
        curtain: { DEFAULT: "#b3162f", deep: "#7d0f22", lit: "#d8264a" },
        ticket: { DEFAULT: "#ffb9c4", deep: "#f593a4", ink: "#2b0710" },
        screen: "#fff1ec",
        dust: "#dcb0b1",
      },
      fontFamily: {
        display: ["var(--font-display)", "Impact", "sans-serif"],
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
      },
      fontSize: {
        // Nothing in the app is set smaller than this.
        xs: ["0.8125rem", "1.15rem"],
        sm: ["0.9375rem", "1.4rem"],
      },
      maxWidth: { page: "77.5rem" },
      // Plain widths only. Any other kind of screen here switches off every min-[…] rule in the app.
      screens: { xs: "420px" },
    },
  },
  // `short`: a phone with little height to spare, such as any iPhone while Safari's bars are showing. Marked in layout.tsx.
  plugins: [plugin(({ addVariant }) => addVariant("short", "@media (max-width: 639px) { html[data-short] & }"))],
};

export default config;
