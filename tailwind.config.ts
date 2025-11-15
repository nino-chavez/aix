import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // --- FONTS ---
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Menlo', 'Monaco', 'monospace'],
      },

      // --- COLORS (Dark Mode-First) ---
      colors: {
        // Base colors (keep shadcn compatibility)
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",

        // Primary colors (shadcn)
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },

        // --- NEW: Extended colors for analytics ---
        'bg-primary': '#0D0D0D',      // Deep black
        'bg-secondary': '#1A1A1A',    // Card background
        'bg-tertiary': '#2D2D2D',     // Hover states

        'text-primary': '#FFFFFF',    // Primary text
        'text-secondary': '#A3A3A3',  // Secondary text
        'text-muted': '#6B6B6B',      // Muted text

        // Brand colors
        brand: {
          50: '#F0F4FF',
          100: '#E0E9FF',
          200: '#C7D2FE',
          300: '#A5B4FC',
          400: '#818CF8',
          500: '#5B7CFF',     // Primary brand
          600: '#4B65D6',     // Hover
          700: '#3730A3',
          800: '#312E81',
          900: '#1E3A8A',     // Dark
        },

        // Semantic colors (data visualization)
        semantic: {
          success: {
            light: '#10B981',
            DEFAULT: '#059669',
            dark: '#047857',
          },
          warning: {
            light: '#F59E0B',
            DEFAULT: '#D97706',
            dark: '#B45309',
          },
          error: {
            light: '#EF4444',
            DEFAULT: '#DC2626',
            dark: '#B91C1C',
          },
          info: {
            light: '#3B82F6',
            DEFAULT: '#2563EB',
            dark: '#1D4ED8',
          },
        },

        // Chart colors
        chart: {
          1: '#5B7CFF',  // Primary brand
          2: '#10B981',  // Success
          3: '#F59E0B',  // Warning
          4: '#EF4444',  // Error
          5: '#8B5CF6',  // Purple
          6: '#EC4899',  // Pink
          7: '#14B8A6',  // Teal
          8: '#F97316',  // Orange
        },
      },

      // --- TYPOGRAPHY ---
      fontSize: {
        // Display sizes (hero sections)
        'display-2xl': ['4.5rem', {
          lineHeight: '1.1',
          letterSpacing: '-0.02em',
          fontWeight: '700'
        }],
        'display-xl': ['3.75rem', {
          lineHeight: '1.1',
          letterSpacing: '-0.02em',
          fontWeight: '700'
        }],
        'display-lg': ['3rem', {
          lineHeight: '1.2',
          letterSpacing: '-0.02em',
          fontWeight: '700'
        }],

        // Heading sizes (dashboard sections)
        'heading-xl': ['2.25rem', {
          lineHeight: '1.3',
          fontWeight: '600'
        }],
        'heading-lg': ['1.875rem', {
          lineHeight: '1.3',
          fontWeight: '600'
        }],
        'heading-md': ['1.5rem', {
          lineHeight: '1.4',
          fontWeight: '600'
        }],
        'heading-sm': ['1.25rem', {
          lineHeight: '1.4',
          fontWeight: '600'
        }],

        // Body sizes
        'body-lg': ['1.125rem', {
          lineHeight: '1.6',
          fontWeight: '400'
        }],
        'body-md': ['1rem', {
          lineHeight: '1.6',
          fontWeight: '400'
        }],
        'body-sm': ['0.875rem', {
          lineHeight: '1.5',
          fontWeight: '400'
        }],
        'body-xs': ['0.75rem', {
          lineHeight: '1.4',
          fontWeight: '400'
        }],

        // Metric sizes (large numbers)
        'metric-2xl': ['3rem', {
          lineHeight: '1',
          fontWeight: '700',
          letterSpacing: '-0.02em'
        }],
        'metric-xl': ['2.25rem', {
          lineHeight: '1',
          fontWeight: '700'
        }],
        'metric-lg': ['1.5rem', {
          lineHeight: '1',
          fontWeight: '600'
        }],
      },

      // --- BREAKPOINTS (Mobile-First) ---
      screens: {
        'xs': '375px',     // Mobile small
        'sm': '640px',     // Mobile large
        'md': '768px',     // Tablet portrait
        'lg': '1024px',    // Tablet landscape / Desktop small
        'xl': '1280px',    // Desktop
        '2xl': '1536px',   // Desktop large
        '3xl': '1920px',   // Ultra-wide
      },

      // --- BORDER RADIUS ---
      borderRadius: {
        'none': '0',
        'sm': '0.25rem',    // 4px
        'md': '0.375rem',   // 6px (default)
        'lg': '0.5rem',     // 8px
        'xl': '0.75rem',    // 12px
        '2xl': '1rem',      // 16px
        '3xl': '1.5rem',    // 24px
        'full': '9999px',   // Pills/avatars
      },

      // --- ANIMATIONS ---
      keyframes: {
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
      },
      animation: {
        shimmer: 'shimmer 2s infinite',
        fadeIn: 'fadeIn 0.3s ease-in-out',
        slideInRight: 'slideInRight 0.3s ease-out',
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
  ],
};

export default config;
