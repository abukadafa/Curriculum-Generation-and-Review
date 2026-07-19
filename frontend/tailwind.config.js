/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F1F3F6",
        ink: {
          DEFAULT: "#101B33",
          light: "#28324A",
        },
        verified: {
          DEFAULT: "#3F7D6E",
          light: "#E7F1EE",
        },
        caution: {
          DEFAULT: "#C97A2B",
          light: "#FBEEE1",
        },
        line: "#D8DCE3",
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
