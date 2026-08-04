import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TopbarComponent } from '../../shared/components/topbar/topbar';
import { ExpenseService } from '../../core/services/expense.service';
import { ToastService } from '../../core/services/toast.service';
import { AuthService } from '../../core/services/auth.service';
import { User } from '../../core/models/user.model';

@Component({
  selector: 'app-members',
  standalone: true,
  imports: [CommonModule, TopbarComponent],
  template: `
    <app-topbar title="Members"></app-topbar>
    <div class="page-wrapper">

      <div class="members-header">
        <div>
          <p class="text-muted fs-12" style="margin-top:4px;">{{members().length}} roommates in your group</p>
        </div>
      </div>

      <!-- LOADING -->
      <div *ngIf="loading()" class="empty-state">
        <div class="spinner" style="margin: 0 auto 14px;"></div>
        <h3>Loading members...</h3>
      </div>

      <!-- ERROR -->
      <div *ngIf="!loading() && error()" class="empty-state">
        <div class="icon"><i class="ti ti-alert-circle"></i></div>
        <h3>Could not load members</h3>
        <p>{{error()}}</p>
      </div>

      <!-- EMPTY -->
      <div *ngIf="!loading() && !error() && members().length === 0" class="empty-state">
        <div class="icon"><i class="ti ti-users"></i></div>
        <h3>No members found</h3>
        <p>There are no registered users yet.</p>
      </div>

      <!-- MEMBERS GRID -->
      <div *ngIf="!loading() && !error() && members().length > 0" class="members-grid">
        <div *ngFor="let m of members()" class="member-card" [class.you]="m.id === currentUserId">
          <div class="member-card-top">
            <div class="avatar avatar-lg" [style.background]="m.avatarColor">{{m.avatarInitials}}</div>
            <div *ngIf="m.id === currentUserId" class="you-badge">You</div>
          </div>
          <div class="member-name">{{m.username}}</div>
          <div class="member-email">{{m.email}}</div>
          <div class="member-mobile text-muted fs-12">📱 {{m.mobile}}</div>
        </div>
      </div>

    </div>
  `,
  styles: [`
    .members-header {
      display: flex; justify-content: space-between; align-items: flex-start;
      margin-bottom: 20px;
    }
    .members-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 16px;
    }
    .member-card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: var(--r);
      padding: 22px 18px 16px;
      text-align: center;
      transition: border-color 0.2s, transform 0.2s;
      &:hover { border-color: var(--border2); transform: translateY(-2px); }
      &.you   { border-color: rgba(37,99,235,0.35); background: rgba(37,99,235,0.04); }
    }
    .member-card-top { position: relative; display: inline-block; margin-bottom: 12px; }
    .you-badge {
      position: absolute; bottom: -4px; right: -4px;
      background: var(--accent); color: #fff;
      font-size: 9px; font-weight: 700; padding: 2px 6px;
      border-radius: 10px; letter-spacing: 0.3px;
    }
    .member-name   { font-size: 14px; font-weight: 600; margin-bottom: 3px; }
    .member-email  { font-size: 11.5px; color: var(--muted); margin-bottom: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .member-mobile { margin-bottom: 4px; }
  `]
})
export class MembersComponent implements OnInit {
  expSvc = inject(ExpenseService);
  toast  = inject(ToastService);
  auth   = inject(AuthService);

  members = this.expSvc.members;
  loading = signal(true);
  error   = signal<string | null>(null);

  get currentUserId(): number | undefined {
    return this.auth.currentUser()?.id;
  }

  ngOnInit(): void {
    this.loading.set(true);
    this.error.set(null);
    this.expSvc.getAllUsers().subscribe({
      next: (res) => {
        const users = (res?.users ?? []).map((u, i) => this.mapUser(u, i));
        this.expSvc.members.set(users);
        this.loading.set(false);
      },
      error: (err) => {
        console.error(err);
        this.error.set('Failed to load members. Please try again later.');
        this.loading.set(false);
        this.toast.show('Failed to load members', 'error');
      }
    });
  }

  private mapUser(u: { id: number; name: string; email: string; phoneNumber: string }, index: number): User {
    const colors = [
      'linear-gradient(135deg,#2563eb,#16a34a)',
      'linear-gradient(135deg,#16a34a,#eab308)',
      'linear-gradient(135deg,#eab308,#2563eb)',
      'linear-gradient(135deg,#2563eb,#7c3aed)',
      'linear-gradient(135deg,#16a34a,#2563eb)',
    ];
    const name = (u.name || '').trim();
    const initials = name
      ? name.split(/\s+/).map(p => p[0]).slice(0, 2).join('').toUpperCase()
      : 'U';
    return {
      id: u.id,
      username: name,
      email: u.email,
      mobile: u.phoneNumber,
      avatarInitials: initials,
      avatarColor: colors[index % colors.length]
    };
  }
}
