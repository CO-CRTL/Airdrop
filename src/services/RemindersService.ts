import AsyncStorage from '@react-native-async-storage/async-storage';
import { Reminder, ReminderStats } from '../types/reminders';

class RemindersService {
  private static instance: RemindersService;
  private readonly KEY_PREFIX = 'reminders_v1';

  public static getInstance(): RemindersService {
    if (!RemindersService.instance) {
      RemindersService.instance = new RemindersService();
    }
    return RemindersService.instance;
  }

  private key(userId: string) {
    return `${this.KEY_PREFIX}_${userId}`;
  }

  public async list(userId: string): Promise<Reminder[]> {
    try {
      const raw = await AsyncStorage.getItem(this.key(userId));
      const parsed: Reminder[] = raw ? JSON.parse(raw) : [];
      // Sort by dueAt (nearest first), fallback to createdAt
      return parsed.sort((a, b) => {
        const aTime = a.dueAt ? new Date(a.dueAt).getTime() : new Date(a.createdAt).getTime();
        const bTime = b.dueAt ? new Date(b.dueAt).getTime() : new Date(b.createdAt).getTime();
        return aTime - bTime;
      });
    } catch {
      return [];
    }
  }

  public async stats(userId: string): Promise<ReminderStats> {
    const all = await this.list(userId);
    const now = Date.now();
    const pending = all.filter(r => r.status === 'pending');
    const due = pending.filter(r => (r.dueAt ? new Date(r.dueAt).getTime() <= now : false));
    return {
      total: all.length,
      pending: pending.length,
      due: due.length,
    };
  }

  public async create(userId: string, input: {
    title: string;
    notes?: string;
    dueAt?: string;
  }): Promise<Reminder> {
    const current = await this.list(userId);
    const reminder: Reminder = {
      id: `rem_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      userId,
      title: input.title,
      notes: input.notes,
      dueAt: input.dueAt,
      createdAt: new Date().toISOString(),
      status: 'pending',
    };
    const updated = [reminder, ...current];
    await AsyncStorage.setItem(this.key(userId), JSON.stringify(updated));
    return reminder;
  }

  public async update(userId: string, reminderId: string, updates: Partial<Omit<Reminder, 'id' | 'userId' | 'createdAt'>>): Promise<Reminder | null> {
    const current = await this.list(userId);
    const updated = current.map(r => r.id === reminderId ? { ...r, ...updates } : r);
    await AsyncStorage.setItem(this.key(userId), JSON.stringify(updated));
    return updated.find(r => r.id === reminderId) || null;
  }

  public async delete(userId: string, reminderId: string): Promise<void> {
    const current = await this.list(userId);
    const updated = current.filter(r => r.id !== reminderId);
    await AsyncStorage.setItem(this.key(userId), JSON.stringify(updated));
  }

  public async clear(userId: string): Promise<void> {
    await AsyncStorage.removeItem(this.key(userId));
  }
}

export default RemindersService;





