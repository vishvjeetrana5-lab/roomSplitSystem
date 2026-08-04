import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TopbarComponent } from '../../shared/components/topbar/topbar';
import { StatCardComponent } from '../../shared/components/stat-card/stat-card';
import { ExpenseService } from '../../core/services/expense.service';
import { AuthService } from '../../core/services/auth.service';
import { DashboardStats, Expense, CategoryBreakdown, CATEGORY_META } from '../../core/models/expense.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, TopbarComponent, StatCardComponent],
  template: `
    <app-topbar title="Dashboard"></app-topbar>
    <div class="page-wrapper">

      <!-- STATS -->
      <div class="stats-grid">
        <app-stat-card label="Total Spent"    [value]="stats().totalSpent"      icon="ti-wallet"      color="blue"   trend="This month"  trendDir="up"></app-stat-card>
        <app-stat-card label="Amount Owed"    [value]="stats().totalOwed"       icon="ti-arrow-down"  color="red"    trend="You owe"     trendDir="down" valueColor="var(--danger)"></app-stat-card>
        <app-stat-card label="To Receive"     [value]="stats().totalToReceive"  icon="ti-arrow-up"    color="green"  trend="Pending"     trendDir="up"   valueColor="var(--accent2)"></app-stat-card>
        <app-stat-card label="Net Balance"    [value]="stats().netBalance"      icon="ti-trending-up" color="purple" [trend]="stats().netBalance >= 0 ? 'In your favour' : 'Against you'" valueColor="var(--purple)"></app-stat-card>
      </div>

      <div class="dash-grid">
        <!-- RECENT TRANSACTIONS -->
        <div class="card">
          <div class="card-header">
            <span class="card-title">Recent Transactions</span>
            <a routerLink="/expenses/history" class="link">View all →</a>
          </div>
          <div class="txn-list">
            <div *ngFor="let exp of recentExpenses()" class="txn-item">
              <div class="icon-box icon-box-md" [ngClass]="getCatClass(exp.category)">
                <i class="ti {{getCatIcon(exp.category)}}"></i>
              </div>
              <div class="txn-info">
                <div class="txn-name">{{exp.description}}</div>
                <div class="txn-meta">Paid by {{exp.paidByName}} · {{exp.date | date:'d MMM'}}</div>
              </div>
              <div class="txn-amount">
                <div class="txn-amt" [class.credit]="exp.paidBy === currentUserId" [class.debit]="exp.paidBy !== currentUserId">
                  ₹{{exp.amount | number}}
                </div>
                <div class="txn-share">₹{{getMyShare(exp) | number}} each</div>
              </div>
            </div>
          </div>
        </div>

        <!-- RIGHT COLUMN -->
        <div class="right-col">
          <!-- SPENDING BREAKDOWN -->
          <div class="card">
            <div class="card-header">
              <span class="card-title">Spending by Category</span>
            </div>
            <div style="padding: 16px 20px;">
              <div *ngFor="let item of breakdown()" class="progress-row">
                <span class="label">{{item.category}}</span>
                <div class="bar-bg">
                  <div class="bar-fill" [style.width.%]="item.percentage" [style.background]="item.color"></div>
                </div>
                <span class="val" [style.color]="item.color">₹{{item.amount | number}}</span>
              </div>
            </div>
          </div>

          <!-- QUICK SUMMARY -->
          <div class="card" style="margin-top:16px;">
            <div class="card-header"><span class="card-title">Month Summary</span></div>
            <div class="summary-list">
              <div class="sum-row">
                <span class="text-muted fs-12">Total Roommates</span>
                <span class="fw-600">{{stats().memberCount}} members</span>
              </div>
              <div class="sum-row">
                <span class="text-muted fs-12">Expenses This Month</span>
                <span class="fw-600">{{stats().monthlyExpenses}} entries</span>
              </div>
              <div class="sum-row">
                <span class="text-muted fs-12">Settled</span>
                <span class="fw-600 text-green">{{stats().settledCount}} settled</span>
              </div>
              <div class="sum-row">
                <span class="text-muted fs-12">Pending</span>
                <span class="fw-600 text-red">{{stats().pendingCount}} pending</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dash-grid { display: grid; grid-template-columns: 1fr 360px; gap: 20px; }
    .right-col  { display: flex; flex-direction: column; }

    .txn-list {}
    .txn-item {
      display: flex; align-items: center; gap: 14px;
      padding: 13px 20px;
      border-bottom: 1px solid var(--border);
      transition: background 0.1s;
      &:last-child { border-bottom: none; }
      &:hover { background: rgba(255,255,255,0.02); }
    }
    .txn-info { flex: 1; min-width: 0; }
    .txn-name { font-size: 13.5px; font-weight: 500; margin-bottom: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .txn-meta { font-size: 11.5px; color: var(--muted); }
    .txn-amount { text-align: right; flex-shrink: 0; }
    .txn-amt  { font-size: 14px; font-weight: 600; font-family: var(--font-head); &.credit { color: var(--accent2); } &.debit { color: var(--danger); } }
    .txn-share { font-size: 11px; color: var(--muted); margin-top: 1px; }

    .summary-list { padding: 4px 0; }
    .sum-row {
      display: flex; justify-content: space-between; align-items: center;
      padding: 10px 20px;
      border-bottom: 1px solid rgba(255,255,255,0.03);
      &:last-child { border-bottom: none; }
    }
  `]
})
export class DashboardComponent implements OnInit {
  expSvc = inject(ExpenseService);
  auth   = inject(AuthService);

  stats          = signal<DashboardStats>({ totalSpent:0, totalOwed:0, totalToReceive:0, netBalance:0, monthlyExpenses:0, settledCount:0, pendingCount:0, memberCount:0 });
  recentExpenses = signal<Expense[]>([]);
  breakdown      = signal<CategoryBreakdown[]>([]);
  loading        = signal(true);

  get currentUserId(): number {
    return this.auth.currentUser()?.id ?? 0;
  }

  ngOnInit(): void {
    // Members are still needed to resolve avatar colors/initials on each split
    if (this.expSvc.members().length === 0) {
      this.expSvc.loadMembers();
    }
    this.loadDashboard();
  }

   private loadDashboard(): void {
    this.loading.set(true);
    this.expSvc.getDashboardApi(this.currentUserId).subscribe({
      next: (res) => {
        this.stats.set(res.stats);
        this.recentExpenses.set((res.recentExpenses ?? []).map(e => this.expSvc.mapApiExpensePublic(e)));
        this.breakdown.set((res.categoryBreakdown ?? []).map(item => ({
          category: item.category as any,
          amount: item.amount,
          percentage: item.percentage,
          color: (CATEGORY_META as Record<string, any>)[item.category]?.colorVar || 'var(--muted)'
        })));
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  getCatIcon(cat: string): string { return (CATEGORY_META as Record<string, any>)[cat]?.icon || 'ti-package'; }
  getCatClass(cat: string): string {
    const map: any = { Groceries:'green', Electricity:'warn', Rent:'purple', Water:'blue', Kitchen:'warn', Internet:'blue', Other:'gray' };
    return map[cat] || 'gray';
  }
  getMyShare(exp: Expense): number {
    return exp.splits?.find(s => s.userId === this.currentUserId)?.shareAmount
      ?? Math.round(exp.amount / (exp.totalMembers || 1));
  }
}