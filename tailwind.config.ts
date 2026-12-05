import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#24443B", dark: "#1A332C", soft: "#E4EFE9" },
        cream: "#F4ECDA", gold: "#B8935A", ink: "#1F2F2A", mute: "#66756E",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
      },
      boxShadow: { glass: "0 8px 30px rgba(26,51,44,.10)" },
    },
  },
  plugins: [],
} satisfies Config;
