// ==================== TYPES ====================

export type ContactStatus =
  | 'Novo'
  | 'Em contato'
  | 'Apresentação'
  | 'Negociação'
  | 'Fechado Ganho'
  | 'Fechado Perdido';

export const ContactStatuses = {
  New: 'Novo',
  InProgress: 'Em contato',
  Presentation: 'Apresentação',
  Negotiation: 'Negociação',
  ClosedWon: 'Fechado Ganho',
  ClosedLost: 'Fechado Perdido',
} as const;

export type Priority = 'Baixa' | 'Média' | 'Alta';

// ==================== INTERFACES ====================

export interface ContactData {
  id: string;
  name: string;
  phone: string;
  email: string;
  company: string;
  service: string;
  message: string;
  has_site: string;
  instagram: string;
  status: ContactStatus;
  priority: Priority;
  notes: string;
  whatsapp_sent: boolean;
  created_at: string;
  bolten_contact_id?: string | null;
  bolten_opportunity_id?: string | null;
  bolten_status?: string | null;
  diagnostic_token?: string | null;
  diagnostic_invite_at?: string | null;
  diagnostic_invite_sent?: boolean;
  diagnostic_invite_sent_at?: string | null;
  diagnostic_completed_at?: string | null;
  notify_status?: 'pending' | 'sent' | 'partial' | 'failed' | null;
  notify_error?: string | null;
  notified_at?: string | null;
}

export interface KanbanCardData {
  id: string;
  contactName: string;
  phone: string;
  email: string;
  service: string;
  priority: Priority;
  notes: string;
  columnId: string;
}

export interface KanbanColumnData {
  id: string;
  title: string;
  status: ContactStatus;
  cards: KanbanCardData[];
}

export interface DashboardMetrics {
  totalLeads: number;
  newToday: number;
  whatsappSent: number;
  conversionRate: number;
}
