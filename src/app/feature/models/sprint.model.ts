import type { SprintItemDto } from '../dto/sprint.dto';

export type SprintView = 'list' | 'board' | 'calendar';

export interface PendingStateChange {
  item: SprintItemDto;
  state: string;
  alphaTag: 'available' | 'required' | 'existing' | null;
  addTestAlpha: boolean;
}
