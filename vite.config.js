import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Tijdens lokale ontwikkeling draai je `netlify dev` (proxiet /api/* naar de
// functions). Wil je puur `vite` gebruiken, zet dan VITE_API_PROXY naar je
// netlify dev poort (standaard 8888) zodat /api calls doorgestuurd worden.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY || 'http://localhost:8888',
        changeOrigin: true,
      },
    },
  },
});
