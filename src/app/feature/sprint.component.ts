import { Component, inject, signal, computed } from '@angular/core';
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
interface Connection { name: string; identity: string; projects: {id: string; name: string}[] }
interface Report { start: string; end: string; updated: string; items: WorkItem[] }

@Component({
  selector: 'app-sprint',
  imports: [DatePipe, NzInputModule, FormsModule, NzSelectModule, NzDatePickerModule, NzModalModule],
  templateUrl: './sprint.component.html',
  styleUrl: './sprint.component.scss'
})
export class SprintComponent {
  private http = inject(HttpClient);
  private auth = inject(AuthApiService);
  readonly report = signal<Report | null>(null);
  readonly loading = signal(false);
  readonly day = signal('');
  readonly filter = signal('All');
  readonly error = signal('');
  readonly account = signal<Connection | null>(null);
  readonly editing = signal(false);
  readonly disconnecting = signal(false);
  readonly project = signal('');
  readonly iteration = signal('');
  readonly iterations = computed(() => [...new Set(this.report()?.items.map(i => i.iteration))].sort());
  readonly items = computed(() => this.report()?.items.filter(i => !this.iteration() || i.iteration === this.iteration()) ?? []);
  name = '';
  pat = '';
  readonly from = signal(this.dateKey(new Date(new Date().getFullYear(), new Date().getMonth(), 1)));
  readonly to = signal(this.dateKey(new Date(new Date().getFullYear(), new Date().getMonth()+1, 0)));
  readonly notice = signal('');
  readonly pending = signal<{ item: WorkItem; state: string } | null>(null);
  readonly startDate = computed(() => new Date(this.from() + 'T00:00:00'));
  readonly endDate = computed(() => new Date(this.to() + 'T00:00:00'));
  dateKey(date: Date) { return formatDate(date, 'yyyy-MM-dd', 'en-US'); }
  readonly invalid = computed(() => this.from() > this.to() || Date.parse(this.to()) - Date.parse(this.from()) >= 92 * 86400000);
  readonly states = ['New', 'Active', 'Resolved', 'Closed'];
  readonly edited = computed(() => this.items().filter(i => i.changes.length));
  readonly tasks = computed(() => this.edited().filter(item => item.type === 'Task').length);
  readonly closed = computed(() => this.edited().filter(item => ['Closed', 'Done'].includes(item.state)).length);
  readonly days = computed(() => {
    const data = this.report();
    if (!data) return [];
    const days = [];
    for (let t = Date.parse(this.from()); t <= Date.parse(this.to()); t += 86400000) {
      const date = new Date(t).toISOString().slice(0,10);
      const items = this.edited().filter(i => i.changes.some(c => c.date === date));
      const tasks = items.filter(i => i.type === 'Task').length;
      days.push({date, tasks, bugs: items.length - tasks, count: items.length});
    }
    return days;
  });
  readonly peak = computed(() => Math.max(1,...this.days().map(d => d.count)));
  readonly rows = computed(() => this.items().filter(item =>
    (this.filter() === 'All' || item.type === this.filter()) &&
    (!this.day() || item.changes.some(c => c.date === this.day()))));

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
    this.pat = '';
    this.http.request<Connection | null>(method.toUpperCase(), this.connectionUrl, { ...this.options(), body })
      .subscribe({
        next: account => {
          this.loading.set(false);
          this.account.set(account);
          this.name = account?.name ?? '';
          this.editing.set(!account);
          this.selectProject(account?.projects.find(p => p.name === 'TPOSAPP')?.id ?? account?.projects[0]?.id ?? '');
        },
        error: e => {
          this.loading.set(false);
          if (!this.account()) this.editing.set(true);
          this.failure(e);
        }
      });
  }

  selectProject(id: string) {
    this.project.set(id);
    this.reset();
    if (id && !this.invalid()) this.load();
  }

  reset() {
    this.report.set(null);
    this.notice.set('');
    this.day.set('');
    this.iteration.set('');
    this.filter.set('All');
  }

  month(date: Date) {
    this.range(this.dateKey(new Date(date.getFullYear(),date.getMonth(),1)),
      this.dateKey(new Date(date.getFullYear(),date.getMonth()+1,0)));
    this.load();
  }

  range(from: string, to: string) {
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
    this.http.get<Report>(this.url, { ...this.options(), params: { refresh, project: this.project(), start: this.from(), end: this.to() } }).pipe(finalize(() => this.loading.set(false))).subscribe({
      next: report => {
        this.report.set(report);
        if (!this.iterations().includes(this.iteration())) this.iteration.set('');
      },
      error: e => this.failure(e)
    });
  }

  activity(item: WorkItem) {
    const change = item.changes.find(c => c.date === this.day());
    return change ? change.state + (change.closed ? ' · Đã đóng' : '') :
      (item.changes.filter(c => c.date >= this.from() && c.date <= this.to()).map(c => c.date.slice(8) + '/' + c.date.slice(5,7)).join(', ') || 'Không có cập nhật');
  }
}
