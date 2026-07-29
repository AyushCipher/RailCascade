import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        risk: {
          low: "#22C55E",
          medium: "#F59E0B",
          high: "#EF4444",
          critical: "#B91C1C",
        },
      },
    },
  },
  plugins: [],
};

export default config;
