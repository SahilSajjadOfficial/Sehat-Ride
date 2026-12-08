import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // During development, send every /api request to our Node server.
    // The browser sees one address, so we do not need the cors package.
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
});
