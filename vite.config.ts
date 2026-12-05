import { fileURLToPath, URL } from 'node:url';
import { defineConfig, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// On Netlify, /api/inventory is a serverless function. This serves the same function
// from `npm run dev` and `npm run preview`, so the calculator has real units when the
// site is viewed without Netlify.
function localInventory(): Plugin {
  const handle: Connect.NextHandleFunction = async (req, res, next) => {
    // Bookings are only saved on Netlify. Locally the form is checked the same way, then dropped.
    if (req.url && /^\/api\/bookings(\?|$)/.test(req.url) && req.method === 'POST') {
      const chunks: Buffer[] = [];
      for await (const c of req) chunks.push(c as Buffer);
      // @ts-expect-error plain JavaScript module without type declarations
      const { readBooking } = await import('./netlify/functions/bookings.mjs');
      let result: { error?: string };
      try {
        result = readBooking(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        result = { error: 'The booking could not be read.' };
      }
      res.statusCode = result.error ? 422 : 200;
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify(result.error ? { error: result.error } : { ok: true, local: true }));
      return;
    }
    // Saved bookings live on Netlify only, so there is nothing to list locally.
    if (req.url && /^\/api\/bookings(\?|$)/.test(req.url) && req.method === 'GET') {
      res.statusCode = 503;
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ error: 'Bookings are only saved on Netlify. Open this page on the live site or a Deploy Preview.' }));
      return;
    }
    if (!req.url || !/^\/api\/inventory(\?|$)/.test(req.url)) return next();
    try {
      // @ts-expect-error plain JavaScript module without type declarations
      const { default: handler } = await import('./netlify/functions/inventory.mjs');
      const response: Response = await handler();
      res.statusCode = response.status;
      res.setHeader('content-type', response.headers.get('content-type') ?? 'application/json');
      res.end(await response.text());
    } catch (err) {
      res.statusCode = 502;
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ error: String(err) }));
    }
  };
  return {
    name: 'local-inventory',
    configureServer: (server) => void server.middlewares.use(handle),
    configurePreviewServer: (server) => void server.middlewares.use(handle),
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localInventory()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('.', import.meta.url)) },
  },
});
