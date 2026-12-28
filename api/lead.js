import { randomUUID } from 'node:crypto';
import { insertContact, patchContact } from './_supabase.js';
import { syncLeadToBolten } from './_bolten.js';
import { notifyLead, normalizePhone } from './_waakg.js';

// Entrada única do lead do site: grava em `contacts` (fonte da gestão),
// sincroniza com o Bolten quando há e-mail e avisa Anderson + Patrick no
// WhatsApp via WA-AKG. Falha de aviso/Bolten nunca perde o lead.
const clean = (value, max) => String(value ?? '').trim().slice(0, max);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido' });
  }
  const body = req.body ?? {};

  // Honeypot: campo invisível que só robô preenche. Responde sucesso sem gravar.
  if (clean(body.website, 200)) {
    return res.status(201).json({ ok: true });
  }

  const data = {
    name: clean(body.name, 120),
    phone: clean(body.phone, 20),
    company: clean(body.company, 160),
    message: clean(body.message, 2000),
    email: clean(body.email, 160),
    service: clean(body.service, 120),
    has_site: clean(body.has_site, 80),
    instagram: clean(body.instagram, 80),
  };

  if (!data.name || !data.company || !data.message || normalizePhone(data.phone).length < 12) {
    return res.status(400).json({ error: 'Preencha nome, WhatsApp válido, empresa e o problema.' });
  }
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    return res.status(400).json({ error: 'E-mail inválido.' });
  }

  const now = new Date();
  const row = {
    id: randomUUID(),
    ...data,
    status: 'Novo',
    priority: 'Média',
    notes: '',
    whatsapp_sent: false,
    diagnostic_token: randomUUID(),
    diagnostic_invite_at: new Date(now.getTime() + 20 * 60 * 1000).toISOString(),
    diagnostic_invite_sent: false,
    diagnostic_completed_at: null,
    created_at: now.toISOString(),
  };

  let contact;
  try {
    contact = await insertContact(row);
  } catch (err) {
    console.error('Lead: falha ao gravar contato', err.message);
    return res.status(502).json({ error: 'Não conseguimos registrar agora. Tente novamente.' });
  }

  // Status inicial do aviso (best-effort: coluna pode aguardar migration).
  await patchContact(contact.id, { notify_status: 'pending', notify_error: null });

  const bolten = await syncLeadToBolten(data);
  if (bolten) {
    await patchContact(contact.id, {
      bolten_contact_id: bolten.contactId,
      bolten_opportunity_id: bolten.opportunityId,
    });
  }

  const siteUrl = (process.env.SITE_URL || `https://${req.headers.host}`).replace(/\/$/, '');
  const notify = await notifyLead(contact, siteUrl);

  return res.status(201).json({ ok: true, id: contact.id, notifyStatus: notify.status });
}
