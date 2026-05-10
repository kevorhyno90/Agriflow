export type TaskStatus = 'pending' | 'in-progress' | 'completed';
export type Priority = 'low' | 'medium' | 'high';
export type Category = 'crops' | 'livestock' | 'machinery' | 'general';

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  category: Category;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleItem {
  id: string;
  dayOfWeek: string;
  timeOfDay: string;
  activity: string;
  location: string;
  isRecurring: boolean;
}

export interface Reminder {
  id: string;
  text: string;
  time: string;
  isRead: boolean;
  relatedTaskId?: string;
}
