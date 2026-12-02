// Supabase Edge Function: demo-reset/index.ts
// Resets all is_demo = true rows back to fresh relative-to-today sample state
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const adminClient = createClient(supabaseUrl, serviceKey);

  const { error } = await adminClient.rpc('reset_demo_sandbox');
  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
  return new Response(JSON.stringify({ ok: true, resetAt: new Date().toISOString() }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
