import type { CalendarTaskDto } from '../dto/calendar.dto';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ApiResponse } from '../../../core/models/api/api.model';
import { environment } from '../../../environments/environment';
import type { HolidayDto } from '../dto/holiday.dto';

@Injectable()
export class CalendarViewApiService {
  private readonly _base = environment.API_DOMAIN;
  constructor(private readonly _http: HttpClient) {}

  public getAllToDoListData(id: string, status: number) {
    return this._http.get<ApiResponse<CalendarTaskDto[]>>(this._base + '/api/todo/get/' + id + '?status=' + status);
  }

  public deleteTask(id: string) {
    return this._http.delete<ApiResponse<never>>(this._base + '/api/todo/delete/' + id);
  }

  public getHolidayData(id: string) {
    return this._http.get<ApiResponse<HolidayDto[]>>(this._base + '/api/holiday/all/' + id);
  }
}
