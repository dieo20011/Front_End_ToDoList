import { HttpBackend, HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { timeout } from 'rxjs';
import type { WeatherDto } from '../dto/weather.dto';

@Injectable({providedIn:'root'})
export class WeatherService {
  // The public forecast must never receive app credentials or trigger the global spinner.
  private readonly http = new HttpClient(inject(HttpBackend));

  forecast(latitude: number, longitude: number) {
    return this.http.get<WeatherDto>('https://api.open-meteo.com/v1/forecast', {
      params: {
        latitude, longitude, timezone: 'Asia/Ho_Chi_Minh', forecast_days: 3,
        current: 'temperature_2m,apparent_temperature,weather_code,is_day',
        daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max'
      }
    }).pipe(timeout(12000));
  }
}
