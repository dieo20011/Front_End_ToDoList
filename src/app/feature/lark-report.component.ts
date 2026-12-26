import { Component, computed, inject, Input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { WorkspaceService, tfsUrl } from './workspace.service';

@Component({
  selector:'app-lark-report',
  imports:[FormsModule,NzModalModule,NzIconModule],
  templateUrl:'./lark-report.component.html',
  styles:[`
    :host {display:inline-flex}
    button, select {cursor:pointer;min-height:38px;border:1px solid var(--edge,#ddcfc4);border-radius:9px;padding:0 12px;color:inherit}
    select {max-width:100%;margin:8px 0;display:block}
    textarea {width:100%;height:225px;font:13px/1.8 monospace;white-space:pre;overflow:auto;margin:12px 0;padding:10px;border-radius:10px;background:#faf7f3;tab-size:4}
    .actions {display:flex;align-items:center;gap:10px;flex-wrap:wrap}
    .actions button:first-child {background:#ae202e;color:white}
  `]
})
export class LarkReportComponent {
  @Input() iteration = '';
  @Input() disabled = false;
  readonly space = inject(WorkspaceService);
  readonly visible = signal(false);
  readonly today = signal('');
  readonly path = signal('');
  readonly message = signal('');
  readonly paths = computed(()=>[...new Set([this.iteration,...this.space.work().map(i=>i.iteration)].filter(Boolean))].sort());
  readonly rows = computed(()=>this.space.work().filter(i=>!this.path() || i.iteration===this.path()));
  readonly text = computed(()=>{
    const header = ['Task','Type','Priority','Status','Start date','End date','Parent Type','Parent','Note'];
    const data = this.rows().map(t=>[t.type+' '+t.id+': '+t.title,t.type,t.priority,t.state,
      t.start || this.today(),t.end || this.today(),t.parentType,t.parentId ? tfsUrl(this.space.project(),t.parentId) : '','Khong']);
    return [header,...data].map(row=>row.map(cell=>{
      const value = cell.replace(/[\r\n\t]+/g,' ').trim();
      return /^[=+@-]/.test(value) ? "'"+value : value;
    }).join('\t')).join('\r\n');
  });
  open() {
    this.today.set(new Date(Date.now()+7*3600000).toISOString().slice(0,10));
    this.path.set(this.iteration);
    this.message.set('');
    this.visible.set(true);
    this.space.loadWork();
  }
  async copy() {
    try { await navigator.clipboard.writeText(this.text()); this.message.set('Đã sao chép. Dán vào Lark để sử dụng.'); }
    catch { this.message.set('Chọn nội dung trong bảng và sao chép thủ công.'); }
  }
  download() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([this.text()],{type:'text/plain;charset=utf-8'}));
    link.download = 'tfs-report-'+this.today()+'.txt';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
}
