import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },

  // Auth routes (guest only)
  {
    path: 'auth',
    canActivate: [guestGuard],
    children: [
      { path: 'login',    loadComponent: () => import('./features/auth/login/login').then(m => m.LoginComponent) },
      { path: 'register', loadComponent: () => import('./features/auth/register/register').then(m => m.RegisterComponent) },
      { path: '', redirectTo: 'login', pathMatch: 'full' }
    ]
  },

  // Protected routes
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./features/dashboard/dashboard').then(m => m.DashboardComponent)
  },
  {
    path: 'expenses',
    canActivate: [authGuard],
    children: [
      { path: 'add',     loadComponent: () => import('./features/expenses/add-expense/add-expense').then(m => m.AddExpenseComponent) },
      { path: 'history', loadComponent: () => import('./features/expenses/transaction-history/transaction-history').then(m => m.TransactionHistoryComponent) },
      { path: '', redirectTo: 'add', pathMatch: 'full' }
    ]
  },
  {
    path: 'balances',
    canActivate: [authGuard],
    loadComponent: () => import('./features/balances/balances').then(m => m.BalancesComponent)
  },
  {
    path: 'members',
    canActivate: [authGuard],
    loadComponent: () => import('./features/members/members').then(m => m.MembersComponent)
  },
  {
    path: 'settings',
    canActivate: [authGuard],
    loadComponent: () => import('./features/settings/settings').then(m => m.SettingsComponent)
  },
  {
  path: 'reports/monthly',
  loadComponent: () => import('./features/reports/reports').then(m => m.ReportsComponent)
},

{ path: '**', redirectTo: '/dashboard' }
];
