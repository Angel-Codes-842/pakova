import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#08090B",
        foreground: "#F5F5F5",
        surface: "#111318",
        muted: "#A6A8AD",
        carwash: {
          DEFAULT: "#20BFFF",
          dark: "#0a2533",
          light: "#70d6ff",
        },
        shop: {
          DEFAULT: "#E32636",
          dark: "#330a0e",
          light: "#ff5c6a",
        },
        barber: {
          DEFAULT: "#F5C542",
          dark: "#33260a",
          light: "#ffdb70",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "-apple-system", "sans-serif"],
        display: ["var(--font-montserrat)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
