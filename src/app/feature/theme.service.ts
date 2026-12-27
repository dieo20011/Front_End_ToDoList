import { Injectable, signal } from '@angular/core';

@Injectable({providedIn:'root'})
export class ThemeService {
  readonly dark = signal(localStorage.getItem('auth-theme') === 'dark' ||
    (!localStorage.getItem('auth-theme') && window.matchMedia('(prefers-color-scheme: dark)').matches));
  readonly palettes = [
    {name:'Tết',color:'#b6242d',hue:0},
    {name:'Đại dương',color:'#1859a1',hue:213},
    {name:'Rừng xanh',color:'#146953',hue:143},
    {name:'Lavender',color:'#7541ac',hue:275}
  ];
  readonly palette = signal(this.palettes.find(p=>p.color===localStorage.getItem('palette')) ?? this.palettes[0]);
  choose(p:typeof this.palettes[number]){
    this.palette.set(p);
    localStorage.setItem('palette',p.color);
    this.apply();
  }
  constructor() { this.apply(); }
  toggle() {
    this.dark.update(value => !value);
    localStorage.setItem('auth-theme',this.dark() ? 'dark' : 'light');
    this.apply();
  }
  private apply() {
    const root=document.documentElement;
    root.style.setProperty("--accent",this.palette().color);
    root.style.setProperty("--hue",this.palette().hue+"deg");
    root.classList.toggle("custom-theme",!!this.palette().hue);
    document.documentElement.classList.toggle('panda-dark',this.dark()); }
}
