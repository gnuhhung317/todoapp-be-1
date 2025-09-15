export interface Reminder {
  id: number;
  taskId: number;
  type: 'relative' | 'absolute';
  offsetMinutes?: number | null; // For relative reminders
  absoluteDateTime?: Date | null; // For absolute reminders
  triggered: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ReminderWithTask extends Reminder {
  task: import('./Task').Task;
}

export interface ReminderCreateData {
  taskId: number;
  type: 'relative' | 'absolute';
  offsetMinutes?: number;
  absoluteDateTime?: Date;
}