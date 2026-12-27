// Bolten só via servidor (/api/bolten): nenhuma chave no navegador.
// Lead novo sincroniza dentro de /api/lead; aqui fica o espelho de
// status/prioridade/notas quando a gestão altera um lead.
export async function updateBoltenOpportunity(
  opportunityId: string,
  changes: { status?: string; priority?: string; notes?: string },
): Promise<boolean> {
  try {
    const res = await fetch('/api/bolten', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ opportunityId, ...changes }),
    });
    return res.ok;
  } catch (err) {
    console.error('Bolten: falha ao atualizar lead', err);
    return false;
  }
}

// WhatsApp público de contato da Vertex (Patrick).
export const VERTEX_WHATSAPP = '5542998250506';
export const getVertexWhatsAppLink = (
  message: string = 'Olá! Vim pelo site da Vertex e quero conversar sobre minha empresa.',
) => `https://wa.me/${VERTEX_WHATSAPP}?text=${encodeURIComponent(message)}`;
