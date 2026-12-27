export type SessionMode = 'work' | 'shortBreak' | 'longBreak';

export interface PomodoroSettingsDto {
  workTime: number;
  shortBreak: number;
  longBreak: number;
  longBreakInterval: number;
}

export interface FocusTargetDto {
  key: string;
  title: string;
}

export interface CompletedFocusDto {
  number: number;
  target: FocusTargetDto | null;
  minutes: number;
  finished: number;
}

export interface PomodoroSnapshotDto {
  version: number;
  mode: SessionMode;
  settings: PomodoroSettingsDto;
  target: FocusTargetDto | null;
  serverTime: number;
  endsAt: number | null;
  pausedMs: number | null;
  sessionCount: number;
  minutes: number;
  sessions: CompletedFocusDto[];
}

export type PomodoroCommand =
  | { action: 'start' | 'pause' | 'resume' | 'reset' }
  | { action: 'focus'; target: FocusTargetDto }
  | { action: 'target'; target: FocusTargetDto | null }
  | { action: 'select'; mode: SessionMode }
  | { action: 'settings'; settings: PomodoroSettingsDto };
