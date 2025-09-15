export interface Reminder {
    id: number;
    taskId: number;
    type: 'relative' | 'absolute';
    offsetMinutes?: number | null;
    absoluteDateTime?: Date | null;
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
//# sourceMappingURL=Reminder.d.ts.map