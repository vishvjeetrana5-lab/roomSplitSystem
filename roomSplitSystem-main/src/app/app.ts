import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from './shared/components/sidebar/sidebar';
import { AuthService } from './core/services/auth.service';
import { ToastService } from './core/services/toast.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule, SidebarComponent],
  template: `
    <ng-container *ngIf="!auth.isLoggedIn()">
      <router-outlet></router-outlet>
    </ng-container>

    <ng-container *ngIf="auth.isLoggedIn()">
      <div class="app-shell">
        <app-sidebar></app-sidebar>
        <div class="app-main">
          <router-outlet></router-outlet>
        </div>
      </div>
    </ng-container>

    <div class="toast-container">
      <div *ngFor="let t of toast.toasts()"
           class="toast" [ngClass]="t.type"
           (click)="toast.remove(t.id)">
        <i class="ti"
           [class.ti-check]="t.type==='success'"
           [class.ti-alert-circle]="t.type==='error'"
           [class.ti-info-circle]="t.type==='info'"></i>
        {{t.message}}
      </div>
    </div>
  `,
  styles: [`
    .app-shell { display: flex; min-height: 100vh; }
    .app-main  { margin-left: var(--sidebar-width); flex: 1; min-height: 100vh; background: var(--bg); }
  `]
})
export class AppComponent {
  auth  = inject(AuthService);
  toast = inject(ToastService);
}
