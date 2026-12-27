# Fluxo de leads: site → gestão → WhatsApp

## Como funciona

1. O formulário do site posta em `POST /api/lead` (servidor, nada de chave no navegador).
2. O servidor valida nome, WhatsApp, empresa e problema (e-mail, Instagram, frente e "já tem site?" são opcionais), grava em `contacts` no Supabase — a mesma tabela que a visão **Leads do site** do CRM mostra.
3. Se o lead deixou e-mail e o Bolten estiver configurado, cria contato + oportunidade no Bolten e grava os IDs no registro.
4. Avisa **Anderson e Patrick** no WhatsApp via WA-AKG, na hora, com nome, empresa, problema, link `wa.me` do lead e link da gestão.
5. O resultado do aviso fica no contato: `notify_status` = `sent` (os dois), `partial` (um deles), `failed` (nenhum) ou `pending`. Falha de WhatsApp ou do Bolten **não perde o lead**.
6. No CRM, lead com aviso falhado/parcial tem botão **Reenviar aviso** (`POST /api/lead-resend`, exige login). Aviso já entregue aos dois não duplica.

Isso substitui o aviso de leads no Telegram todo dia cedo: depois de validar o WhatsApp em produção, desligar a automação externa que manda o Telegram (ela não vive neste repo).

## Variáveis na Vercel (Production)

| Variável | Para quê |
| --- | --- |
| `SUPABASE_URL` | URL do projeto Supabase (servidor) |
| `SUPABASE_SERVICE_ROLE_KEY` | Gravar/ler leads no servidor. Nunca expor no front |
| `WA_AKG_BASE_URL` | Endereço do painel WA-AKG |
| `WA_AKG_API_KEY` | Chave da API do usuário dono da sessão |
| `WA_AKG_SESSION_ID` | Sessão conectada que envia o aviso |
| `VERTEX_NOTIFY_ANDERSON_WHATSAPP` | WhatsApp do Anderson, só dígitos com DDD (ex.: 5542...) |
| `VERTEX_NOTIFY_PATRICK_WHATSAPP` | WhatsApp do Patrick, só dígitos com DDD |
| `SITE_URL` | URL pública do site (link da gestão no aviso) |
| `BOLTEN_*` | Opcionais, mantêm a sincronização atual |

Depois de criar/alterar variáveis, fazer redeploy para valerem.

## Banco

Aplicar `supabase/migrations/20261227180000_lead_notify_waakg.sql` no Supabase (SQL Editor ou CLI). Ela é idempotente, adiciona as colunas de notificação e torna e-mail/frente opcionais. Sem ela, o lead ainda grava e o aviso ainda sai, mas o status não fica registrado e o reenvio pelo CRM não sabe o que já foi entregue.

## Teste de ponta a ponta (depois do deploy)

1. Enviar o formulário do site com um lead de teste identificado.
2. Conferir o aviso no WhatsApp do Anderson e do Patrick, com link do lead funcionando.
3. Abrir `/crm` → **Leads do site** e conferir o lead com aviso "Enviado".
4. Só então desligar o aviso do Telegram.
