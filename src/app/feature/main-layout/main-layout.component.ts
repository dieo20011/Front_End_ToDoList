import { FocusService } from '../focus.service';
import { WorkspaceService } from '../workspace.service';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { AuthVisualComponent } from '../auth-visual/auth-visual.component';
import { Component, inject } from '@angular/core';
import { HeaderComponent } from "../header/header.component";
import { RouterOutlet, RouterLink, Router } from "@angular/router";

@Component({
  selector: 'app-main-layout',
  providers: [FocusService, WorkspaceService],
  imports: [RouterLink, NzIconModule, HeaderComponent, RouterOutlet, AuthVisualComponent],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss'
})
export class MainLayoutComponent {
  readonly focus = inject(FocusService);
  readonly router = inject(Router);

}
