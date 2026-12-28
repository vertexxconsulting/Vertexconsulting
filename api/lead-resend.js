import { getContact, requireUser } from './_supabase.js';
import { notifyLead } from './_waakg.js';

// Reenvio do aviso de lead pelo CRM. Exige usuário logado (JWT Supabase)
// e não duplica aviso já entregue aos dois.
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido' });
  }
  const user = await requireUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Sessão inválida. Entre novamente no CRM.' });
  }
  const id = String(req.body?.id ?? '').trim();
  if (!id) return res.status(400).json({ error: 'id do lead é obrigatório' });

  let contact;
  try {
    contact = await getContact(id);
  } catch (err) {
    console.error('Reenvio: falha ao ler contato', err.message);
    return res.status(502).json({ error: 'Não conseguimos ler o lead agora.' });
  }
  if (!contact) return res.status(404).json({ error: 'Lead não encontrado.' });
  if (contact.notify_status === 'sent') {
    return res.status(200).json({ ok: true, alreadySent: true, notifyStatus: 'sent' });
  }

  const siteUrl = (process.env.SITE_URL || `https://${req.headers.host}`).replace(/\/$/, '');
  const notify = await notifyLead(contact, siteUrl);
  return res.status(200).json({ ok: notify.status !== 'failed', notifyStatus: notify.status, sent: notify.sent });
}
