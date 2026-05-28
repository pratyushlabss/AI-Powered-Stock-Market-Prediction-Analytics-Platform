import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // ── CSS-variable bridges (keep existing components working) ──────────
        background: "var(--background)",
        foreground: "var(--foreground)",

        // ── Surface scale (darker navy palette) ──────────────────────────────
        surface: {
          DEFAULT: "#0d1117",
          1: "#131c2e",
          2: "#1a2540",
          3: "#1f2d4e",
        },

        // ── Brand (indigo) ────────────────────────────────────────────────────
        brand: {
          DEFAULT: "#6366f1",
          dark:    "#4f46e5",
          light:   "#818cf8",
          dim:     "rgba(99,102,241,0.15)",
        },

        // ── Semantic signal colors ─────────────────────────────────────────
        up:      "#34d399",  // emerald
        down:    "#f43f5e",  // rose
        neutral: "#fbbf24",  // amber

        // ── Extended palette ──────────────────────────────────────────────
        cyan:    { DEFAULT: "#22d3ee", dim: "rgba(34,211,238,0.15)" },
        emerald: { DEFAULT: "#34d399", dim: "rgba(52,211,153,0.12)" },
        rose:    { DEFAULT: "#f43f5e", dim: "rgba(244,63,94,0.12)"  },
        violet:  { DEFAULT: "#a78bfa", dim: "rgba(167,139,250,0.15)" },
        amber:   { DEFAULT: "#fbbf24", dim: "rgba(251,191,36,0.12)"  },
      },

      fontFamily: {
        mono: ["JetBrains Mono", "Fira Code", "Consolas", "monospace"],
        sans: ["Inter", "system-ui", "sans-serif"],
      },

      animation: {
        "shimmer":     "shimmer 2.4s linear infinite",
        "pulse-glow":  "pulseGlow 2.5s ease-in-out infinite",
        "float":       "float 4s ease-in-out infinite",
        "fade-in":     "fadeIn 0.35s ease-out",
        "slide-up":    "slideUp 0.4s ease-out",
        "slide-right": "slideRight 0.35s ease-out",
        "count-up":    "fadeIn 0.8s ease-out",
        "spin-slow":   "spin 6s linear infinite",
        "ticker":      "ticker 20s linear infinite",
      },

      keyframes: {
        shimmer: {
          "0%":   { backgroundPosition: "-200% center" },
          "100%": { backgroundPosition: "200% center" },
        },
        pulseGlow: {
          "0%, 100%": { opacity: "1",   filter: "brightness(1)"   },
          "50%":       { opacity: "0.7", filter: "brightness(1.3)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%":       { transform: "translateY(-6px)" },
        },
        fadeIn: {
          from: { opacity: "0", transform: "translateY(8px)" },
          to:   { opacity: "1", transform: "translateY(0)" },
        },
        slideUp: {
          from: { opacity: "0", transform: "translateY(20px)" },
          to:   { opacity: "1", transform: "translateY(0)" },
        },
        slideRight: {
          from: { opacity: "0", transform: "translateX(-12px)" },
          to:   { opacity: "1", transform: "translateX(0)" },
        },
        ticker: {
          "0%":   { transform: "translateX(100%)" },
          "100%": { transform: "translateX(-100%)" },
        },
      },

      boxShadow: {
        "glow-brand":   "0 0 24px rgba(99,102,241,0.4), 0 0 48px rgba(99,102,241,0.15)",
        "glow-cyan":    "0 0 24px rgba(34,211,238,0.4), 0 0 48px rgba(34,211,238,0.15)",
        "glow-emerald": "0 0 24px rgba(52,211,153,0.4), 0 0 48px rgba(52,211,153,0.15)",
        "glow-rose":    "0 0 24px rgba(244,63,94,0.4),  0 0 48px rgba(244,63,94,0.15)",
        "glow-violet":  "0 0 24px rgba(167,139,250,0.4),0 0 48px rgba(167,139,250,0.15)",
        "glass":        "0 4px 32px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)",
        "glass-sm":     "0 2px 16px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)",
        "card":         "0 1px 4px rgba(0,0,0,0.5), 0 2px 16px rgba(0,0,0,0.3)",
        "elevated":     "0 8px 40px rgba(0,0,0,0.6), 0 2px 8px rgba(0,0,0,0.3)",
      },

      backgroundImage: {
        "gradient-brand":   "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)",
        "gradient-cyan":    "linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)",
        "gradient-emerald": "linear-gradient(135deg, #10b981 0%, #34d399 100%)",
        "gradient-rose":    "linear-gradient(135deg, #f43f5e 0%, #fb7185 100%)",
        "gradient-dark":    "linear-gradient(135deg, #0d1117 0%, #131c2e 100%)",
        "gradient-radial":  "radial-gradient(ellipse at center, var(--tw-gradient-stops))",
        "shimmer-loading":  "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.04) 50%, transparent 100%)",
        "grid-dots":        "radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)",
      },

      backgroundSize: {
        "shimmer": "200% auto",
        "grid-dots": "28px 28px",
      },

      transitionTimingFunction: {
        "spring": "cubic-bezier(0.175, 0.885, 0.32, 1.275)",
        "smooth": "cubic-bezier(0.4, 0, 0.2, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
