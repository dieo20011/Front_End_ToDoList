import { WorkspaceService, Connection } from './workspace.service';
import { LarkReportComponent } from './lark-report.component';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { Component, inject, signal, computed } from '@angular/core';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { NzInputModule } from 'ng-zorro-antd/input';
import { FormsModule } from '@angular/forms';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { DatePipe, formatDate } from '@angular/common';
import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { AuthApiService } from '../../core/service/auth.service';
import { SHOW_API_ERROR_MESSAGE } from '../../core/interceptor/interceptor';
import { environment } from '../../environments/environment';
import { finalize } from 'rxjs';

interface WorkItem {
  id: number;
  type: 'Task' | 'Bug';
  iteration: string;
  title: string;
  state: string;
  revision: number;
  assignedToOwner: boolean;
  changes: { date: string; state: string; closed: boolean }[];
}
interface Report {
  columns: {state: string; total: number; page: number; pages: number; items: WorkItem[]}[] | null;
  updated: string;
  page: number;
  pageSize: number;
  total: number;
  items: WorkItem[];
  iterations: string[];
  edited: number;
  tasks: number;
  closed: number;
  days: { date: string; tasks: number; bugs: number; count: number }[];
}

@Component({
  selector: 'app-sprint',
  imports: [LarkReportComponent, NzIconModule, DragDropModule, DatePipe, NzInputModule, FormsModule, NzSelectModule, NzDatePickerModule, NzModalModule, NzPaginationModule],
  templateUrl: './sprint.component.html',
  styleUrls: ['./sprint.component.scss', './sprint-views.scss']
})
export class SprintComponent {
  private workspace = inject(WorkspaceService);
  private http = inject(HttpClient);
  private auth = inject(AuthApiService);
  readonly report = signal<Report | null>(null);
  readonly loading = signal(false);
  readonly day = signal('');
  readonly filter = signal('All');
  readonly assignedOnly = signal(true);
  readonly error = signal('');
  readonly account = signal<Connection | null>(null);
  readonly editing = signal(false);
  readonly disconnecting = signal(false);
  readonly filtersOpen = signal(false);
  readonly chartOpen = signal(false);
  readonly projectName = computed(() => this.account()?.projects.find(p => p.id === this.project())?.name);
  readonly project = signal('');
  readonly iteration = signal('');
  name = '';
  pat = '';
  readonly from = signal(this.dateKey(new Date(new Date().getFullYear(), new Date().getMonth(), 1)));
  readonly to = signal(this.dateKey(new Date(new Date().getFullYear(), new Date().getMonth()+1, 0)));
  readonly notice = signal('');
  readonly pending = signal<{ item: WorkItem; state: string } | null>(null);
  readonly startDate = computed(() => new Date(this.from() + 'T00:00:00'));
  readonly endDate = computed(() => new Date(this.to() + 'T00:00:00'));
  dateKey(date: Date) { return formatDate(date, 'yyyy-MM-dd', 'en-US'); }
  readonly invalid = computed(() => this.from() > this.to() || this.from() < "1900-01-01" || this.to() > "9998-12-31");
  readonly stateIcons: Record<string, string> = {
    New: 'plus-circle', Active: 'play-circle', Resolved: 'file-done', Closed: 'check-circle'
  };
  readonly states = Object.keys(this.stateIcons);
  readonly peak = computed(() => Math.max(1, ...(this.report()?.days ?? []).map(d => d.count)));
  readonly view = signal<'list' | 'board' | 'calendar'>('list');
  readonly views = [
    { id: 'list', label: 'Danh sách' }, { id: 'board', label: 'Bảng' }, { id: 'calendar', label: 'Lịch' }
  ] as const;
  readonly columnPages = signal<number[]>([]);
  readonly calendarMonth = signal('');
  readonly calendar = computed(() => {
    const month = this.calendarMonth() || this.from().slice(0,7);
    const first = new Date(month + '-01T00:00:00');
    const days = new Map(this.report()?.days.map(d => [d.date, d]));
    const cells = Array.from({ length: new Date(first.getFullYear(), first.getMonth()+1, 0).getDate() }, (_, i) => {
      const date = month + '-' + String(i+1).padStart(2, '0');
      return {date, activity: days.get(date)};
    });
    return {month, offset: (first.getDay()+6)%7, cells};
  });

  moveMonth(delta: number) {
    const first = new Date(this.calendar().month + '-01T00:00:00');
    first.setMonth(first.getMonth() + delta);
    this.calendarMonth.set(this.dateKey(first).slice(0,7));
  }

  showDay(date: string) {
    this.view.set('list');
    this.day.set(date);
    this.filter.set('All');
    this.assignedOnly.set(false);
    this.requestPage();
  }

  columnPage(index: number, page: number) {
    this.columnPages.set(this.report()?.columns?.map((c,i) => i === index ? page : c.page) ?? []);
    this.load();
  }

  drop(item: WorkItem, state: string) {
    if (item.assignedToOwner && item.state !== state && this.states.includes(state) && !this.loading())
      this.pending.set({item, state});
  }

  readonly pageSize = signal(10);
  readonly page = signal(1);
  readonly offset = computed(() => {
    const data = this.report();
    return data ? (data.page - 1) * data.pageSize : 0;
  });

  requestPage(page = 1) {
    if (this.loading()) return;
    this.columnPages.set([]);
    this.page.set(page);
    this.load();
  }

  private readonly base = environment.API_DOMAIN + '/api/tfs';
  private readonly url = this.base + '/sprint';
  private readonly connectionUrl = this.base + '/connection';

  constructor() { this.connection('get'); }

  connection(method: 'get' | 'put' | 'delete') {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    this.notice.set('');
    this.disconnecting.set(false);
    const body = method === 'put' ? {name: this.name.trim(), pat: this.pat.trim()} : null;
    this.http.request<Connection>(method.toUpperCase(), this.connectionUrl, {
      ...this.options(), body, observe: 'response'
    })
      .subscribe({
        next: ({ status, body: account }) => {
          this.loading.set(false);
          // Only a confirmed absence of a connection should prompt for a PAT.
          const disconnected = status === 204 && method !== 'put';
          if (!disconnected && !account?.hasPat) {
            this.error.set('Chưa xác định được kết nối TFS. Vui lòng thử lại.');
            return;
          }
          this.pat = '';
          this.account.set(account);
          this.name = account?.name ?? '';
          this.editing.set(disconnected);
          this.filtersOpen.set(false);
          this.selectProject(this.workspace.preferred(account));
        },
        error: e => {
          this.loading.set(false);
          if (e.status === 401) this.pat = '';
          this.failure(e);
        }
      });
  }

  selectProject(id: string) {
    this.project.set(id);
    this.workspace.select(id, this.projectName() ?? '');
    this.reset();
    if (id && !this.invalid()) this.load();
  }

  reset() {
    this.calendarMonth.set('');
    this.columnPages.set([]);
    this.page.set(1);
    this.report.set(null);
    this.notice.set('');
    this.day.set('');
    this.iteration.set('');
    this.filter.set('All');
  }

  readonly period = signal('month');
  readonly quarter = computed(() => Math.floor(this.startDate().getMonth() / 3) + 1);

  selectPeriod(mode: string, date = this.startDate(), quarter = this.quarter()) {
    if (this.loading()) return;
    this.period.set(mode);
    if (mode === 'custom') return;
    const first = mode === 'year' ? 0 : mode === 'quarter' ? (quarter - 1) * 3 : date.getMonth();
    const months = mode === 'year' ? 12 : mode === 'quarter' ? 3 : 1;
    this.range(this.dateKey(new Date(date.getFullYear(), first, 1)),
      this.dateKey(new Date(date.getFullYear(), first + months, 0)), mode);
    this.load();
  }

  range(from: string, to: string, mode = 'custom') {
    this.period.set(mode);
    this.from.set(from);
    this.to.set(to);
    this.reset();
  }

  private options() {
    return {
      headers: { Authorization: 'Bearer ' + this.auth.getToken() },
      context: new HttpContext().set(SHOW_API_ERROR_MESSAGE, false)
    };
  }

  private failure(e: HttpErrorResponse) {
    if (e.status === 401 || e.status === 403) this.report.set(null);
    const messages: Record<number, string> = {
      0: 'Không kết nối được với máy chủ. Kiểm tra backend và đường truyền.',
      401: 'Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.',
      403: 'Không có quyền truy cập dự án. Hãy kiểm tra lại kết nối TFS.'
    };
    this.error.set(messages[e.status] ?? e.error?.errorMessage ?? 'Không thể kết nối TFS. Hãy thử lại.');
  }

  update() {
    const change = this.pending();
    if (!change || this.loading()) return;
    this.pending.set(null);
    const { item, state } = change;
    if (!item.assignedToOwner || state === item.state) return;
    this.loading.set(true);
    this.error.set('');
    this.notice.set('');
    this.http.patch<void>(this.url + '/' + item.id + '/state', { state, project: this.project(), revision: item.revision }, this.options())
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.load(true, 'Đã lưu #' + item.id + ' trên TFS · ' + state);
        },
        error: e => { this.loading.set(false); this.failure(e); }
      });
  }

  load(refresh = false, notice = '') {
    if (this.loading() || !this.project() || this.invalid()) return;
    this.loading.set(true);
    this.error.set('');
    this.notice.set(notice);
    const params = {
      board: this.view() === 'board', columnPages: this.columnPages(),
      refresh, project: this.project(), start: this.from(), end: this.to(),
      page: this.page(), pageSize: this.pageSize(), type: this.filter(), assignedOnly: this.assignedOnly(),
      ...(this.iteration() ? { iteration: this.iteration() } : {}),
      ...(this.day() ? { day: this.day() } : {})
    };
    this.http.get<Report>(this.url, { ...this.options(), params }).pipe(finalize(() => this.loading.set(false))).subscribe({
      next: report => {
        this.report.set(report);
        if (refresh) this.filtersOpen.set(false);
        this.page.set(report.page);
        if (!report.iterations.includes(this.iteration())) this.iteration.set('');
      },
      error: e => { this.report.set(null); this.failure(e); }
    });
  }

  activity(item: WorkItem) {
    const change = item.changes.find(c => c.date === this.day());
    return change ? change.state + (change.closed ? ' · Đã đóng' : '') :
      (item.changes.filter(c => c.date >= this.from() && c.date <= this.to()).map(c => c.date.slice(8) + '/' + c.date.slice(5,7) + (this.from().slice(0,4) !== this.to().slice(0,4) ? '/' + c.date.slice(0,4) : '')).join(', ') || 'Không có cập nhật');
  }
}
