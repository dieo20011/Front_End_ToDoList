import { Injectable, OnDestroy, signal, inject, DestroyRef, computed } from '@angular/core';
import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthApiService } from '../../core/service/auth.service';
import { SHOW_API_ERROR_MESSAGE, SHOW_LOADING } from '../../core/interceptor/interceptor';
import { environment } from '../../environments/environment';

interface Target { key:string; title:string }
interface Completed { number:number; target:Target|null; minutes:number; finished:number }
interface Snapshot {
  version:number;
  mode:Session;
  settings:Record<Setting,number>;
  target:Target|null;
  serverTime:number;
  endsAt:number|null;
  pausedMs:number|null;
  sessionCount:number;
  minutes:number;
  sessions:Completed[];
}

type Session = 'work' | 'shortBreak' | 'longBreak';
type Setting = 'workTime' | 'shortBreak' | 'longBreak' | 'longBreakInterval';

@Injectable()
export class FocusService implements OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthApiService);
  private readonly destroy = inject(DestroyRef);
  private readonly url = environment.API_DOMAIN + '/api/pomodoro';
  private version = 0;
  readonly busy = signal(false);
  readonly error = signal(false);
  readonly locked = computed(() => this.busy() || this.error());
  readonly target = signal<Target|null>(null);
  readonly sessions = signal<Completed[]>([]);

  timeLeft = signal(25 * 60);
  isRunning = signal(false);
  currentSession = signal<Session>('work');
  sessionCount = signal(0);
  readonly minutes = signal(0);
  paused = signal(false);
  readonly modes = [
    { key: 'work', name: 'Focus', icon: 'aim' },
    { key: 'shortBreak', name: 'Short break', icon: 'coffee' },
    { key: 'longBreak', name: 'Long break', icon: 'hourglass' }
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

  private readonly onVisible = () => {
    if (!document.hidden) this.restore();
  };

  constructor() {
    this.restore();
    document.addEventListener('visibilitychange', this.onVisible);
    window.addEventListener('online', this.onVisible);
  }

  ngOnDestroy(): void {
    this.clearTimer();
    document.removeEventListener('visibilitychange', this.onVisible);
    window.removeEventListener('online', this.onVisible);
  }

  restore(before = 0) {
    if (this.busy()) return;
    this.request(undefined, before);
  }

  private request(command?:object, before = 0) {
    if (this.busy() || (command && this.error())) return;
    this.busy.set(true);
    const options = {
      headers: {Authorization:'Bearer ' + this.auth.getToken()},
      context:new HttpContext().set(SHOW_LOADING,false).set(SHOW_API_ERROR_MESSAGE,false)
    };
    const response = command
      ? this.http.post<Snapshot>(this.url, { ...command, version:this.version }, options)
      : this.http.get<Snapshot>(this.url, { ...options, params:{before} });
    response.pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next:data=>{
        this.busy.set(false);
        if (before && data.version !== this.version) { this.restore(); return; }
        this.error.set(false);
        this.version = data.version;
        this.settings.set(data.settings);
        this.currentSession.set(data.mode);
        this.target.set(data.target);
        this.minutes.set(data.minutes);
        this.sessionCount.set(data.sessionCount);
        this.sessions.set(before ? [...this.sessions(), ...data.sessions] : data.sessions);
        this.clearTimer();
        this.paused.set(data.pausedMs !== null);
        this.isRunning.set(data.endsAt !== null);
        if (data.endsAt !== null) {
          this.endAt = Date.now() + data.endsAt - data.serverTime;
          this.timer = setInterval(() => this.tick(), 250);
          this.tick();
        } else {
          this.timeLeft.set(data.pausedMs === null ? this.duration()*60 : Math.ceil(data.pausedMs/1000));
        }
      },
      error:(err:HttpErrorResponse)=>{
        this.busy.set(false);
        if (command && err.status === 409) { this.restore(); return; }
        this.error.set(true);
      }
    });
  }

  private tick() {
    const remaining = Math.max(0, Math.ceil((this.endAt - Date.now()) / 1000));
    this.timeLeft.set(remaining);
    if (!remaining && !this.busy()) {
      this.clearTimer();
      this.restore();
    }
  }

  loadOlder() {
    const list = this.sessions();
    if (list.length) this.restore(list[list.length-1].number);
  }

  choose(key:string,title:string) {
    this.request({action:'target',target:key ? {key,title} : null});
  }

  startFocus(key:string,title:string) {
    this.request({action:'focus',target:{key,title}});
  }

  startTimer() { this.request({action:this.paused() ? 'resume' : 'start'}); }
  pauseTimer() { this.request({action:'pause'}); }
  resetTimer() { this.request({action:'reset'}); }
  selectSession(mode: Session) { this.request({action:'select',mode}); }

  updateSetting(key: Setting, event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = Number(input.value);
    const previous = this.settings()[key];
    if (!Number.isInteger(value) || value < 1 || value > (key === 'longBreakInterval' ? 12 : 120)) {
      input.value = String(previous);
      return;
    }
    this.request({action:'settings',settings:{...this.settings(), [key]:value}});
  }

  private clearTimer() {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
  }

  duration(): number {
    const session = this.currentSession();
    return session === 'work' ? this.settings().workTime : session === 'shortBreak' ? this.settings().shortBreak : this.settings().longBreak;
  }
  progress(): number { return Math.max(0, Math.min(100, (1 - this.timeLeft() / (this.duration() * 60)) * 100)); }
  formatTime(seconds: number): string { return `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`; }
}
