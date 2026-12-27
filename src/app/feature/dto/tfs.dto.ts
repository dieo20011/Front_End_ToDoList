export type WorkItemType = 'Task' | 'Bug' | 'Issue';

export interface TfsProjectDto {
  id: string;
  name: string;
}

export interface TfsConnectionDto {
  hasPat: boolean;
  name: string;
  identity: string;
  projects: TfsProjectDto[];
}

export interface SaveConnectionDto {
  name: string;
  pat: string;
}

export interface WorkItemDto {
  id: number;
  title: string;
  type: WorkItemType;
  state: string;
  iteration: string;
}

export interface OpenItemDto extends WorkItemDto {
  priority: string;
  start: string | null;
  end: string | null;
  updated: string;
  parentId: number | null;
  parentType: string;
}

export interface UpdateStateDto {
  addTestAlpha: boolean;
  project: string;
  state: string;
  revision: number;
}
