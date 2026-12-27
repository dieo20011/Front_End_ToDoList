import type { TokenDetails } from '../../../core/models/token.model';
import { computed, inject } from '@angular/core';
import { WorkspaceService,dateKey } from '../workspace.service';
import { vietnam } from '../vietnam';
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
  readonly space = inject(WorkspaceService);
  panel = '';
  private key = 'notifications:'+this.space.user?.userId;
  private read = signal(new Set((localStorage.getItem(this.key) || '').split('|')));
  private today = signal(dateKey(new Date()));
  readonly alerts = computed(()=>{
    const now=this.today();
    const end=new Date(now+'T00:00:00');
    end.setDate(end.getDate()+7);
    const due = [
      ...this.space.personal().filter(t=>t.status!==2).map(t=>({id:'p'+t.id,title:t.title,date:(t.toDate || t.fromDate).slice(0,10),link:'calendar-self'})),
      ...this.space.work().map(t=>({id:this.space.project()+':'+t.id,title:t.type+' #'+t.id+' ? '+t.title,date:t.end,link:'sprint'}))
    ].flatMap(t=>t.date && t.date<=now ? [{...t,id:t.id+t.date,label:(t.date<now?'Quá hạn':'Đến hạn hôm nay')+' · '+t.date}] : []);
    const year=Number(now.slice(0,4));
    const off=[...vietnam(year),...vietnam(year+1),...this.space.leaves().map(l=>({date:l.start,name:l.kind}))]
      .filter(h=>h.date>=now && h.date<=dateKey(end)).map(h=>({id:h.name+h.date,title:h.name,label:h.date,link:'holiday'}));
    return [...due,...off];
  });
  readonly unread=computed(()=>this.alerts().filter(a=>!this.read().has(a.id)).length);
  mark(id?:string){
    const ids=this.alerts().map(a=>a.id).filter(k=>!id || k===id || this.read().has(k));
    this.read.set(new Set(ids));
    localStorage.setItem(this.key,ids.join('|'));
  }
  notify(){
    this.today.set(dateKey(new Date()));
    this.panel='Thông báo';
    this.space.refreshPersonal();
    if(this.space.status()!=='loading') this.space.refresh();
    this.space.refreshLeave();
  }
  seen(id:string){return this.read().has(id)}
  tokenDetails: TokenDetails | null = null;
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
    if(!this.router.url.includes("/overview")) this.space.refreshPersonal();
   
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
