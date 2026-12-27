-- Aviso de lead novo no WhatsApp (WA-AKG) + formulário enxuto.
-- Idempotente: pode rodar mais de uma vez sem erro.

ALTER TABLE public.contacts
  ADD COLUMN IF NOT EXISTS notify_status text,
  ADD COLUMN IF NOT EXISTS notify_error text,
  ADD COLUMN IF NOT EXISTS notified_at timestamptz;

COMMENT ON COLUMN public.contacts.notify_status IS 'Aviso WhatsApp (WA-AKG) p/ Anderson+Patrick: pending|sent|partial|failed.';
COMMENT ON COLUMN public.contacts.notify_error IS 'Último erro do aviso WhatsApp, quando houver.';
COMMENT ON COLUMN public.contacts.notified_at IS 'Quando o aviso WhatsApp foi entregue a pelo menos um destinatário.';

CREATE INDEX IF NOT EXISTS idx_contacts_notify_status
  ON public.contacts (notify_status)
  WHERE notify_status IS NOT NULL AND notify_status <> 'sent';

-- E-mail e frente viraram opcionais no formulário do site.
ALTER TABLE public.contacts ALTER COLUMN email DROP NOT NULL;
ALTER TABLE public.contacts ALTER COLUMN email SET DEFAULT '';
ALTER TABLE public.contacts ALTER COLUMN service DROP NOT NULL;
ALTER TABLE public.contacts ALTER COLUMN service SET DEFAULT '';
UPDATE public.contacts SET email = '' WHERE email IS NULL;
UPDATE public.contacts SET service = '' WHERE service IS NULL;
