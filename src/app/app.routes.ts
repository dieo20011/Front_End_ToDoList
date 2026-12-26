import { Routes } from '@angular/router';
import { LoginComponent } from './feature/login/login.component';
import { AuthGuard } from '../core/guard/auth.guard';
import { GuestGuard } from '../core/guard/guest.guard';
export const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  {
    path: 'dashboard',
    canActivate: [AuthGuard],
    loadComponent: () => import('./feature/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children:[
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'overview',
      },
      {
        path: 'overview',
        loadComponent: () => import('./feature/overview.component').then(m => m.OverviewComponent),
      },
      {
        path: 'calendar-self',
        loadComponent: () => import('./feature/calendar-view/calendar-view.component').then(m => m.CalendarViewComponent)
      },
      {
        path: 'holiday',
        loadComponent: () => import('./feature/holiday/holiday.component').then(m => m.HolidayComponent)
      },
      {
        path: 'pomodoro',
        loadComponent: () => import('./feature/promodo-management/promodo-management.component').then(m => m.PromodoManagementComponent)
      },
      {
        path: 'sprint',
        loadComponent: () => import('./feature/sprint.component').then(m => m.SprintComponent)
      },
      { path: 'baby-boo', redirectTo: 'calendar-self', pathMatch: 'full' },
    ]
  },
  {
    path: 'login',
    canActivate: [GuestGuard],
    component: LoginComponent,
  },
  {
    path: 'sign-up',
    canActivate: [GuestGuard],
    loadComponent: () => import('./feature/sign-up/sign-up.component').then(m => m.SignUpComponent),
  },
];
