/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#091420",
        tealnight: "#0B2534",
        mint: "#6EE7B7",
        coral: "#FF7A59",
        gold: "#F2C14E",
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(255,255,255,0.06), 0 20px 60px rgba(0,0,0,0.35)",
      },
    },
  },
  plugins: [],
};
