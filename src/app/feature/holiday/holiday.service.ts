import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import type { SaveHolidayDto, HolidayQueryDto, HolidayPageDto } from '../dto/holiday.dto';
import { ApiResponse } from '../../../core/models/api/api.model';
import { environment } from '../../../environments/environment';


@Injectable()
export class HolidayService {
  private readonly _base = environment.API_DOMAIN;

  constructor(private readonly httpClient: HttpClient) {}

  public getAllHolidayData(userId: string, request: HolidayQueryDto) {
    const params = new HttpParams()
      .set('pageIndex', request.pageIndex.toString())
      .set('pageSize', request.pageSize.toString())
      .set('keyword', request.keyword || '');
  
    return this.httpClient.get<ApiResponse<HolidayPageDto>>(
      `${this._base}/api/holiday/get/${userId}`,
      { params }
    );
  }
  
  public getDetailHoLidayData(userId: string, holidayId: number) {
    return this.httpClient.get<ApiResponse<SaveHolidayDto>>(this._base + '/api/holiday/get/detail/' + userId + '/' + holidayId);
  }

  public newHoliday(data: SaveHolidayDto) {
    return this.httpClient.post<ApiResponse<never>>(this._base + '/api/holiday/add', data);
  }

  public updateHoliday(id: number, data: SaveHolidayDto) {
    return this.httpClient.put<ApiResponse<never>>(this._base + '/api/holiday/update/' + id, data);
  }

  public deleteHoliday(userId: string, holidayId: number) {
    return this.httpClient.delete<ApiResponse<never>>(this._base + '/api/holiday/delete/' + userId + '/' + holidayId);
  }
}
