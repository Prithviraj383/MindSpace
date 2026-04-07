/*
 * Tailwind configuration for side panel UI styling.
 */

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./sidepanel.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        appBg: "#0f0f0f",
        panelBg: "#1a1a1a",
        elevated: "#242424",
        primary: "#8B5CF6",
        secondary: "#06b6d4",
        textMain: "#f4f4f4",
        textMuted: "#9ca3af",
        line: "#2a2a2a",
        success: "#10b981",
        danger: "#ef4444"
      }
    }
  },
  plugins: []
};
