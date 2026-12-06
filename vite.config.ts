import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import healthHandler from './api/health';
import extractHandler from './api/extract-hisaab';

function localApiPlugin(mode: string): Plugin {
  const env = loadEnv(mode, process.cwd(), '');

  if (env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY) {
    process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
  }
  if (env.GEMINI_MODEL && !process.env.GEMINI_MODEL) {
    process.env.GEMINI_MODEL = env.GEMINI_MODEL;
  }

  return {
    name: 'hisaab-local-api',
    configureServer(server) {
      server.middlewares.use('/api/health', (req, res) => {
        healthHandler(req, res);
      });

      server.middlewares.use('/api/extract-hisaab', (req, res) => {
        void extractHandler(req, res);
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), localApiPlugin(mode)],
}));
