import type { TokenDetails } from '../../../core/models/token.model';
import { vietnam } from '../vietnam';
import { WorkspaceService, dateKey, tfsUrl } from '../workspace.service';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ToDoStatus, type CalendarTaskDto } from '../dto/calendar.dto';
import { ToDoList, type CalendarEvent, type IDayListData } from '../models/calendar.model';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { CalendarViewApiService } from './calendar-view.service';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { TodoAddTaskComponent } from './todo-add-task/todo-add-task.component';
import { PopUpConfirmComponent } from '../../../shared/ui/pop-up-confirm/pop-up-confirm.component';
import { TokenDecodeService } from '../../../core/service/token.service';
import { AuthApiService } from '../../../core/service/auth.service';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzTableModule } from 'ng-zorro-antd/table';
import { ReadMoreComponent } from "../../../shared/ui/read-more/read-more.component";
import type { HolidayDto } from '../dto/holiday.dto';
import { HolidayService } from '../holiday/holiday.service';
@Component({
  selector: 'app-calendar-view',
  imports: [
    RouterLink, CommonModule,
    NzIconModule,
    NzButtonModule,
    NzModalModule,
    NzSelectModule,
    ReactiveFormsModule,
    NzFormModule,
    FormsModule,
    NzTableModule,
    ReadMoreComponent
],
  providers: [CalendarViewApiService, HolidayService],
  templateUrl: './calendar-view.component.html',
  styleUrl: './calendar-view.component.scss',
})
export class CalendarViewComponent implements OnInit {
  readonly space = inject(WorkspaceService);
  readonly national = new Map<number,ReturnType<typeof vietnam>>();
  showTfs = true;
  readonly tfsUrl = tfsUrl;
  get tfsItems() {
    if (!this.showTfs) return [];
    return this.space.work().filter(t=>this.statusToDo === 3 ||
      (t.state === 'New' ? 0 : 1) === this.statusToDo);
  }

  dataSource: CalendarTaskDto[] = [];
  tokenDetails: TokenDetails | null = null;
  currentDate: Date = new Date();
  weeks: string[] = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ];
  days: IDayListData[] = [];
  viewCalendarType = 3;
  monthTitle: string = '';
  today = new Date();
  ToDoStatus = ToDoStatus;
  toDoStatusList = ToDoList;
  holidayData: HolidayDto[] = [];
  statusToDo: number = 3;
  ToDoStatusList = [
    { value: 3, label: 'All statuses' },
    { value: 0, label: 'Pending' },
    { value: 1, label: 'In progress' },
    { value: 2, label: 'Completed' },
  ];
  constructor(
    private readonly _calendarSvc: CalendarViewApiService,
    private readonly _holidaySvc: HolidayService,
    private readonly _notification: NzNotificationService,
    private readonly _authSvc: AuthApiService,
    private readonly _tokenSvc: TokenDecodeService,
    private readonly _nzModalSvc: NzModalService
  ) {}
  ngOnInit(): void {
    this.space.refresh();
    this.generateCalendar(this.today);
    this.getAllToDoListData();
  }

  getAllToDoListData() {
    this.tokenDetails = this._tokenSvc.getTokenDetails(
      this._authSvc.getToken()
    );
    if (this.tokenDetails?.userId) {
      this._calendarSvc
        .getAllToDoListData(this.tokenDetails?.userId, this.statusToDo)
        .subscribe((resp) => {
          if (resp.status) {
            // Sort the entire data source by priority
            this.dataSource = this.sortEventsByPriority(resp.data);
          }
        });
      this._calendarSvc.getHolidayData(this.tokenDetails?.userId).subscribe((resp) => {
        if (resp.status) {
          this.holidayData = resp.data;
        }
      });
    }
  }

  adjustWeekdayIndex(weekday: number): number {
    return (weekday + 6) % 7;
  }
  generateCalendar(currentDate: Date) {
    const months = [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ];

    const firstDayOfMonth = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      1
    );
    const lastDayOfMonth = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth() + 1,
      0
    );
    const daysInMonth = lastDayOfMonth.getDate();

    this.days = [];

    // Get the weekday index of the first day of the month
    const firstDayWeekIndex = this.adjustWeekdayIndex(firstDayOfMonth.getDay());

    // Add days from the previous month
    for (let i = firstDayWeekIndex; i > 0; i--) {
      const day = new Date(firstDayOfMonth);
      day.setDate(day.getDate() - i);
      this.days.push({ date: day, isOtherMonth: true });
    }

    // Add days in the current month
    for (let i = 1; i <= daysInMonth; i++) {
      const day = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth(),
        i
      );
      this.days.push({ date: day, isOtherMonth: false });
    }

    // Add days from next month
    const remainingDays = (7 - this.days.length % 7) % 7;
    for (let i = 1; i <= remainingDays; i++) {
      const day = new Date(lastDayOfMonth);
      day.setDate(day.getDate() + i);
      this.days.push({ date: day, isOtherMonth: true });
    }

    // Update monthTitle
    const monthName = months[currentDate.getMonth()];
    this.monthTitle = `${monthName} ${currentDate.getFullYear()}`;
  }

  goToday() {
    this.currentDate = new Date();
    this.today = this.currentDate;
    this.generateCalendar(this.currentDate);
  }

  //Change Type both 'Week' and 'Month'
  changeDate(action: 'increase' | 'decrease') {
    if (this.viewCalendarType === 2) {
      this.changeWeek(action);
    } else if (this.viewCalendarType === 3) {
      this.changeMonth(action);
    }
  }
  //View calendar with Type = 'Week'
  changeWeek(action: 'increase' | 'decrease') {
    const newDate = new Date(this.currentDate);
    if (action === 'increase') {
      newDate.setDate(newDate.getDate() + 7);
    } else {
      newDate.setDate(newDate.getDate() - 7);
    }
    this.currentDate = newDate;
    this.generateCalendar(this.currentDate);
  }

  //View calendar with Type = 'Month'
  changeMonth(action: 'increase' | 'decrease') {
    const newDate = new Date(this.currentDate);
    newDate.setDate(1);
    if (action === 'increase') {
      newDate.setMonth(newDate.getMonth() + 1);
    } else {
      newDate.setMonth(newDate.getMonth() - 1);
    }
    this.currentDate = newDate;
    this.days = [];
    this.generateCalendar(this.currentDate);
  }


  getEventsForDay(date: Date): CalendarEvent[] {
    const normalizedDate = new Date(date);
    normalizedDate.setHours(0, 0, 0, 0);

    const dayOfMonth = normalizedDate.getDate();
    const month = normalizedDate.getMonth();
    const year = normalizedDate.getFullYear();

    // 1. Check for events from API
    const events = this.dataSource.filter((event) => {
      const eventFromDate = new Date(event.fromDate);
      const eventToDate = new Date(event.toDate);

      const localFromDate = new Date(
        eventFromDate.getTime() + eventFromDate.getTimezoneOffset() * 60000
      );
      const localToDate = new Date(
        eventToDate.getTime() + eventToDate.getTimezoneOffset() * 60000
      );

      return localFromDate <= normalizedDate && localToDate >= normalizedDate;
    });

    const holidays = this.holidayData.filter(holiday => {
      const start = new Date(holiday.fromDate);
      start.setHours(0, 0, 0, 0);
      if (!holiday.isRecurring && !holiday.isAnnualHoliday) {
        const end = new Date(holiday.toDate || holiday.fromDate);
        end.setHours(0, 0, 0, 0);
        return start <= normalizedDate && normalizedDate <= end;
      }
      if (holiday.isAnnualHoliday) {
        return this.isHolidayMatch(holiday, dayOfMonth, month, year,
          start.getDate(), start.getMonth(), start.getFullYear());
      }
      if (this.adjustWeekdayIndex(start.getDay()) >= 5) return false;
      const matches = this.isHolidayMatch(holiday, dayOfMonth, month, year,
        start.getDate(), start.getMonth(), start.getFullYear());
      return matches ? this.adjustWeekdayIndex(normalizedDate.getDay()) < 5
        : this.isAdjustedMondayForRecurring(normalizedDate, holiday);
    });

    const key = dateKey(date);
    const tfs = this.tfsItems.filter(t => (t.start ?? t.end ?? t.updated) <= key &&
      (t.end ?? t.start ?? t.updated) >= key).map(t => ({
        kind:"tfs" as const, type:t.type, title:t.type+' #'+t.id+' · '+t.title,
        url:tfsUrl(this.space.project(),t.id), unscheduled: !t.start && !t.end
      }));
    if(!this.national.has(year)) this.national.set(year,vietnam(year));
    const daysOff = [
      ...this.national.get(year)!.filter(h=>h.date===key && !holidays.some(x=>x.name===h.name)).map(h=>h.name),
      ...this.space.leaves().filter(l=>l.start<=key && key<=l.end).map(l=>l.kind)
    ];
    return [
      ...daysOff.map<CalendarEvent>(title => ({kind: 'holiday', title})),
      ...events.map<CalendarEvent>(task => ({kind: 'personal', task})),
      ...tfs,
      ...holidays.map<CalendarEvent>(item => ({kind: 'holiday', title: item.name}))
    ];
  }

  get weekDays() {
    const start = this.days.findIndex(day => day.date.toDateString() === this.currentDate.toDateString());
    const monday = start - start % 7;
    return this.days.slice(monday, monday + 7);
  }

  openAddTask(date = new Date()) {
    const modalRef = this._nzModalSvc.create({
      nzContent: TodoAddTaskComponent,
      nzClassName: 'spring-dialog',
      nzWidth: 560,
      nzData: { date, userId: this.tokenDetails?.userId },
      nzMaskClosable: false,
      nzFooter: null,
    });
    modalRef.afterClose.subscribe((reload: boolean) => {
      if (!reload) return;
      this._notification.success('Task created successfully', '');
      this.getAllToDoListData();
    });
  }

  openEditTask(data: CalendarTaskDto) {
    const modalRef = this._nzModalSvc.create({
      nzContent: TodoAddTaskComponent,
      nzClassName: 'spring-dialog',
      nzWidth: 560,
      nzData: { data: data, userId: this.tokenDetails?.userId },
      nzMaskClosable: false,
      nzFooter: null,
    });
    modalRef.afterClose.subscribe((reload: boolean) => {
      if (!reload) return;
      this._notification.success('Task updated successfully', '');
      this.getAllToDoListData();
    });
  }

  deleteTask(id: string, event: Event) {
    event.stopPropagation();
    const modalRef = this._nzModalSvc.create({
      nzContent: PopUpConfirmComponent,
      nzWidth: 320,
      nzData: { title: `Are you sure you want to delete?` },
      nzFooter: null,
    });
    modalRef.componentInstance!.clickSubmit.subscribe(() => {
      this._calendarSvc.deleteTask((id)).subscribe((resp) => {
        if (resp.status) {
          modalRef.destroy();
          this._notification.success('Task deleted successfully', '');
          this.getAllToDoListData();
        }
      });
    });
  }

  public getStatusTask(number: ToDoStatus) {
    return this.toDoStatusList.find((item) => item.value === number)?.label;
  }

  public click(event: Event) {
    event.stopPropagation();
  }

  /**
   * Sort events by priority: Urgent tasks first, then by status, then by title
   */
  private sortEventsByPriority(events: CalendarTaskDto[]): CalendarTaskDto[] {
    if (!events || events.length === 0) {
      return events;
    }

    return [...events].sort((a, b) => {
      // First priority: isUrgent (urgent tasks come first)
      if (a.isUrgent && !b.isUrgent) return -1;
      if (!a.isUrgent && b.isUrgent) return 1;
      
      // Second priority: status (Pending > InProgress > Done > RecurringTask)
      if (a.status !== b.status) {
        const statusPriority = { 
          [ToDoStatus.Pending]: 0, 
          [ToDoStatus.InProgress]: 1, 
          [ToDoStatus.Done]: 2,
          [ToDoStatus.RecurringTask]: 3
        };
        return statusPriority[a.status] - statusPriority[b.status];
      }
      
      // Third priority: title alphabetically
      return a.title.localeCompare(b.title);
    });
  }

  /**
   * Check for weekend dates carried to Monday
   */
  private isAdjustedMondayForRecurring(currentDate: Date, holiday: HolidayDto): boolean {
    const holidayDate = new Date(holiday.fromDate);
    holidayDate.setHours(0, 0, 0, 0);

    const holidayDayOfMonth = holidayDate.getDate();
    const holidayMonth = holidayDate.getMonth();
    const holidayYear = holidayDate.getFullYear();

    const currentDayOfMonth = currentDate.getDate();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();
    const currentDayOfWeek = this.adjustWeekdayIndex(currentDate.getDay());

    // Only check if current date is a Monday
    if (currentDayOfWeek !== 0) {
      return false;
    }

    // Check if current Monday is 1-2 days after a weekend recurring task
    const saturdayBefore = new Date(currentDate);
    saturdayBefore.setDate(currentDate.getDate() - 2);
    
    const sundayBefore = new Date(currentDate);
    sundayBefore.setDate(currentDate.getDate() - 1);

    // Check if Saturday or Sunday before would have been a recurring task match
    const isSaturdayMatch = this.isRecurringTaskMatch(saturdayBefore, holiday, holidayDayOfMonth, holidayMonth, holidayYear);
    const isSundayMatch = this.isRecurringTaskMatch(sundayBefore, holiday, holidayDayOfMonth, holidayMonth, holidayYear);

    return isSaturdayMatch || isSundayMatch;
  }

  /**
   * Check if a date matches the recurring pattern (without weekend adjustment)
   */
  private isRecurringTaskMatch(
    date: Date, 
    holiday: HolidayDto,
    holidayDayOfMonth: number, 
    holidayMonth: number, 
    holidayYear: number
  ): boolean {
    const dayOfMonth = date.getDate();
    const month = date.getMonth();
    const year = date.getFullYear();

    return this.isHolidayMatch(holiday, dayOfMonth, month, year, holidayDayOfMonth, holidayMonth, holidayYear);
  }

  /**
   * Check if a holiday matches the given date based on recurring patterns
   */
  private isHolidayMatch(
    holiday: HolidayDto,
    dayOfMonth: number, 
    month: number, 
    year: number,
    holidayDayOfMonth: number, 
    holidayMonth: number, 
    holidayYear: number
  ): boolean {
    const currentDate = new Date(year, month, dayOfMonth);
    const holidayStartDate = new Date(holidayYear, holidayMonth, holidayDayOfMonth);

    if (!holiday.isRecurring && !holiday.isAnnualHoliday) {
      // One-time holiday: exact date match only
      return holidayDayOfMonth === dayOfMonth && 
             holidayMonth === month && 
             holidayYear === year;
    }

    // Annual or recurring: must be on or after the original date
    if (currentDate < holidayStartDate) {
      return false;
    }

    if (holiday.isAnnualHoliday) {
      // Annual holiday: same day + same month, any year from start date
      return holidayDayOfMonth === dayOfMonth && holidayMonth === month;
    }

    // Monthly recurring only: same day of month from start date onwards
    return holidayDayOfMonth === dayOfMonth;
  }
}
