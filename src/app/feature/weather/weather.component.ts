import { Component, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, of, Subject, switchMap } from 'rxjs';
import { WeatherService } from './weather.service';
import type { WeatherDto } from '../dto/weather.dto';

@Component({
  selector: 'app-weather',
  imports: [DatePipe, DecimalPipe],
  templateUrl: './weather.component.html',
  styleUrl: './weather.component.scss'
})
export class WeatherComponent {
  readonly cities = [
    {name:'TP. Hồ Chí Minh', lat:10.78, lon:106.7},
    {name:'Hà Nội', lat:21.03, lon:105.85},
    {name:'Đà Nẵng', lat:16.05, lon:108.2},
    {name:'Hải Phòng', lat:20.86, lon:106.68},
    {name:'Huế', lat:16.46, lon:107.59},
    {name:'Nha Trang', lat:12.24, lon:109.19},
    {name:'Đà Lạt', lat:11.94, lon:108.44},
    {name:'Cần Thơ', lat:10.04, lon:105.78}
  ];
  readonly city = signal(this.cities.find(c=>c.name===localStorage.getItem('weather-city')) ?? this.cities[0]);
  readonly data = signal<WeatherDto | null>(null);
  readonly loading = signal(false);
  private readonly reload = new Subject<void>();
  private readonly api = inject(WeatherService);

  constructor() {
    this.reload.pipe(
      switchMap(() => this.api.forecast(this.city().lat, this.city().lon).pipe(catchError(()=>of(null)))),
      takeUntilDestroyed()
    ).subscribe(result => {
      this.data.set(result);
      this.loading.set(false);
    });
    this.refresh();
  }

  refresh(index?: number) {
    if (index !== undefined) {
      this.city.set(this.cities[index]);
      localStorage.setItem('weather-city', this.city().name);
    }
    this.data.set(null);
    this.loading.set(true);
    this.reload.next();
  }

  condition(code: number, day = 1) {
    if (code === 0) return day ? '☀️ Trời quang' : '🌙 Trời quang';
    if (code <= 3) return code === 3 ? '☁️ Nhiều mây' : day ? '🌤️ Ít mây' : '☁️ Ít mây';
    if (code <= 48) return '🌫️ Sương mù';
    if (code <= 57) return '🌦️ Mưa phùn';
    if (code <= 67) return '🌧️ Mưa';
    if (code <= 77 || code === 85 || code === 86) return '❄️ Tuyết';
    if (code <= 82) return '🌦️ Mưa rào';
    return '⛈️ Dông';
  }
}
