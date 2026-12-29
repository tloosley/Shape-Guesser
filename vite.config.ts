import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// "owner/repo" is set by GitHub Actions. Locally the app is served from /.
const repository = process.env.GITHUB_REPOSITORY?.split('/')[1];
const base = repository ? `/${repository}/` : '/';

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
});
