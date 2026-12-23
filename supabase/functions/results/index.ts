import { handle } from './handler.js';
import marks from './marks.json' with { type: 'json' };

const env = {
  url: Deno.env.get('SUPABASE_URL'), anon: Deno.env.get('SUPABASE_ANON_KEY'), service: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
  turnstile: Deno.env.get('TURNSTILE_SECRET'), secret: Deno.env.get('NETWORK_SECRET'),
  origins: (Deno.env.get('ALLOWED_ORIGINS') || 'https://anasarfeen123.github.io').split(',').map((o) => o.trim()),
};
Deno.serve((req) => handle(req, env, marks));
