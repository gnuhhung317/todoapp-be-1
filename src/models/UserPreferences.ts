export interface UserPreferences {
  id: number; // Always 1 (singleton)
  theme: 'light' | 'dark' | 'auto';
  defaultProjectId?: number | null;
  notificationsEnabled: boolean;
  aiParsingEnabled: boolean;
  autoCompleteSubtasks: boolean;
  dateFormat: string;
  timeFormat: '12h' | '24h';
  language: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserPreferencesUpdateData extends Partial<Omit<UserPreferences, 'id' | 'createdAt' | 'updatedAt'>> {}