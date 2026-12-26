import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-holiday-gifts',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="gifts">
      @for (wish of gifts; track wish; let i = $index) {
        <button type="button" [class]="'gift gift-' + i" [class.open]="opened() === i"
                (click)="open(i)" [attr.aria-label]="'Open lucky envelope ' + (i + 1)">
          <span class="sparkles" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>
          <span class="lid"></span><span class="box" aria-hidden="true">✿</span>
        </button>
      }
      <span class="hint" aria-live="polite">{{ gifts[opened() ?? -1] || 'Mở lì xì' }}</span>
    </div>`,
  styleUrl: './holiday-gifts.component.scss'
})
export class HolidayGiftsComponent {
  readonly gifts = ['Vạn sự như ý!', 'An khang thịnh vượng!', 'Tấn tài tấn lộc!'];
  readonly opened = signal<number | null>(null);
  private resetId?: ReturnType<typeof setTimeout>;
  open(index: number): void {
    if (this.resetId) clearTimeout(this.resetId);
    this.opened.set(index);
    this.resetId = setTimeout(() => this.opened.set(null), 2400);
  }
  ngOnDestroy(): void { if (this.resetId) clearTimeout(this.resetId); }
}
