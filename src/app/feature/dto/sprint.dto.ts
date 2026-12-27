import type { WorkItemDto } from './tfs.dto';

export interface SprintChangeDto {
  date: string;
  state: string;
  closed: boolean;
}

export interface SprintItemDto extends WorkItemDto {
  startedOn: string | null;
  closedOn: string | null;
  tags: string[];
  revision: number;
  assignedToOwner: boolean;
  changes: SprintChangeDto[];
}

export interface SprintColumnDto {
  state: string;
  total: number;
  page: number;
  pages: number;
  items: SprintItemDto[];
}

export interface SprintDayDto {
  date: string;
  issues: number;
  tasks: number;
  bugs: number;
  count: number;
}

export interface SprintReportDto {
  columns: SprintColumnDto[] | null;
  updated: string;
  page: number;
  pageSize: number;
  total: number;
  items: SprintItemDto[];
  iterations: string[];
  edited: number;
  issues: number;
  tasks: number;
  closed: number;
  days: SprintDayDto[];
}

export type SprintSummaryDto = Pick<SprintReportDto, 'edited' | 'closed' | 'days'>;

export type SprintQueryDto = {
  board: boolean;
  columnPages: number[];
  refresh: boolean;
  project: string;
  start: string;
  end: string;
  page: number;
  pageSize: number;
  type: string;
  assignedOnly: boolean;
  iteration?: string;
  day?: string;
};

export interface SprintDetailsDto {
  assignedTo: string | null;
  createdBy: string | null;
  created: string | null;
  updated: string | null;
  area: string | null;
  priority: string | null;
  severity: string | null;
  parent: string | null;
  description: string | null;
  repro: string | null;
  acceptance: string | null;
}
