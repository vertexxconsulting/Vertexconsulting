import { sendWhatsApp, normalizePhone } from './_waakg.js';

// Convite do diagnóstico 20 min após o lead, via WA-AKG.
// Exige CRON_SECRET (Bearer) — sem segredo configurado, não processa nada.
// Agendamento: chamar por cron externo/Vercel Cron a cada 5 min.
const MESSAGE = `Recebemos seu contexto e preparamos uma leitura mais precisa do seu negócio.

Agora responda o diagnóstico com base na realidade de hoje — não no que você gostaria que estivesse acontecendo. No final, você verá a prioridade que mais pode destravar o próximo nível da sua empresa.

Acesse aqui: {link}`;

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Variável ausente: ${name}`);
  return value;
}

async function supabaseRequest(path, options = {}) {
  const url = required('SUPABASE_URL').replace(/\/$/, '');
  const key = required('SUPABASE_SERVICE_ROLE_KEY');
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  if (!response.ok) throw new Error(`Supabase ${response.status}`);
  return response.status === 204 ? null : response.json();
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido' });
  }
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({ error: 'Não autorizado' });
  }

  try {
    const now = new Date().toISOString();
    const contacts = await supabaseRequest(
      `contacts?diagnostic_invite_sent=eq.false&diagnostic_invite_at=lte.${encodeURIComponent(now)}&phone=not.is.null&select=id,name,phone,diagnostic_token&order=diagnostic_invite_at.asc&limit=20`,
    );
    const baseUrl = (process.env.SITE_URL || `https://${req.headers.host}`).replace(/\/$/, '');
    let sent = 0;
    let failed = 0;

    for (const contact of contacts || []) {
      const phone = normalizePhone(contact.phone);
      if (!contact.diagnostic_token || !phone) continue;
      const link = `${baseUrl}/diagnostico?token=${contact.diagnostic_token}`;
      try {
        await sendWhatsApp(phone, MESSAGE.replace('{link}', link));
        await supabaseRequest(`contacts?id=eq.${contact.id}`, {
          method: 'PATCH',
          headers: { Prefer: 'return=minimal' },
          body: JSON.stringify({
            diagnostic_invite_sent: true,
            diagnostic_invite_sent_at: new Date().toISOString(),
          }),
        });
        sent += 1;
      } catch (error) {
        failed += 1;
        console.error('Falha ao enviar convite do diagnóstico', contact.id, error.message);
      }
    }

    return res.status(200).json({ ok: true, scanned: contacts?.length || 0, sent, failed });
  } catch (error) {
    console.error('Worker de convite do diagnóstico falhou', error.message);
    return res.status(500).json({ error: 'Falha ao processar convites' });
  }
}
