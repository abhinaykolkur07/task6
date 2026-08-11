/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#0a0a0a",
          900: "#111111",
          850: "#161616",
          800: "#1c1c1c",
          700: "#262626",
          600: "#333333",
          500: "#525252",
          400: "#7a7a7a",
          300: "#a3a3a3",
          200: "#cccccc",
          100: "#e8e8e8",
        },
        brand: {
          50: "#faf6ec",
          100: "#f2e8cd",
          300: "#e0c281",
          400: "#d3ab5a",
          500: "#c19540",
          600: "#a67c33",
          700: "#8a642a",
        },
      },
      fontFamily: {
        display: ["Space Grotesk", "sans-serif"],
        sans: ["Inter", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      boxShadow: {
        matte: "0 1px 0 0 rgba(255,255,255,0.03) inset, 0 8px 24px -12px rgba(0,0,0,0.6)",
      },
    },
  },
  plugins: [],
};
