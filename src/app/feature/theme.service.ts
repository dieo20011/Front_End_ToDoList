import { Injectable, signal } from '@angular/core';

@Injectable({providedIn:'root'})
export class ThemeService {
  readonly dark = signal(localStorage.getItem('auth-theme') === 'dark' ||
    (!localStorage.getItem('auth-theme') && window.matchMedia('(prefers-color-scheme: dark)').matches));
  constructor() { this.apply(); }
  toggle() {
    this.dark.update(value => !value);
    localStorage.setItem('auth-theme',this.dark() ? 'dark' : 'light');
    this.apply();
  }
  private apply() { document.documentElement.classList.toggle('panda-dark',this.dark()); }
}
