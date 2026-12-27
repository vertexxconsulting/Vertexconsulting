import { syncLeadToBolten, updateBoltenOpportunity } from './_bolten.js';

// Rota mantida para o CRM espelhar status/prioridade/notas no Bolten.
// Lead novo do site entra por /api/lead (grava + Bolten + aviso WhatsApp).
export default async function handler(req, res) {
  if (req.method === 'PATCH') {
    const { opportunityId, status, priority, notes } = req.body ?? {};
    if (!opportunityId) {
      return res.status(400).json({ error: 'opportunityId é obrigatório' });
    }
    const result = await updateBoltenOpportunity(opportunityId, { status, priority, notes });
    if (!result.ok) return res.status(result.status).json({ error: result.error });
    return res.status(200).json({ ok: true, opportunityId: result.opportunityId });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido' });
  }

  const { name, email, phone, company, service, has_site, instagram, message } = req.body ?? {};
  if (!name || !email) {
    return res.status(400).json({ error: 'name e email são obrigatórios' });
  }
  const result = await syncLeadToBolten({ name, email, phone, company, service, has_site, instagram, message });
  if (!result) {
    return res.status(502).json({ error: 'Falha ao sincronizar com o Bolten' });
  }
  return res.status(201).json({ ok: true, ...result });
}
