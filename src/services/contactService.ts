import { supabase } from './supabaseClient';
import { updateBoltenOpportunity } from './boltenService';
import type { ContactData, ContactStatus, Priority, DashboardMetrics } from '../types';

// Lead do site entra pelo servidor (/api/lead): grava em contacts,
// sincroniza Bolten e avisa Anderson + Patrick no WhatsApp via WA-AKG.
export async function createContact(data: {
  name: string;
  email: string;
  phone: string;
  company: string;
  service: string;
  message: string;
  has_site: string;
  instagram: string;
  website?: string;
}): Promise<{ id: string | null; notifyStatus: string | null }> {
  const res = await fetch('/api/lead', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(body?.error || 'Não conseguimos enviar agora. Tente novamente.');
  }
  return { id: body?.id ?? null, notifyStatus: body?.notifyStatus ?? null };
}

// Reenvio do aviso WhatsApp pelo CRM (servidor valida a sessão).
export async function resendLeadNotification(id: string): Promise<{ notifyStatus: string; alreadySent?: boolean }> {
  const { data: { session } } = await supabase.auth.getSession();
  const res = await fetch('/api/lead-resend', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session?.access_token ?? ''}`,
    },
    body: JSON.stringify({ id }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.error || 'Não conseguimos reenviar o aviso.');
  return body;
}

export async function fetchContacts(): Promise<ContactData[]> {
  const { data, error } = await supabase
    .from('contacts')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Erro ao buscar contatos:', error);
    return [];
  }
  return data || [];
}

export async function updateContactStatus(
  id: string,
  status: ContactStatus,
): Promise<void> {
  const { error } = await supabase
    .from('contacts')
    .update({ status })
    .eq('id', id);

  if (error) throw error;

  // Espelha a alteração no funil do Bolten
  const { data } = await supabase
    .from('contacts')
    .select('bolten_opportunity_id')
    .eq('id', id)
    .maybeSingle();

  if (data?.bolten_opportunity_id) {
    void updateBoltenOpportunity(data.bolten_opportunity_id, { status });
  }
}

export async function updateContactPriority(
  id: string,
  priority: Priority,
): Promise<void> {
  const { error } = await supabase
    .from('contacts')
    .update({ priority })
    .eq('id', id);

  if (error) throw error;

  // Espelha a alteração no funil do Bolten
  const { data } = await supabase
    .from('contacts')
    .select('bolten_opportunity_id')
    .eq('id', id)
    .maybeSingle();

  if (data?.bolten_opportunity_id) {
    void updateBoltenOpportunity(data.bolten_opportunity_id, { priority });
  }
}

export async function updateContactNotes(
  id: string,
  notes: string,
): Promise<void> {
  const { error } = await supabase
    .from('contacts')
    .update({ notes })
    .eq('id', id);

  if (error) throw error;

  // Espelha a alteração na Observação do Bolten
  const { data } = await supabase
    .from('contacts')
    .select('bolten_opportunity_id')
    .eq('id', id)
    .maybeSingle();

  if (data?.bolten_opportunity_id) {
    void updateBoltenOpportunity(data.bolten_opportunity_id, { notes });
  }
}

export async function deleteContact(id: string): Promise<void> {
  const { error } = await supabase
    .from('contacts')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  const contacts = await fetchContacts();
  const today = new Date().toISOString().split('T')[0];

  const totalLeads = contacts.length;
  const newToday = contacts.filter(
    (c) => c.created_at?.split('T')[0] === today,
  ).length;
  const whatsappSent = contacts.filter((c) => c.whatsapp_sent).length;
  const closed = contacts.filter((c) => c.status === 'Fechado Ganho').length;
  const conversionRate = totalLeads > 0 ? (closed / totalLeads) * 100 : 0;

  return { totalLeads, newToday, whatsappSent, conversionRate };
}
