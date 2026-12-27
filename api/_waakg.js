// Aviso de lead novo no WhatsApp via WA-AKG (gateway próprio).
// Contrato: POST {WA_AKG_BASE_URL}/api/messages/{sessionId}/{jid}/send
// header x-api-key, corpo { message: { text } }.
import { patchContact } from './_supabase.js';

export function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length < 10) return '';
  return digits.startsWith('55') ? digits : `55${digits}`;
}

function recipients() {
  return [
    { label: 'Anderson', phone: normalizePhone(process.env.VERTEX_NOTIFY_ANDERSON_WHATSAPP) },
    { label: 'Patrick', phone: normalizePhone(process.env.VERTEX_NOTIFY_PATRICK_WHATSAPP) },
  ].filter((r) => r.phone);
}

export function leadMessage(contact, siteUrl) {
  const leadPhone = normalizePhone(contact.phone);
  const problem = String(contact.message || '').trim();
  const lines = [
    'Novo lead pelo site da Vertex',
    '',
    `Nome: ${contact.name || '-'}`,
    `Empresa: ${contact.company || '-'}`,
  ];
  if (contact.service) lines.push(`Frente: ${contact.service}`);
  if (problem) lines.push(`Problema: ${problem.length > 280 ? `${problem.slice(0, 280)}…` : problem}`);
  if (leadPhone) lines.push('', `Chamar o lead: https://wa.me/${leadPhone}`);
  lines.push(`Gestão: ${siteUrl}/crm`);
  return lines.join('\n');
}

export async function sendWhatsApp(phone, text) {
  const base = (process.env.WA_AKG_BASE_URL || '').replace(/\/$/, '');
  const apiKey = process.env.WA_AKG_API_KEY || '';
  const sessionId = process.env.WA_AKG_SESSION_ID || '';
  if (!base || !apiKey || !sessionId) {
    throw new Error('WA-AKG não configurado (WA_AKG_BASE_URL/WA_AKG_API_KEY/WA_AKG_SESSION_ID)');
  }
  const jid = `${phone}@s.whatsapp.net`;
  const res = await fetch(
    `${base}/api/messages/${encodeURIComponent(sessionId)}/${encodeURIComponent(jid)}/send`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey },
      body: JSON.stringify({ message: { text } }),
      signal: AbortSignal.timeout(15000),
    },
  );
  if (!res.ok) throw new Error(`WA-AKG respondeu ${res.status}`);
}

// Avisa Anderson e Patrick. Nunca lança: o lead já está gravado e o
// resultado vira status no contato (sent/partial/failed) p/ reenvio no CRM.
export async function notifyLead(contact, siteUrl) {
  const targets = recipients();
  if (!targets.length) {
    const error = 'Nenhum número de aviso configurado (VERTEX_NOTIFY_ANDERSON_WHATSAPP/VERTEX_NOTIFY_PATRICK_WHATSAPP)';
    await patchContact(contact.id, { notify_status: 'failed', notify_error: error });
    return { status: 'failed', sent: [], failed: [], error };
  }
  const text = leadMessage(contact, siteUrl);
  const sent = [];
  const failed = [];
  for (const target of targets) {
    try {
      await sendWhatsApp(target.phone, text);
      sent.push(target.label);
    } catch (err) {
      console.error(`Aviso WA-AKG falhou p/ ${target.label}:`, err.message);
      failed.push(`${target.label}: ${err.message}`);
    }
  }
  const status = failed.length === 0 ? 'sent' : sent.length ? 'partial' : 'failed';
  await patchContact(contact.id, {
    notify_status: status,
    notify_error: failed.length ? failed.join(' | ') : null,
    notified_at: sent.length ? new Date().toISOString() : null,
    whatsapp_sent: sent.length > 0,
  });
  return { status, sent, failed };
}
