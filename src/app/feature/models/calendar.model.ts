import { ToDoStatus, type CalendarTaskDto } from '../dto/calendar.dto';
import type { WorkItemType } from '../dto/tfs.dto';

export interface IDayListData {
  date: Date;
  isOtherMonth: boolean;
}

export const ToDoList = [
  { value: ToDoStatus.Pending, label: 'Pending' },
  { value: ToDoStatus.InProgress, label: 'In Progress' },
  { value: ToDoStatus.Done, label: 'Done' },
];

export interface TaskDialogData {
  date?: Date;
  userId: string;
  data?: CalendarTaskDto;
}

export type CalendarEvent =
  | { kind: 'personal'; task: CalendarTaskDto }
  | { kind: 'holiday'; title: string }
  | { kind: 'tfs'; type: WorkItemType; title: string; url: string; unscheduled: boolean };
