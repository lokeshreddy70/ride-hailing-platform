import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: '#0B1220',
        panel: '#111A32',
        border: '#1A2A4D',
        accent: '#38BDF8',
      },
      boxShadow: {
        panel: '0 20px 60px rgba(15, 23, 42, 0.35)',
      },
    },
  },
  plugins: [],
};

export default config;
