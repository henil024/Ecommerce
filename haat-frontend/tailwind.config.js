/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#1B2340", soft: "#4A5373", faint: "#8A91A8" },
        paper: "#F5F6F8",
        line: "#E3E6EC",
        marigold: { DEFAULT: "#E8A317", dark: "#B97F0A", soft: "#FDF3DC" },
        leaf: { DEFAULT: "#0F766E", soft: "#E3F4F1" },
        chili: { DEFAULT: "#C2362B", soft: "#FBE9E7" },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ['"Instrument Sans"', "ui-sans-serif", "system-ui", "sans-serif"],
      },
      keyframes: {
        "slide-in-right": { from: { transform: "translateX(100%)" }, to: { transform: "translateX(0)" } },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "pop-in": {
          from: { opacity: "0", transform: "translateY(8px) scale(0.98)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "toast-in": {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "slide-in-right": "slide-in-right 260ms cubic-bezier(0.22, 1, 0.36, 1)",
        "fade-in": "fade-in 180ms ease-out",
        "pop-in": "pop-in 200ms cubic-bezier(0.22, 1, 0.36, 1)",
        "toast-in": "toast-in 220ms cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};
