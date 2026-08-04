import { Component, Input, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [RouterLink],
  template: `
    <header class="topbar">
      <div class="page-title">{{title}}</div>
      <div class="topbar-right">
        <button class="btn btn-icon" title="Notifications">
          <i class="ti ti-bell" style="font-size:16px;"></i>
        </button>
        <a routerLink="/expenses/add" class="btn btn-primary">
          <i class="ti ti-plus" style="font-size:14px;"></i> Add Expense
        </a>
      </div>
    </header>
  `,
  styles: [`
    .topbar {
      height: var(--topbar-height);
      background: var(--bg2);
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 28px;
      position: sticky; top: 0; z-index: 50;
    }
    .page-title { font-family: var(--font-head); font-size: 18px; font-weight: 700; letter-spacing: -0.3px; }
    .topbar-right { display: flex; align-items: center; gap: 10px; }
  `]
})
export class TopbarComponent {
  @Input() title = '';
}
