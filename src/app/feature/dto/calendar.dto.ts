export interface CalendarTaskDto {
  id: string;
  title: string;
  description: string;
  fromDate: string;
  toDate: string;
  isHoliday?: boolean;
  status: ToDoStatus;
  isUrgent?: boolean;
}

export enum ToDoStatus {
  Pending,
  InProgress,
  Done,
  RecurringTask,
}

export interface SaveTaskDto {
  title: string;
  description: string;
  status: number;
  fromDate: string;
  toDate: string;
  userId: string;
  isUrgent: boolean;
}