import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-register',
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

        <h2 class="auth-title">Create account</h2>
        <p class="auth-subtitle">Join your roommates on RoomSplit</p>

        <div class="auth-tabs">
          <a routerLink="/auth/login" routerLinkActive="active" class="auth-tab">Login</a>
          <a routerLink="/auth/register" routerLinkActive="active" class="auth-tab">Register</a>
        </div>

        <form (ngSubmit)="onRegister()">
          <div class="field-row">
            <div class="field-group">
              <label>Username</label>
              <input class="field" type="text" [(ngModel)]="form.username" name="username" placeholder="rohit_kumar" required />
            </div>
            <div class="field-group">
              <label>Mobile Number</label>
              <input class="field" type="tel" [(ngModel)]="form.mobile" name="mobile" placeholder="+91 ..." required />
            </div>
          </div>
          <div class="field-group">
            <label>Email Address</label>
            <input class="field" type="email" [(ngModel)]="form.email" name="email" placeholder="you@example.com" required />
          </div>
          <div class="field-group">
            <label>Password</label>
            <input class="field" type="password" [(ngModel)]="form.password" name="password" placeholder="Min 6 characters" required />
          </div>

          <div *ngIf="error()" class="error-msg">
            <i class="ti ti-alert-circle"></i> {{error()}}
          </div>

          <button type="submit" class="btn btn-primary auth-btn" [disabled]="loading()">
            <ng-container *ngIf="!loading()">Create Account <i class="ti ti-arrow-right"></i></ng-container>
            <ng-container *ngIf="loading()">Creating account...</ng-container>
          </button>
        </form>

        <div class="auth-footer">🔒 Secured with JWT + BCrypt</div>
      </div>
    </div>
  `,
  styleUrls: ['../auth-shared.scss']
})
export class RegisterComponent {
  auth   = inject(AuthService);
  toast  = inject(ToastService);
  router = inject(Router);

  form    = { username: '', email: '', mobile: '', password: '' };
  loading = signal(false);
  error   = signal('');

  async onRegister() {
    this.error.set('');
    this.loading.set(true);
    try {
      await this.auth.register(this.form);
      this.toast.show('Account created! Welcome to RoomSplit 🎉', 'success');
      this.router.navigate(['/dashboard']);
    } catch (e: any) {
      this.error.set(e || 'Registration failed. Please try again.');
    } finally {
      this.loading.set(false);
    }
  }
}
