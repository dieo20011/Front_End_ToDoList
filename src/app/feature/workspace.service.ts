import { Injectable, inject, signal, computed, DestroyRef } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { AuthApiService } from '../../core/service/auth.service';
import { TokenDecodeService } from '../../core/service/token.service';
import { SHOW_API_ERROR_MESSAGE, SHOW_LOADING } from '../../core/interceptor/interceptor';
import { environment } from '../../environments/environment';
import { CalendarRespone } from './calendar-view/calendar-view.interface';
import { IHoliday } from './holiday/holiday.interface';
import { ApiResponse } from '../../core/models/api/api.model';

export interface OpenItem {
  id:number; title:string; type:string; state:string; iteration:string;
  priority:string; start:string|null; end:string|null; updated:string;
  parentId:number|null; parentType:string;
}
export interface Connection {
  hasPat:boolean; name:string; identity:string; projects:{id:string;name:string}[];
}
export const dateKey = (d: Date) => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
export const tfsUrl = (project:string, id:number) => 'https://tfs.tmtco.dev/TMT01Collection/'+project+'/_workitems/edit/'+id;

@Injectable()
export class WorkspaceService {
  private http = inject(HttpClient);
  private auth = inject(AuthApiService);
  private destroy = inject(DestroyRef);
  private base = environment.API_DOMAIN + '/api';
  readonly user = inject(TokenDecodeService).getTokenDetails(this.auth.getToken());
  readonly personal = signal<CalendarRespone[]>([]);
  readonly holidays = signal<IHoliday[]>([]);
  readonly work = signal<OpenItem[]>([]);
  readonly project = signal('');
  readonly projectName = signal('');
  readonly status = signal<'idle'|'loading'|'ready'|'offline'|'missing'>('idle');
  readonly personalError = signal(false);
  private request?: Subscription;
  private projectKey = 'tfs-project:' + this.user?.userId;

  readonly choices = computed(() => [
    ...this.personal().filter(i => i.status !== 2).map(i => ({key:'personal:'+i.id, title:i.title})),
    ...this.work().map(i => ({key:'tfs:'+this.project()+':'+i.id, title:i.type+' #'+i.id+' · '+i.title}))
  ]);

  private options() {
    return { headers: {Authorization:'Bearer '+this.auth.getToken()},
      context:new HttpContext().set(SHOW_LOADING,false).set(SHOW_API_ERROR_MESSAGE,false) };
  }

  week(start:string, end:string) {
    return this.http.get<{edited:number;closed:number;days:{date:string;count:number}[]}>(
      this.base+'/tfs/sprint',{...this.options(),params:{project:this.project(),start,end,pageSize:1}});
  }

  refreshPersonal() {
    if (!this.user) return;
    this.personalError.set(false);
    this.http.get<ApiResponse<CalendarRespone[]>>(this.base+'/todo/get/'+this.user.userId+'?status=3',this.options())
      .pipe(takeUntilDestroyed(this.destroy)).subscribe({
        next:r=>r.status ? this.personal.set(r.data) : this.personalError.set(true),
        error:()=>this.personalError.set(true)
      });
  }

  refreshHolidays() {
    if (!this.user) return;
    this.http.get<ApiResponse<IHoliday[]>>(this.base+'/holiday/all/'+this.user.userId,this.options())
      .pipe(takeUntilDestroyed(this.destroy)).subscribe({next:r=>{if(r.status)this.holidays.set(r.data)},error:()=>this.holidays.set([])});
  }

  preferred(account:Connection|null) {
    const list = account?.projects ?? [];
    return (list.find(p=>p.id === localStorage.getItem(this.projectKey)) ?? list.find(p=>p.name==='TPOSAPP') ?? list[0])?.id ?? '';
  }

  select(id:string, name:string) {
    this.request?.unsubscribe();
    this.project.set(id);
    this.projectName.set(name);
    if (id) localStorage.setItem(this.projectKey,id);
    else localStorage.removeItem(this.projectKey);
    this.work.set([]);
    this.status.set(id ? 'idle' : 'missing');
  }

  refresh() {
    this.request?.unsubscribe();
    this.status.set('loading');
    this.request = this.http.get<Connection|null>(this.base+'/tfs/connection',this.options())
      .pipe(takeUntilDestroyed(this.destroy)).subscribe({
        next:account=>{
          const id = this.preferred(account);
          this.select(id,account?.projects.find(p=>p.id===id)?.name ?? '');
          if (id) this.loadWork();
        },
        error:()=>{ this.work.set([]);this.status.set('offline'); }
      });
  }

  loadWork() {
    this.request?.unsubscribe();
    this.status.set('loading');
    this.request = this.http.get<OpenItem[]>(this.base+'/tfs/work',{...this.options(),params:{project:this.project()}})
      .pipe(takeUntilDestroyed(this.destroy)).subscribe({
        next:rows=>{this.work.set(rows);this.status.set('ready')},
        error:()=>{this.work.set([]);this.status.set('offline')}
      });
  }
}
