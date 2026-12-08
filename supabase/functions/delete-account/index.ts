// Hrayfi · delete-account Edge Function (App Store 5.1.1(v) / Google Play account deletion).
//
// 1. As the caller: prepare_account_deletion() refuses while a job is open, cancels
//    unaccepted requests and anonymises/unlists a pro listing.
// 2. With the service role: removes the caller's files (avatar, problem photos, chat
//    photos of their bookings, identity documents and work photos of their listing).
// 3. Deletes the auth user; the database cascades the rest.
//
// The service role key never leaves Supabase: it is injected into the function's env.
import { createClient } from 'npm:@supabase/supabase-js@2';

type Plan = { user_id: string; pro_id: string | null; client_booking_ids: string[] };

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  const authorization = req.headers.get('Authorization');
  if (!authorization) return json({ error: 'not_authenticated' }, 401);

  const url = Deno.env.get('SUPABASE_URL') ?? '';
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  if (!url || !anonKey || !serviceKey) return json({ error: 'misconfigured' }, 500);

  const asUser = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await asUser.auth.getUser();
  const user = userData?.user;
  if (userError || !user) return json({ error: 'not_authenticated' }, 401);

  const { data: plan, error: prepareError } = await asUser.rpc('prepare_account_deletion');
  if (prepareError) {
    const code = /active_jobs/.test(prepareError.message) ? 'active_jobs' : 'prepare_failed';
    return json({ error: code }, code === 'active_jobs' ? 409 : 500);
  }
  const p = plan as Plan;

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const folders: [bucket: string, folder: string][] = [
    ['avatars', user.id],
    ['booking-photos', user.id],
    ...p.client_booking_ids.map((id): [string, string] => ['chat-photos', id]),
  ];
  if (p.pro_id) folders.push(['pro-verification', p.pro_id], ['pro-photos', p.pro_id]);

  for (const [bucket, folder] of folders) {
    // Folders are flat ({owner}/{file}); a page of 1000 covers any real account.
    const { data: files } = await admin.storage.from(bucket).list(folder, { limit: 1000 });
    const paths = (files ?? []).map((f) => `${folder}/${f.name}`);
    if (paths.length > 0) await admin.storage.from(bucket).remove(paths);
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
  if (deleteError) return json({ error: 'delete_failed' }, 500);
  return json({ ok: true });
});
