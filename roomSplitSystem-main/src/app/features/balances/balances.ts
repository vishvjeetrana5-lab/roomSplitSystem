import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TopbarComponent } from '../../shared/components/topbar/topbar';
import { ExpenseService } from '../../core/services/expense.service';
import { ToastService } from '../../core/services/toast.service';
import { AuthService } from '../../core/services/auth.service';
import { Balance, SettlementMatrixEntry } from '../../core/models/expense.model';


@Component({
 selector: 'app-balances',
  standalone: true,
  imports: [CommonModule, TopbarComponent],
  template: `
    <app-topbar title="Balances"></app-topbar>
    <div class="page-wrapper">

      <!-- SUMMARY STATS -->
      <div class="bal-stats">
        <div class="stat-card">
          <div class="icon-box icon-box-md green" style="margin-bottom:12px;"><i class="ti ti-arrow-up"></i></div>
          <div class="label">You Are Owed</div>
          <div class="value" style="color:var(--accent2);">₹{{totalReceive() | number}}</div>
          <div class="sub">From {{receive().length}} roommate(s)</div>
        </div>
        <div class="stat-card">
          <div class="icon-box icon-box-md red" style="margin-bottom:12px;"><i class="ti ti-arrow-down"></i></div>
          <div class="label">You Owe</div>
          <div class="value" style="color:var(--danger);">₹{{totalOwe() | number}}</div>
          <div class="sub">To {{owe().length}} roommate(s)</div>
        </div>
        <div class="stat-card">
          <div class="icon-box icon-box-md purple" style="margin-bottom:12px;"><i class="ti ti-scale"></i></div>
          <div class="label">Net Balance</div>
          <div class="value" [style.color]="netBalance() >= 0 ? 'var(--accent2)' : 'var(--danger)'">
            {{netBalance() >= 0 ? '+' : ''}}₹{{netBalance() | number}}
          </div>
          <div class="sub">{{netBalance() >= 0 ? 'In your favour' : 'Against you'}}</div>
        </div>
      </div>

      <div class="bal-grid">
        <!-- PEOPLE WHO OWE YOU -->
        <div class="card">
          <div class="card-header">
            <span class="card-title">People Who Owe You</span>
            <span class="badge badge-success">₹{{totalReceive() | number}} total</span>
          </div>
          <div *ngIf="receive().length === 0" class="empty-state" style="padding:32px;">
            <div class="icon"><i class="ti ti-mood-happy"></i></div>
            <p>Nobody owes you anything!</p>
          </div>
          <table *ngIf="receive().length > 0" class="data-table">
            <thead><tr><th>Member</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              <tr *ngFor="let b of receive()">
                <td>
                  <div class="member-cell">
                    <div class="avatar avatar-sm" [style.background]="b.userColor">{{b.userInitials}}</div>
                    {{b.userName}}
                  </div>
                </td>
                <td class="text-green fw-600 font-head">₹{{b.amount | number}}</td>
                <td>
                  <span class="badge" [ngClass]="b.status === 'settled' ? 'badge-success' : 'badge-warn'">
                    {{b.status === 'settled' ? 'Settled' : 'Pending'}}
                  </span>
                </td>
                <td>
                  <button *ngIf="b.status !== 'settled'" class="btn btn-ghost" style="padding:5px 12px;font-size:12px;" (click)="sendReminder(b)">
                    <i class="ti ti-bell"></i> Remind
                  </button>
                  <span *ngIf="b.status === 'settled'" class="text-muted fs-12">✓ Done</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- YOU OWE -->
        <div class="card">
          <div class="card-header">
            <span class="card-title">You Owe</span>
            <span class="badge badge-danger">₹{{totalOwe() | number}} total</span>
          </div>
          <div *ngIf="owe().length === 0" class="empty-state" style="padding:32px;">
            <div class="icon"><i class="ti ti-thumb-up"></i></div>
            <p>You're all settled up!</p>
          </div>
          <table *ngIf="owe().length > 0" class="data-table">
            <thead><tr><th>Member</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              <tr *ngFor="let b of owe()">
                <td>
                  <div class="member-cell">
                    <div class="avatar avatar-sm" [style.background]="b.userColor">{{b.userInitials}}</div>
                    {{b.userName}}
                  </div>
                </td>
                <td class="text-red fw-600 font-head">₹{{b.amount | number}}</td>
                <td>
                  <span class="badge" [ngClass]="b.status === 'settled' ? 'badge-success' : 'badge-danger'">
                    {{b.status === 'settled' ? 'Settled' : 'Pending'}}
                  </span>
                </td>
                <td>
                  <button *ngIf="b.status !== 'settled'" class="btn btn-primary" style="padding:5px 12px;font-size:12px;" (click)="markPaid(b)">
                    <i class="ti ti-check"></i> Pay Now
                  </button>
                  <span *ngIf="b.status === 'settled'" class="text-muted fs-12">✓ Done</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- FULL SETTLEMENT MATRIX -->
      <div class="card" style="margin-top:20px;">
        <div class="card-header">
          <span class="card-title">Settlement Matrix</span>
          <span class="text-muted fs-12">All members balance overview</span>
        </div>
        <table class="data-table">
          <thead>
            <tr>
              <th>Member</th>
              <th>Total Paid</th>
              <th>Total Share</th>
              <th>Net Balance</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let m of matrix()">
              <td>
                <div class="member-cell">
                  <div class="avatar avatar-sm" [style.background]="m.color">{{m.initials}}</div>
                  <div>
                    <div class="fw-500">{{m.name}} <span *ngIf="m.isYou" class="badge badge-info" style="font-size:9px;">You</span></div>
                  </div>
                </div>
              </td>
              <td class="text-green fw-600">₹{{m.paid | number}}</td>
              <td class="text-muted">₹{{m.share | number}}</td>
              <td>
                <span class="fw-600 font-head" [class.text-green]="m.net >= 0" [class.text-red]="m.net < 0">
                  {{m.net >= 0 ? '+' : ''}}₹{{m.net | number}}
                </span>
              </td>
              <td>
                <span class="badge" [ngClass]="m.net >= 0 ? 'badge-success' : 'badge-danger'">
                  {{m.net >= 0 ? 'To Receive' : 'To Pay'}}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

    </div>
  `,
  styles: [`
    .bal-stats { display: grid; grid-template-columns: repeat(3,1fr); gap: 16px; margin-bottom: 24px; }
    .bal-grid  { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .member-cell { display: flex; align-items: center; gap: 10px; }
  `]
})
export class BalancesComponent {
  expSvc = inject(ExpenseService);
  auth = inject(AuthService);
  toast = inject(ToastService);

  receive = signal<Balance[]>([]);
  owe = signal<Balance[]>([]);
  matrix = signal<SettlementMatrixEntry[]>([]);
  loading = signal(false);

  totalReceive = () => this.receive().reduce((s, b) => s + b.amount, 0);
  totalOwe = () => this.owe().reduce((s, b) => s + b.amount, 0);
  netBalance = () => this.totalReceive() - this.totalOwe();

  get currentUserId(): number {
    return this.auth.currentUser()?.id ?? 0;
  }

  constructor() {
    if (this.expSvc.members().length === 0) {
      this.expSvc.loadMembers();
    }
    this.refreshBalances();
  }

  private refreshBalances(): void {
    this.loading.set(true);
    this.expSvc.getBalancesApi(this.currentUserId).subscribe({
      next: (res) => {
        this.receive.set(res.receive ?? []);
        this.owe.set(res.owe ?? []);
        this.matrix.set(res.matrix ?? []);
        this.loading.set(false);
      },
      error: () => {
        this.toast.show('Failed to load balances.', 'error');
        this.loading.set(false);
      },
    });
  }

  sendReminder(b: Balance) {
    this.toast.show(`Reminder sent to ${b.userName} 🔔`, 'success');
  }

  markPaid(b: Balance) {
    this.owe.update((list) =>
      list.map((x) => (x.userId === b.userId ? { ...x, status: 'settled' } : x)),
    );
    this.toast.show(`Marked ₹${b.amount} to ${b.userName} as settled ✓`, 'success');
  }
}
