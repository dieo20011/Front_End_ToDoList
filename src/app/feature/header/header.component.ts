import { ThemeService } from '../theme.service';
import { Component, OnInit, signal } from '@angular/core';
import { AuthApiService } from '../../../core/service/auth.service';
import { TokenDecodeService } from '../../../core/service/token.service';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMenuModule } from 'ng-zorro-antd/menu';
import { CommonModule } from '@angular/common';
import {
  NzDropDownDirective,
  NzDropdownMenuComponent,
} from 'ng-zorro-antd/dropdown';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { UserUpdateInfoComponent } from '../user-update-info/user-update-info.component';
import { UserUpdatePasswordComponent } from '../user-update-password/user-update-password.component';
@Component({
  selector: 'app-header',
  imports: [
    NzIconModule,
    NzMenuModule,
    CommonModule,
    NzDropDownDirective,
    NzDropdownMenuComponent,
    NzModalModule,
    RouterLink, RouterLinkActive
  ],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
})
export class HeaderComponent implements OnInit {
  tokenDetails: any;
  userName = signal('');
  avatarUrl = signal('');
  constructor(
    readonly theme: ThemeService,
    private readonly _tokenSvc: TokenDecodeService,
    private readonly _notification: NzNotificationService,
    private readonly router: Router,
    private readonly _nzModalSvc: NzModalService,
    private readonly _authSvc: AuthApiService
  ) {}
  ngOnInit(): void {
    this.getMe();
   
  }
  getMe() {
    this.tokenDetails = this._tokenSvc.getTokenDetails(
      this._authSvc.getToken()
    );
    if(this.tokenDetails?.userId) {
      this._authSvc.getMe(this.tokenDetails?.userId).subscribe({
        next: (resp) => {
          if(resp.status) {
            this.userName.set(resp.data.fullname);
            this.avatarUrl.set(resp.data.avatar || '');
          }
        },
        error: (error) => {
          this._notification.error('Error when getting data', '');
        }
      })
    }
  }

  openPopUpEditInformation() {
    const modalRef = this._nzModalSvc.create({
      nzContent: UserUpdateInfoComponent,
      nzClassName: 'spring-dialog',
      nzWidth: 560,
      nzData: this.tokenDetails ? this.tokenDetails?.userId: '',
      nzMaskClosable: false,
      nzFooter: null,
    });
    modalRef.afterClose.subscribe((reload: boolean) => {
      if (!reload) return;
      this._notification.success('Update information successfully', '');
      this.getMe();
    });
  }

  openPopUpChangePassword() {
    const modalRef = this._nzModalSvc.create({
      nzContent: UserUpdatePasswordComponent,
      nzClassName: 'spring-dialog',
      nzWidth: 560,
      nzData: this.tokenDetails ? this.tokenDetails?.userId: '',
      nzMaskClosable: false,
      nzFooter: null,
    });
    modalRef.afterClose.subscribe((reload: boolean) => {
      if (!reload) return;
      this._notification.success('Update password successfully', '');
      this.getMe();
    });
  }

  logOut() {
    this._authSvc.logout();
    if (!this._authSvc.getToken()) {
      this.router.navigateByUrl('/login');
      this._notification.success('Sign out success !!!', '');
    }
  }
}
