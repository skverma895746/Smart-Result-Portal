// tailwind.config.js
import { defineConfig } from 'vite';
import react from '@vitejs.plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
});
module.exports = {
  darkMode: 'class', // 👈 यह लाइन जरूर चेक कर लें
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {},
  },
  plugins: [],
};