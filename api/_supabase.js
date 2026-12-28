// Acesso server-side ao Supabase (REST). A service role nunca vai ao navegador.
export function supabaseConfig() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  return { url, serviceKey, configured: Boolean(url && serviceKey) };
}

async function rest(path, options = {}) {
  const { url, serviceKey, configured } = supabaseConfig();
  if (!configured) throw new Error('Supabase não configurado no servidor (SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY)');
  const res = await fetch(`${url}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  if (!res.ok) {
    const detail = typeof body === 'object' && body ? (body.message || body.hint || '') : '';
    throw new Error(`Supabase ${res.status}${detail ? `: ${detail}` : ''}`);
  }
  return body;
}

export async function insertContact(row) {
  const rows = await rest('contacts', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(row),
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function getContact(id) {
  const rows = await rest(`contacts?id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
  return Array.isArray(rows) && rows.length ? rows[0] : null;
}

// Atualização best-effort: colunas de notificação podem ainda não existir
// se a migration não foi aplicada; isso não pode derrubar o lead.
export async function patchContact(id, patch) {
  try {
    await rest(`contacts?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify(patch),
    });
    return true;
  } catch (err) {
    console.error('Falha ao atualizar contato', id, err.message);
    return false;
  }
}

// Valida o JWT de um usuário logado no Supabase Auth (reenvio pelo CRM).
export async function requireUser(req) {
  const { url, serviceKey, configured } = supabaseConfig();
  const auth = req.headers?.authorization || req.headers?.Authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!configured || !token) return null;
  const res = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: serviceKey, Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return null;
  const user = await res.json().catch(() => null);
  return user?.id ? user : null;
}
