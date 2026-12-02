// Supabase Edge Function: admin-create-user/index.ts
// Verifies caller is an authenticated NON-DEMO admin before using service_role key
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  const callerClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: { user: caller } } = await callerClient.auth.getUser();
  if (!caller) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });

  const adminClient = createClient(supabaseUrl, serviceKey);
  const { data: callerProfile } = await adminClient
    .from('profiles')
    .select('role, is_demo')
    .eq('id', caller.id)
    .single();

  if (!callerProfile || callerProfile.role !== 'admin' || callerProfile.is_demo === true) {
    return new Response(JSON.stringify({ error: 'Forbidden: production admin privileges required' }), { status: 403 });
  }

  const { email, password, full_name, phone, role, specialization } = await req.json();
  if (!['vet', 'admin'].includes(role)) {
    return new Response(JSON.stringify({ error: 'Role must be vet or admin' }), { status: 400 });
  }

  const { data: created, error } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name, phone },
  });
  if (error || !created.user) {
    return new Response(JSON.stringify({ error: error?.message ?? 'User creation failed' }), { status: 400 });
  }

  await adminClient.from('profiles').update({ role }).eq('id', created.user.id);
  if (role === 'vet') {
    await adminClient.from('veterinarians').insert({
      profile_id: created.user.id,
      full_name,
      specialization: specialization || 'General Veterinary Practice',
      is_demo: false,
    });
  }

  return new Response(JSON.stringify({ user: created.user }), {
    status: 201,
    headers: { 'Content-Type': 'application/json' },
  });
});
