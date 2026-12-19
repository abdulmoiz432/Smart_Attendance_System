const v = (n) => `rgb(var(--${n}) / <alpha-value>)`;
module.exports = {
  darkMode: "class",
  content: ["./app/**/*.{js,jsx}", "./components/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        bg: v("bg"), surface: v("surface"), sunken: v("sunken"), line: v("line"), ink: v("ink"), soft: v("soft"),
        primary: v("primary"), accent: v("accent"), ok: v("ok"), bad: v("bad"), warn: v("warn"),
      },
      fontFamily: { sans: ["Inter", "ui-sans-serif", "system-ui", "Segoe UI", "Roboto", "sans-serif"] },
      boxShadow: { card: "0 1px 2px rgb(var(--shadow) / .06), 0 10px 28px -14px rgb(var(--shadow) / .16)" },
    },
  },
  plugins: [],
};
