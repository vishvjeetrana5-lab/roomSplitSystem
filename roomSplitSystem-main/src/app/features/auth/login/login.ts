import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink, RouterLinkActive, CommonModule],
  template: `
    <div class="auth-wrap">
      <div class="auth-card">
        <div class="auth-logo">
          <div class="logo-icon">🏠</div>
          <div>
            <div class="logo-text">RoomSplit</div>
            <div class="logo-sub">Expense Manager</div>
          </div>
        </div>

        <h2 class="auth-title">Welcome back</h2>
        <p class="auth-subtitle">Log in to manage your shared expenses</p>

        <div class="auth-tabs">
          <a routerLink="/auth/login" routerLinkActive="active" class="auth-tab">Login</a>
          <a routerLink="/auth/register" routerLinkActive="active" class="auth-tab">Register</a>
        </div>

        <form (ngSubmit)="onLogin()">
          <div class="field-group">
            <label>Mobile Number</label>
            <input class="field" type="tel" [(ngModel)]="mobile" name="mobile"
                   placeholder="+91 98765 43210" required />
          </div>
          <div class="field-group" style="position:relative;">
            <label>Password</label>
            <input class="field" [type]="showPass ? 'text' : 'password'"
                   [(ngModel)]="password" name="password"
                   placeholder="••••••••" required />
            <button type="button" class="show-pass-btn" (click)="showPass = !showPass">
              <i class="ti" [class.ti-eye]="!showPass" [class.ti-eye-off]="showPass"></i>
            </button>
          </div>

          <div *ngIf="error()" class="error-msg">
            <i class="ti ti-alert-circle"></i> {{error()}}
          </div>

          <button type="submit" class="btn btn-primary auth-btn" [disabled]="loading()">
            <span *ngIf="loading()" class="spinner-sm"></span>
            <ng-container *ngIf="!loading()">Login <i class="ti ti-arrow-right"></i></ng-container>
            <ng-container *ngIf="loading()">Signing in...</ng-container>
          </button>
        </form>

        <div class="auth-footer">🔒 Secured with JWT + BCrypt</div>
      </div>
    </div>
  `,
  styleUrls: ['../auth-shared.scss', './login.css']
})
export class LoginComponent {
  auth   = inject(AuthService);
  toast  = inject(ToastService);
  router = inject(Router);

  mobile   = '';
  password = '';
  showPass = false;
  loading  = signal(false);
  error    = signal('');

  async onLogin() {
    this.error.set('');
    this.loading.set(true);
    try {
      await this.auth.login({ mobile: this.mobile, password: this.password });
      this.toast.show('Welcome back! 👋', 'success');
      this.router.navigate(['/dashboard']);
    } catch (e: any) {
      this.error.set(e || 'Login failed. Please check your credentials.');
    } finally {
      this.loading.set(false);
    }
  }
}