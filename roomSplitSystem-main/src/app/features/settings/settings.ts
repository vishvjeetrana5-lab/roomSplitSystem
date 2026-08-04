import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TopbarComponent } from '../../shared/components/topbar/topbar';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { OnInit } from '@angular/core';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, TopbarComponent],
  template: `
    <app-topbar title="Settings"></app-topbar>
    <div class="page-wrapper">
      <div class="settings-layout">

        <!-- SIDEBAR MENU -->
        <div class="settings-menu">
          <div *ngFor="let tab of tabs" class="settings-tab"
               [class.active]="activeTab() === tab.key"
               (click)="activeTab.set(tab.key)">
            <i class="ti {{tab.icon}}"></i> {{tab.label}}
          </div>
        </div>

        <!-- CONTENT -->
        <div class="settings-content">

          <!-- PROFILE TAB -->
          <div *ngIf="activeTab() === 'profile'" class="card">
            <div class="card-header"><span class="card-title">Profile Information</span></div>
            <div class="settings-body">
              <div class="avatar-section">
                <div class="avatar avatar-lg" [style.background]="user?.avatarColor">{{user?.avatarInitials}}</div>
                <div>
                  <div class="fw-600">{{user?.username}}</div>
                  <div class="text-muted fs-12">{{user?.email}}</div>
                  <button class="btn btn-ghost" style="margin-top:8px;padding:5px 12px;font-size:12px;">Change Avatar</button>
                </div>
              </div>
              <div class="divider"></div>
              <div class="form-grid-settings">
                <div class="field-group">
                  <label>Username</label>
                  <input class="field" [(ngModel)]="profileForm.username" />
                </div>
                <div class="field-group">
                  <label>Mobile Number</label>
                  <input class="field" [(ngModel)]="profileForm.mobile" type="tel" />
                </div>
                <div class="field-group full">
                  <label>Email Address</label>
                  <input class="field" [(ngModel)]="profileForm.email" type="email" />
                </div>
              </div>
              <button class="btn btn-primary" (click)="saveProfile()">
                <i class="ti ti-check"></i> Save Changes
              </button>
            </div>
          </div>

          <!-- SECURITY TAB -->
          <div *ngIf="activeTab() === 'security'" class="card">
            <div class="card-header"><span class="card-title">Security Settings</span></div>
            <div class="settings-body">
              <div class="field-group">
                <label>Current Password</label>
                <input class="field" type="password" [(ngModel)]="passForm.current" placeholder="••••••••" />
              </div>
              <div class="field-group">
                <label>New Password</label>
                <input class="field" type="password" [(ngModel)]="passForm.newPass" placeholder="••••••••" />
              </div>
              <div class="field-group">
                <label>Confirm New Password</label>
                <input class="field" type="password" [(ngModel)]="passForm.confirm" placeholder="••••••••" />
              </div>
              <div class="info-box">
                <i class="ti ti-shield-check" style="color:var(--accent2);"></i>
                Passwords are encrypted with BCrypt hashing
              </div>
              <button class="btn btn-primary" (click)="changePassword()">
                <i class="ti ti-lock"></i> Update Password
              </button>
            </div>
          </div>

          <!-- NOTIFICATIONS TAB -->
          <div *ngIf="activeTab() === 'notifications'" class="card">
            <div class="card-header"><span class="card-title">Notification Preferences</span></div>
            <div class="settings-body">
              <div *ngFor="let n of notifOptions" class="notif-row">
                <div>
                  <div class="fw-500 fs-13">{{n.label}}</div>
                  <div class="text-muted fs-12" style="margin-top:2px;">{{n.desc}}</div>
                </div>
                <div class="toggle" [class.on]="n.enabled" (click)="n.enabled = !n.enabled">
                  <div class="toggle-thumb"></div>
                </div>
              </div>
            </div>
          </div>

          <!-- ROOM TAB -->
          <div *ngIf="activeTab() === 'room'" class="card">
            <div class="card-header"><span class="card-title">Room Settings</span></div>
            <div class="settings-body">
              <div class="field-group">
                <label>Room Name</label>
                <input class="field" value="Room 4B — Bangalore" />
              </div>
              <div class="field-group">
                <label>Default Currency</label>
                <select class="field">
                  <option>₹ Indian Rupee (INR)</option>
                  <option>$ US Dollar (USD)</option>
                  <option>€ Euro (EUR)</option>
                </select>
              </div>
              <div class="field-group">
                <label>Default Split Method</label>
                <select class="field">
                  <option>Equal Split</option>
                  <option>Custom Split</option>
                  <option>Percentage Split</option>
                </select>
              </div>
              <button class="btn btn-primary" (click)="saveRoom()">
                <i class="ti ti-check"></i> Save Room Settings
              </button>
            </div>
          </div>

          <!-- DANGER TAB -->
          <div *ngIf="activeTab() === 'danger'" class="card">
            <div class="card-header"><span class="card-title">Danger Zone</span></div>
            <div class="settings-body">
              <div class="danger-item">
                <div>
                  <div class="fw-600">Logout from all devices</div>
                  <div class="text-muted fs-12" style="margin-top:3px;">This will invalidate all JWT tokens</div>
                </div>
                <button class="btn btn-danger" (click)="auth.logout()">
                  <i class="ti ti-logout"></i> Logout All
                </button>
              </div>
              <div class="danger-item">
                <div>
                  <div class="fw-600">Delete Account</div>
                  <div class="text-muted fs-12" style="margin-top:3px;">This action is irreversible</div>
                </div>
                <button class="btn btn-danger" (click)="confirmDelete()">
                  <i class="ti ti-trash"></i> Delete
                </button>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  `,
  styles: [`
    .settings-layout  { display: grid; grid-template-columns: 200px 1fr; gap: 20px; }
    .settings-menu    { display: flex; flex-direction: column; gap: 2px; }
    .settings-tab {
      display: flex; align-items: center; gap: 10px;
      padding: 10px 12px; border-radius: var(--rs);
      cursor: pointer; font-size: 13.5px; color: var(--muted);
      transition: all 0.15s;
      &:hover  { background: var(--card); color: var(--text); }
      &.active { background: var(--card); color: var(--accent); font-weight: 500; border: 1px solid var(--border); }
    }
    .settings-body   { padding: 22px; }
    .form-grid-settings { display: grid; grid-template-columns: 1fr 1fr; gap: 0 20px; margin-bottom: 20px; }
    .full { grid-column: 1 / -1; }
    .avatar-section  { display: flex; align-items: center; gap: 16px; margin-bottom: 20px; }

    .info-box {
      background: rgba(79,142,247,0.08);
      border: 1px solid rgba(79,142,247,0.2);
      border-radius: var(--rs);
      padding: 10px 14px;
      font-size: 12.5px;
      color: var(--muted);
      display: flex; align-items: center; gap: 8px;
      margin-bottom: 16px;
    }
    .notif-row {
      display: flex; justify-content: space-between; align-items: center;
      padding: 14px 0; border-bottom: 1px solid var(--border);
      &:last-child { border-bottom: none; }
    }
    .toggle {
      width: 42px; height: 24px; border-radius: 12px;
      background: var(--bg3); border: 1px solid var(--border2);
      cursor: pointer; position: relative; transition: background 0.2s;
      flex-shrink: 0;
      &.on { background: var(--accent); border-color: var(--accent); }
    }
    .toggle-thumb {
      width: 18px; height: 18px; border-radius: 50%; background: #fff;
      position: absolute; top: 2px; left: 2px;
      transition: transform 0.2s;
    }
    .toggle.on .toggle-thumb { transform: translateX(18px); }

    .danger-item {
      display: flex; justify-content: space-between; align-items: center;
      padding: 16px 0; border-bottom: 1px solid var(--border);
      &:last-child { border-bottom: none; }
    }
  `]
})
export class SettingsComponent implements OnInit{
  auth  = inject(AuthService);
  toast = inject(ToastService);
  get user() { return this.auth.currentUser(); }

  activeTab = signal('profile');
  tabs = [
    { key:'profile',       label:'Profile',       icon:'ti-user' },
    { key:'security',      label:'Security',      icon:'ti-lock' },
    { key:'notifications', label:'Notifications', icon:'ti-bell' },
    { key:'room',          label:'Room Settings', icon:'ti-home' },
    { key:'danger',        label:'Danger Zone',   icon:'ti-alert-triangle' },
  ];

  profileForm = {
    username: this.auth.currentUser()?.username || '',
    email:    this.auth.currentUser()?.email    || '',
    mobile:   this.auth.currentUser()?.mobile   || '',
  };
  passForm = { current: '', newPass: '', confirm: '' };

  notifOptions = [
    { label:'New Expense Added',    desc:'When a roommate adds an expense',          enabled: true  },
    { label:'Payment Reminders',    desc:'Get reminded for pending settlements',     enabled: true  },
    { label:'Expense Settled',      desc:'When someone marks a payment as settled',  enabled: true  },
    { label:'Monthly Summary',      desc:'Monthly email with expense breakdown',     enabled: false },
    { label:'New Member Joined',    desc:'When a new roommate joins the group',      enabled: true  },
  ];

  saveProfile()    { this.toast.show('Profile updated successfully ✓', 'success'); }
  changePassword() {
    if (this.passForm.newPass !== this.passForm.confirm) { this.toast.show('Passwords do not match', 'error'); return; }
    this.toast.show('Password changed successfully 🔒', 'success');
    this.passForm = { current:'', newPass:'', confirm:'' };
  }
  saveRoom()      { this.toast.show('Room settings saved ✓', 'success'); }
  confirmDelete() { this.toast.show('Please contact support to delete your account', 'error'); }

  ngOnInit(): void {
  this.loadProfile();
}

loadProfile(): void {
  this.auth.getProfile().subscribe({
    next: (res: any) => {

      this.profileForm = {
        username: res.name,
        email: res.email,
        mobile: res.mobile
      };

    },
    error: (err) => {
      console.error(err);
      this.toast.show('Failed to load profile', 'error');
    }
  });
}
}
