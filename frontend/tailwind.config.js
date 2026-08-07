/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#FFFFFF",
        ink: {
          DEFAULT: "#0B3D2C",
          light: "#1C5940",
        },
        verified: {
          DEFAULT: "#1E8E5A",
          light: "#E6F5EC",
        },
        caution: {
          DEFAULT: "#B0421F",
          light: "#FBEAE2",
        },
        gold: {
          DEFAULT: "#B4902C",
          light: "#FAF3DE",
          dark: "#8A6D1E",
        },
        line: "#DCE3DD",
      },
      fontFamily: {
        display: ["'Fraunces'", "serif"],
        body: ["'Inter'", "sans-serif"],
        mono: ["'IBM Plex Mono'", "monospace"],
      },
    },
  },
  plugins: [],
};
