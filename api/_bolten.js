// Sincronização com o Bolten (contato + oportunidade), só no servidor.
const BOLTEN_BASE = 'https://app.bolten.io';

export function mapStatusToBolten(status) {
  switch (status) {
    case 'Novo': return 'Pendente';
    case 'Em contato':
    case 'Apresentação':
    case 'Negociação': return 'Em andamento';
    case 'Fechado Ganho':
    case 'Fechado Perdido': return 'Finalizado';
    default: return status;
  }
}

function boltenConfig() {
  const apiKey = process.env.BOLTEN_API_KEY;
  const contactComponentId = process.env.BOLTEN_CONTACT_COMPONENT_ID;
  const kanbanComponentId = process.env.BOLTEN_KANBAN_COMPONENT_ID;
  if (!apiKey || !contactComponentId || !kanbanComponentId) return null;
  return {
    contactComponentId,
    kanbanComponentId,
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
  };
}

// Retorna { contactId, opportunityId, contactLinked } ou null quando o
// Bolten não está configurado, o lead não tem e-mail (exigência do Bolten)
// ou a sincronização falha. Falha aqui nunca derruba o lead.
export async function syncLeadToBolten(data) {
  const config = boltenConfig();
  if (!config || !data.email) return null;
  const { headers, contactComponentId, kanbanComponentId } = config;
  const observacao = [
    data.company && `Empresa: ${data.company}`,
    data.service && `Serviço: ${data.service}`,
    data.has_site && `Já possui site: ${data.has_site}`,
    data.instagram && `Instagram: ${data.instagram}`,
    data.message && `Mensagem: ${data.message}`,
  ].filter(Boolean).join('\n');

  try {
    const contactRes = await fetch(`${BOLTEN_BASE}/contact/api/v1/${contactComponentId}/contacts`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        attributes: { Nome: data.name, 'E-mail': data.email, Telefone: data.phone || '' },
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!contactRes.ok) throw new Error(`Bolten contato ${contactRes.status}`);
    const contact = await contactRes.json();

    const oppRes = await fetch(`${BOLTEN_BASE}/kanban/api/v1/${kanbanComponentId}/opportunities`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ attributes: { Prioridade: 'Média', Observação: observacao } }),
      signal: AbortSignal.timeout(15000),
    });
    if (!oppRes.ok) throw new Error(`Bolten oportunidade ${oppRes.status}`);
    const opportunity = await oppRes.json();

    const linkRes = await fetch(
      `${BOLTEN_BASE}/kanban/api/v1/${kanbanComponentId}/opportunities/${opportunity.id}/contact`,
      { method: 'POST', headers, body: JSON.stringify({ id: contact.id }), signal: AbortSignal.timeout(15000) },
    );
    return { contactId: contact.id, opportunityId: opportunity.id, contactLinked: linkRes.ok };
  } catch (err) {
    console.error('Bolten: falha ao sincronizar lead', err.message);
    return null;
  }
}

export async function updateBoltenOpportunity(opportunityId, { status, priority, notes }) {
  const config = boltenConfig();
  if (!config) return { ok: false, status: 500, error: 'Bolten não configurado no servidor' };
  const attributes = {};
  if (status) attributes.Status = mapStatusToBolten(status);
  if (priority) attributes.Prioridade = priority;
  if (typeof notes === 'string') attributes.Observação = notes;
  if (Object.keys(attributes).length === 0) return { ok: false, status: 400, error: 'Nada para atualizar' };
  try {
    const res = await fetch(
      `${BOLTEN_BASE}/kanban/api/v1/${config.kanbanComponentId}/opportunities/${opportunityId}`,
      { method: 'PATCH', headers: config.headers, body: JSON.stringify({ attributes }), signal: AbortSignal.timeout(15000) },
    );
    if (!res.ok) return { ok: false, status: 502, error: 'Falha ao atualizar oportunidade no Bolten' };
    const opportunity = await res.json();
    return { ok: true, opportunityId: opportunity.id };
  } catch (err) {
    console.error('Bolten: erro inesperado', err.message);
    return { ok: false, status: 500, error: 'Erro interno ao sincronizar com o Bolten' };
  }
}
