export type ReminderStatus = 'pending' | 'done' | 'dismissed';

export interface Reminder {
  id: string;
  userId: string;
  title: string;
  notes?: string;
  dueAt?: string; // ISO string
  createdAt: string; // ISO string
  status: ReminderStatus;
}

export interface ReminderStats {
  total: number;
  pending: number;
  due: number; // dueAt <= now and not done/dismissed
}





