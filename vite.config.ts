import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base relativa: funciona igual en GitHub Pages (usuario.github.io/repo/) y en local
export default defineConfig({
  plugins: [react()],
  base: './',
});
