/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/**/*.{ts,tsx}',
    './electron/preload/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Primary brand blue — matches TickTick's signature colour
        primary: {
          DEFAULT: '#4772FA',
          hover: '#3759C2',
          light: 'rgba(71, 114, 250, 0.12)',
        },
        // Accent purple — used for AI planner, habits, tags
        accent: {
          DEFAULT: '#7066EE',
        },
        // Priority colours
        priority: {
          high: '#FF3B30',
          medium: '#FF9500',
          low: '#5856D6',
        },
        // Status colours
        success: '#34C759',
        overdue: '#FF3B30',
        // Light theme surfaces
        light: {
          app: '#F5F6F8',
          surface: '#FFFFFF',
          sidebar: '#F0F1F4',
          hover: '#ECEEF2',
          border: '#E2E4E9',
          'text-primary': '#1E2022',
          'text-secondary': '#8A9099',
        },
        // Dark theme surfaces
        dark: {
          app: '#121418',
          surface: '#1E2028',
          sidebar: '#161A21',
          hover: '#252932',
          border: '#2A2E39',
          'text-primary': '#ECEFF4',
          'text-secondary': '#8C93A3',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      fontSize: {
        'page-title': ['24px', { lineHeight: '32px', fontWeight: '700' }],
        'section-header': ['18px', { lineHeight: '24px', fontWeight: '600' }],
        'body-large': ['15px', { lineHeight: '22px', fontWeight: '400' }],
        'body': ['14px', { lineHeight: '20px', fontWeight: '400' }],
        'caption': ['12px', { lineHeight: '16px', fontWeight: '500' }],
      },
      transitionDuration: {
        DEFAULT: '150ms',
      },
      transitionTimingFunction: {
        DEFAULT: 'ease-in-out',
      },
      borderRadius: {
        checkbox: '4px',
      },
      width: {
        sidebar: '240px',
        'sidebar-min': '180px',
        'sidebar-max': '320px',
        'detail-panel': '380px',
      },
      minHeight: {
        'task-row': '48px',
      },
    },
  },
  plugins: [],
}
