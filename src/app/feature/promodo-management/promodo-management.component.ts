import { Component, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

type Session = 'work' | 'shortBreak' | 'longBreak';
type Setting = 'workTime' | 'shortBreak' | 'longBreak' | 'longBreakInterval';

@Component({
  selector: 'app-promodo-management',
  imports: [CommonModule],
  templateUrl: './promodo-management.component.html',
  styleUrl: './promodo-management.component.scss'
})
export class PromodoManagementComponent implements OnDestroy {
  timeLeft = signal(25 * 60);
  isRunning = signal(false);
  currentSession = signal<Session>('work');
  sessionCount = signal(0);
  readonly minutes = signal(0);
  paused = signal(false);
  readonly modes = [
    { key: 'work', name: 'Focus' },
    { key: 'shortBreak', name: 'Short break' },
    { key: 'longBreak', name: 'Long break' }
  ] as const;
  readonly fields = [
    { key: 'workTime', label: 'Focus', max: 120 },
    { key: 'shortBreak', label: 'Short break', max: 120 },
    { key: 'longBreak', label: 'Long break', max: 120 },
    { key: 'longBreakInterval', label: 'Long break every', max: 12 }
  ] as const;
  settings = signal({ workTime: 25, shortBreak: 5, longBreak: 15, longBreakInterval: 4 });
  private timer: ReturnType<typeof setInterval> | null = null;
  private endAt = 0;

  ngOnDestroy(): void { this.clearTimer(); }

  startTimer(): void {
    if (this.isRunning()) return;
    this.endAt = Date.now() + this.timeLeft() * 1000;
    this.paused.set(false);
    this.isRunning.set(true);
    this.timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((this.endAt - Date.now()) / 1000));
      this.timeLeft.set(remaining);
      if (remaining === 0) this.completeSession();
    }, 250);
  }

  pauseTimer(): void {
    this.timeLeft.set(Math.max(0, Math.ceil((this.endAt - Date.now()) / 1000)));
    if (!this.timeLeft()) return this.completeSession();
    this.clearTimer();
    this.paused.set(true);
  }

  resetTimer(): void { this.clearTimer(); this.timeLeft.set(this.duration() * 60); }

  selectSession(session: Session): void {
    this.clearTimer();
    this.currentSession.set(session);
    this.timeLeft.set(this.duration() * 60);
  }

  updateSetting(key: Setting, event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = Number(input.value);
    const previous = this.settings()[key];
    if (!Number.isInteger(value) || value < 1 || value > (key === 'longBreakInterval' ? 12 : 120)) {
      input.value = String(previous);
      return;
    }
    this.settings.update(settings => ({ ...settings, [key]: value }));
    this.resetTimer();
  }

  private clearTimer(): void {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    this.paused.set(false);
    this.isRunning.set(false);
  }

  private completeSession(): void {
    const wasWork = this.currentSession() === 'work';
    if (wasWork) {
      this.minutes.update(value => value + this.duration());
      this.sessionCount.update(count => count + 1);
    }
    const next = wasWork ? (this.sessionCount() % this.settings().longBreakInterval === 0 ? 'longBreak' : 'shortBreak') : 'work';
    this.selectSession(next);
  }

  duration(): number {
    const session = this.currentSession();
    return session === 'work' ? this.settings().workTime : session === 'shortBreak' ? this.settings().shortBreak : this.settings().longBreak;
  }
  progress(): number { return Math.max(0, Math.min(100, (1 - this.timeLeft() / (this.duration() * 60)) * 100)); }
  formatTime(seconds: number): string { return `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`; }
}
