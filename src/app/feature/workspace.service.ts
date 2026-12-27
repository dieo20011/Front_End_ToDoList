import type { OpenItemDto, TfsConnectionDto } from './dto/tfs.dto';
import type { SprintSummaryDto } from './dto/sprint.dto';
import type { LeaveDto, LeaveRequestDto } from './dto/leave.dto';
import { Injectable, inject, signal, computed, DestroyRef } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { AuthApiService } from '../../core/service/auth.service';
import { TokenDecodeService } from '../../core/service/token.service';
import { SHOW_API_ERROR_MESSAGE, SHOW_LOADING } from '../../core/interceptor/interceptor';
import { environment } from '../../environments/environment';
import type { CalendarTaskDto } from './dto/calendar.dto';
import type { HolidayDto } from './dto/holiday.dto';
import { ApiResponse } from '../../core/models/api/api.model';

export const dateKey = (d: Date) => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
export const tfsUrl = (project:string, id:number) => 'https://tfs.tmtco.dev/TMT01Collection/'+project+'/_workitems/edit/'+id;

@Injectable()
export class WorkspaceService {
  private http = inject(HttpClient);
  private auth = inject(AuthApiService);
  private destroy = inject(DestroyRef);
  private base = environment.API_DOMAIN + '/api';
  readonly user = inject(TokenDecodeService).getTokenDetails(this.auth.getToken());
  readonly personal = signal<CalendarTaskDto[]>([]);
  readonly holidays = signal<HolidayDto[]>([]);
  readonly work = signal<OpenItemDto[]>([]);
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

  readonly leaves = signal<LeaveDto[]>([]);
  readonly leaveError = signal('');
  readonly saving = signal(false);
  constructor(){ this.refreshLeave(); }
  refreshLeave(){
    this.http.get<LeaveDto[]>(this.base+'/leave',this.options()).pipe(takeUntilDestroyed(this.destroy))
      .subscribe({next:rows=>{this.leaves.set(rows);this.leaveError.set('')},error:()=>this.leaveError.set('Không tải được lịch nghỉ phép.')});
  }
  changeLeave(start:string,end:string,kind:string,id=''){
    if(this.saving() || (id && !confirm('Hủy lịch nghỉ này?'))) return;
    this.saving.set(true);
    const url=this.base+'/leave';
    const request=id ? this.http.delete(url+'/'+id,this.options()) : this.http.post(url,{start,end,kind} satisfies LeaveRequestDto,this.options());
    request.pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next:()=>{this.saving.set(false);this.refreshLeave()},
      error:e=>{this.saving.set(false);this.leaveError.set(e.status===409?'Khoảng ngày đã có lịch nghỉ.':'Không lưu được lịch nghỉ.')}
    });
  }

  private options() {
    return { headers: {Authorization:'Bearer '+this.auth.getToken()},
      context:new HttpContext().set(SHOW_LOADING,false).set(SHOW_API_ERROR_MESSAGE,false) };
  }

  week(start:string, end:string) {
    return this.http.get<SprintSummaryDto>(
      this.base+'/tfs/sprint',{...this.options(),params:{project:this.project(),start,end,pageSize:1}});
  }

  refreshPersonal() {
    if (!this.user) return;
    this.personalError.set(false);
    this.http.get<ApiResponse<CalendarTaskDto[]>>(this.base+'/todo/get/'+this.user.userId+'?status=3',this.options())
      .pipe(takeUntilDestroyed(this.destroy)).subscribe({
        next:r=>r.status ? this.personal.set(r.data) : this.personalError.set(true),
        error:()=>this.personalError.set(true)
      });
  }

  refreshHolidays() {
    if (!this.user) return;
    this.http.get<ApiResponse<HolidayDto[]>>(this.base+'/holiday/all/'+this.user.userId,this.options())
      .pipe(takeUntilDestroyed(this.destroy)).subscribe({next:r=>{if(r.status)this.holidays.set(r.data)},error:()=>this.holidays.set([])});
  }

  preferred(account:TfsConnectionDto|null) {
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
    this.request = this.http.get<TfsConnectionDto|null>(this.base+'/tfs/connection',this.options())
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
    this.request = this.http.get<OpenItemDto[]>(this.base+'/tfs/work',{...this.options(),params:{project:this.project()}})
      .pipe(takeUntilDestroyed(this.destroy)).subscribe({
        next:rows=>{this.work.set(rows);this.status.set('ready')},
        error:()=>{this.work.set([]);this.status.set('offline')}
      });
  }
}
