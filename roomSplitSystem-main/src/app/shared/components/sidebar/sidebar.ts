import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { CommonModule } from '@angular/common';

interface NavItem { label: string; icon: string; route: string; badge?: number; }

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, CommonModule],
  template: `
    <nav class="sidebar">
      <div class="sidebar-logo">
        <div class="logo-icon">🏠</div>
        <div>
          <div class="logo-text">RoomSplit</div>
          <div class="logo-sub">Expense Manager</div>
        </div>
      </div>

      <div class="nav-content">
        <div class="nav-section">
          <div class="nav-label">Main</div>
          <a *ngFor="let item of mainNav"
             [routerLink]="item.route"
             routerLinkActive="active"
             class="nav-item">
            <i class="ti {{item.icon}} ni"></i>
            <span>{{item.label}}</span>
            <span *ngIf="item.badge" class="nav-badge">{{item.badge}}</span>
          </a>
        </div>

        <div class="nav-section">
          <div class="nav-label">People</div>
          <a *ngFor="let item of peopleNav"
             [routerLink]="item.route"
             routerLinkActive="active"
             class="nav-item">
            <i class="ti {{item.icon}} ni"></i>
            <span>{{item.label}}</span>
          </a>
        </div>

        <div class="nav-section">
          <div class="nav-label">Reports</div>
          <a *ngFor="let item of reportsNav"
             [routerLink]="item.route"
             routerLinkActive="active"
             class="nav-item">
            <i class="ti {{item.icon}} ni"></i>
            <span>{{item.label}}</span>
            <span *ngIf="item.badge" class="nav-badge">{{item.badge}}</span>
          </a>
        </div>

        <div class="nav-section">
          <div class="nav-label">Account</div>
          <a routerLink="/settings" routerLinkActive="active" class="nav-item">
            <i class="ti ti-settings ni"></i><span>Settings</span>
          </a>
          <div class="nav-item logout" (click)="logout()">
            <i class="ti ti-logout ni"></i><span>Logout</span>
          </div>
        </div>
      </div>

      <div class="sidebar-user">
        <div class="avatar avatar-sm" [style.background]="user?.avatarColor">{{user?.avatarInitials}}</div>
        <div class="user-info">
          <div class="name">{{user?.username}}</div>
          <div class="role">Room 4B</div>
        </div>
      </div>
    </nav>
  `,
  styles: [`
    .sidebar {
      width: var(--sidebar-width);
      min-height: 100vh;
      background: var(--bg2);
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      position: fixed;
      left: 0; top: 0; bottom: 0;
      z-index: 100;
    }
    .sidebar-logo {
      padding: 22px 20px 18px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .logo-icon {
      width: 36px; height: 36px;
      background: var(--accent);
      border-radius: 9px;
      display: flex; align-items: center; justify-content: center;
      font-size: 18px;
    }
    .logo-text { font-family: var(--font-head); font-size: 15px; font-weight: 700; letter-spacing: -0.3px; }
    .logo-sub  { font-size: 10px; color: var(--muted); letter-spacing: 0.5px; text-transform: uppercase; margin-top: 1px; }

    .nav-content { padding: 14px 12px; flex: 1; overflow-y: auto; }
    .nav-section  { margin-bottom: 8px; }
    .nav-label    { font-size: 10px; color: var(--muted); text-transform: uppercase; letter-spacing: 1px; padding: 0 8px; margin: 14px 0 5px; }

    .nav-item {
      display: flex; align-items: center; gap: 10px;
      padding: 9px 10px;
      border-radius: var(--rs);
      cursor: pointer;
      color: var(--muted);
      font-size: 13.5px;
      font-weight: 400;
      transition: all 0.15s;
      margin-bottom: 1px;
      text-decoration: none;
      &:hover { background: var(--bg3); color: var(--text); }
      &.active { background: rgba(79,142,247,0.12); color: var(--accent); font-weight: 500; }
      &.logout { color: var(--danger); &:hover { background: rgba(248,113,113,0.08); } }
    }
    .ni { font-size: 16px; width: 20px; text-align: center; }
    .nav-badge {
      margin-left: auto;
      background: var(--accent); color: #fff;
      font-size: 10px; padding: 1px 6px;
      border-radius: 20px; font-weight: 600;
    }
    .sidebar-user {
      padding: 14px 16px;
      border-top: 1px solid var(--border);
      display: flex; align-items: center; gap: 10px;
    }
    .user-info .name { font-size: 13px; font-weight: 500; }
    .user-info .role { font-size: 11px; color: var(--muted); }
  `]
})
export class SidebarComponent {
  auth = inject(AuthService);
  get user() { return this.auth.currentUser(); }

  mainNav: NavItem[] = [
    { label: 'Dashboard',    icon: 'ti-layout-dashboard', route: '/dashboard' },
    { label: 'Add Expense',  icon: 'ti-plus',             route: '/expenses/add' },
    { label: 'Transactions', icon: 'ti-receipt',          route: '/expenses/history', badge: 8 },
  ];
  peopleNav: NavItem[] = [
    { label: 'Balances', icon: 'ti-scale', route: '/balances' },
    { label: 'Members',  icon: 'ti-users', route: '/members'  },
  ];
  reportsNav: NavItem[] = [
    { label: 'Monthly Summary', icon: 'ti-chart-bar', route: '/reports/monthly' },
    { label: 'Export',          icon: 'ti-file-export', route: '/reports/export' },
  ];

  logout() { this.auth.logout(); }
}