// Supabase Edge Function: demo-login/index.ts
// Authenticates demo users server-side using Edge Function secrets (never exposed to browser)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const DEMO_ACCOUNTS: Record<string, { email: string; secretEnv: string }> = {
  owner: { email: 'demo-owner@demo.petnova.com', secretEnv: 'DEMO_OWNER_PASSWORD' },
  vet: { email: 'demo-vet@demo.petnova.com', secretEnv: 'DEMO_VET_PASSWORD' },
  admin: { email: 'demo_dashboard_petnova@gmail.com', secretEnv: 'DEMO_ADMIN_PASSWORD' },
};

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }
  try {
    const { role } = await req.json();
    const target = DEMO_ACCOUNTS[role];
    if (!target) {
      return new Response(JSON.stringify({ error: 'Invalid demo role' }), { status: 400 });
    }
    const password = Deno.env.get(target.secretEnv);
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    if (!password) {
      return new Response(JSON.stringify({ error: 'Demo secret not configured' }), { status: 500 });
    }
    const supabase = createClient(supabaseUrl, anonKey);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: target.email,
      password,
    });
    if (error || !data.session) {
      return new Response(JSON.stringify({ error: error?.message ?? 'Demo sign-in failed' }), { status: 401 });
    }
    return new Response(JSON.stringify({ session: data.session, user: data.user }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid request body' }), { status: 400 });
  }
});
