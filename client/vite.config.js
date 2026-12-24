import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // The backend only accepts requests from this address, so do not switch ports.
  server: { port: 5173, strictPort: true },
});
