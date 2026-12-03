/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: 'rgb(var(--obs-950) / <alpha-value>)',
          900: 'rgb(var(--obs-900) / <alpha-value>)',
          850: 'rgb(var(--obs-850) / <alpha-value>)',
          800: 'rgb(var(--obs-800) / <alpha-value>)',
          700: 'rgb(var(--obs-700) / <alpha-value>)',
          600: 'rgb(var(--obs-600) / <alpha-value>)',
        },
        // Calmed Sky/Azure palette replacing harsh neon cyan glare
        cyan: {
          50: '#F0F7FF',
          100: '#E0EFFE',
          200: '#BAE0FD',
          300: '#7CC4FA',
          400: '#38A3F5',
          500: '#2589E6',
          600: '#1D6FC4',
          700: '#19589E',
          800: '#174880',
          900: '#153966',
          950: '#0E2444',
        },
        grade: {
          emerald: '#10B981',
          cyan: '#2589E6',
          indigo: '#6366F1',
          violet: '#8B5CF6',
          amber: '#F59E0B',
          crimson: '#EF4444',
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      animation: {
        'pulse-glow': 'pulseGlow 2.5s infinite ease-in-out',
        'shimmer': 'shimmer 2.5s infinite linear',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { opacity: '0.4', transform: 'scale(1)' },
          '50%': { opacity: '0.8', transform: 'scale(1.03)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        }
      },
      backgroundImage: {
        'mesh-glow': 'radial-gradient(circle at 50% 0%, rgba(37, 137, 230, 0.08) 0%, rgba(99, 102, 241, 0.04) 45%, transparent 75%)',
        'radial-vignette': 'radial-gradient(circle at center, transparent 0%, rgba(15, 23, 42, 0.45) 100%)',
      }
    },
  },
  plugins: [],
}
