import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import type { SaveTaskDto } from '../../dto/calendar.dto';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../../core/models/api/api.model';


@Injectable()
export class TodoTaskApiService {
  private readonly _base = environment.API_DOMAIN;

  constructor(private readonly httpClient: HttpClient) {}

  public newTask(data: SaveTaskDto) {
    return this.httpClient.post<ApiResponse<never>>(this._base + '/api/todo/add', data);
  }

  public updateTask(id: string, data: SaveTaskDto) {
    return this.httpClient.put<ApiResponse<never>>(this._base + '/api/todo/update/' + id, data);
  }
}
