import { WeatherComponent } from './weather/weather.component';
import type { SprintSummaryDto } from './dto/sprint.dto';
import { vietnam } from './vietnam';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { dateKey, WorkspaceService } from './workspace.service';
import { FocusService } from './focus.service';

@Component({
  selector:'app-overview',
  imports:[WeatherComponent, RouterLink, DatePipe, NzIconModule],
  templateUrl:'./overview.component.html',
  styleUrl:'./overview.component.scss'
})
export class OverviewComponent {
  readonly space = inject(WorkspaceService);
  readonly focus = inject(FocusService);
  private router = inject(Router);
  readonly today = dateKey(new Date());
  readonly tasks = computed(() => this.space.personal().filter(t =>
    t.fromDate.slice(0,10) <= this.today && (t.toDate || t.fromDate).slice(0,10) >= this.today));
  readonly done = computed(() => this.tasks().filter(t=>t.status===2).length);
  readonly bugs = computed(() => this.space.work().filter(t=>t.type==='Bug').length);
  readonly week = signal<SprintSummaryDto|null>(null);
  readonly weekError = signal(false);
  readonly peak = computed(()=>Math.max(1,...(this.week()?.days.map(d=>d.count) ?? [])));
  readonly nextHoliday = computed(() => {
    const today = new Date(this.today+'T00:00:00');
    return this.space.holidays().flatMap(h=>{
      const d = new Date(h.fromDate.slice(0,10)+'T00:00:00');
      if (isNaN(+d)) return [];
      if (d < today && (h.isAnnualHoliday || h.isRecurring)) {
        const step = h.isAnnualHoliday ? 12 : 1;
        const day = d.getDate();
        d.setDate(1);
        if (h.isAnnualHoliday) d.setFullYear(today.getFullYear());
        else d.setFullYear(today.getFullYear(),today.getMonth());
        while (new Date(d.getFullYear(),d.getMonth(),day) < today ||
               new Date(d.getFullYear(),d.getMonth(),day).getDate() !== day) d.setMonth(d.getMonth()+step);
        d.setDate(day);
      }
      return d < today ? [] : [{date:dateKey(d),name:h.name}];
    }).concat([...vietnam(today.getFullYear()),...vietnam(today.getFullYear()+1)].filter(h=>h.date>=this.today)).sort((a,b)=>a.date.localeCompare(b.date))[0];
  });

  constructor() {
    this.space.refreshPersonal();
    this.space.refreshHolidays();
    this.space.refresh();
    effect(cleanup=>{
      if(this.space.status()!=='ready') return;
      const start=new Date();
      start.setDate(start.getDate()-6);
      const sub=this.space.week(dateKey(start),this.today).subscribe({
        next:r=>this.week.set(r), error:()=>this.weekError.set(true)
      });
      cleanup(()=>sub.unsubscribe());
    });
  }

  start(key:string,title:string) {
    if (!this.focus.isRunning() && !this.focus.paused()) {
      this.focus.startFocus(key,title);
    }
    this.router.navigateByUrl('/dashboard/pomodoro');
  }
}