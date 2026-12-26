import { Component, inject } from '@angular/core';
import { FocusService } from '../focus.service';
import { WorkspaceService } from '../workspace.service';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NzSelectModule } from 'ng-zorro-antd/select';

@Component({
  selector: 'app-promodo-management',
  imports: [CommonModule, NzIconModule, FormsModule, NzSelectModule],
  templateUrl: './promodo-management.component.html',
  styleUrl: './promodo-management.component.scss'
})
export class PromodoManagementComponent {
  readonly focus = inject(FocusService);
  readonly workspace = inject(WorkspaceService);
  constructor() {
    this.workspace.refreshPersonal();
    this.workspace.refresh();
  }
  choose(key: string | null) {
    const choice = this.workspace.choices().find(c => c.key === key);
    this.focus.choose(choice?.key ?? '',choice?.title ?? '');
  }
}
