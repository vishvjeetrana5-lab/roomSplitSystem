import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TopbarComponent } from '../../shared/components/topbar/topbar';
import { ExpenseService } from '../../core/services/expense.service';
import { ToastService } from '../../core/services/toast.service';
import { Expense, CategoryBreakdown, CATEGORY_META } from '../../core/models/expense.model';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, TopbarComponent],
  template: `
    <app-topbar title="Reports"></app-topbar>
    <div class="page-wrapper">

      <!-- FILTER BAR -->
      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <span class="card-title">Generate Report</span>
        </div>
        <div class="report-filter-body">
          <div class="field-group">
            <label>From Date</label>
            <input class="field" type="date" [(ngModel)]="fromDate" name="fromDate" />
          </div>
          <div class="field-group">
            <label>To Date</label>
            <input class="field" type="date" [(ngModel)]="toDate" name="toDate" />
          </div>
          <div class="field-group">
            <label>Member</label>
            <select class="field" [(ngModel)]="selectedMember" name="selectedMember">
              <option value="">All Members</option>
              <option *ngFor="let m of members()" [value]="m.id">{{m.username}}</option>
            </select>
          </div>
          <button type="button" class="btn btn-primary" [disabled]="loading()" (click)="generateReport()">
            <i class="ti ti-report-analytics"></i>
            <span *ngIf="!loading()">Generate Report</span>
            <span *ngIf="loading()">Loading...</span>
          </button>
        </div>
      </div>

      <!-- REPORT RESULTS -->
      <ng-container *ngIf="generated()">
        <div class="stats-grid" style="margin-bottom:20px;">
          <div class="card stat-mini">
            <span class="text-muted fs-12">Total Spent</span>
            <div class="stat-mini-val">₹{{totalAmount() | number}}</div>
          </div>
          <div class="card stat-mini">
            <span class="text-muted fs-12">Total Expenses</span>
            <div class="stat-mini-val">{{totalExpenses()}}</div>
          </div>
          <div class="card stat-mini">
            <span class="text-muted fs-12">Date Range</span>
            <div class="stat-mini-val" style="font-size:13px;">{{fromDate | date:'d MMM'}} – {{toDate | date:'d MMM yyyy'}}</div>
          </div>
        </div>

        <div class="dash-grid" style="display:grid; grid-template-columns: 1fr 360px; gap:20px;">
          <!-- EXPENSE LIST -->
          <div class="card">
            <div class="card-header">
              <span class="card-title">Expenses in Range</span>
              <span class="text-muted fs-12">{{expenses().length}} entries</span>
            </div>

            <div *ngIf="expenses().length === 0" class="empty-state">
              <div class="icon"><i class="ti ti-receipt-off"></i></div>
              <h3>No expenses found</h3>
              <p>Try a different date range</p>
            </div>

            <table *ngIf="expenses().length > 0" class="data-table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Paid By</th>
                  <th>Date</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let exp of expenses()">
                  <td>
                    <div class="exp-name-cell">
                      <div class="icon-box icon-box-sm" [ngClass]="getCatClass(exp.category)">
                        <i class="ti {{getCatIcon(exp.category)}}"></i>
                      </div>
                      <span>{{exp.description}}</span>
                    </div>
                  </td>
                  <td><span class="badge">{{exp.category}}</span></td>
                  <td>{{exp.paidByName}}</td>
                  <td class="text-muted">{{exp.date | date:'d MMM yyyy'}}</td>
                  <td class="fw-600 font-head">₹{{exp.amount | number}}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- CATEGORY BREAKDOWN -->
          <div class="card">
            <div class="card-header">
              <span class="card-title">Spending by Category</span>
            </div>
            <div style="padding: 16px 20px;">
              <div *ngIf="breakdown().length === 0" class="text-muted fs-12">No data for this range.</div>
              <div *ngFor="let item of breakdown()" class="progress-row">
                <span class="label">{{item.category}}</span>
                <div class="bar-bg">
                  <div class="bar-fill" [style.width.%]="item.percentage" [style.background]="item.color"></div>
                </div>
                <span class="val" [style.color]="item.color">₹{{item.amount | number}}</span>
              </div>
            </div>
          </div>
        </div>
      </ng-container>

    </div>
  `,
  styles: [`
    .report-filter-body {
      display: flex; align-items: flex-end; gap: 16px;
      padding: 20px 24px; flex-wrap: wrap;
    }
    .field-group label { display:block; font-size:12px; font-weight:600; color:var(--muted); margin-bottom:6px; }
    .stat-mini { padding: 16px 20px; }
    .stat-mini-val { font-size: 20px; font-weight: 700; font-family: var(--font-head); margin-top: 4px; }
    .exp-name-cell { display: flex; align-items: center; gap: 10px; }
  `]
})
export class ReportsComponent implements OnInit {
  expSvc = inject(ExpenseService);
  toast  = inject(ToastService);
  auth = inject(AuthService);

  members = this.expSvc.members;

  loading   = signal(false);
  generated = signal(false);

  totalAmount   = signal(0);
  totalExpenses = signal(0);
  expenses      = signal<Expense[]>([]);
  breakdown     = signal<CategoryBreakdown[]>([]);

  fromDate = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
  toDate   = new Date().toISOString().split('T')[0];
  selectedMember = '';

  ngOnInit(): void {
    if (this.members().length === 0) {
      this.expSvc.loadMembers();
    }
  }

  generateReport(): void {
  if (!this.fromDate || !this.toDate) {
    this.toast.show('Please select both dates.', 'error');
    return;
  }
  if (this.fromDate > this.toDate) {
    this.toast.show('From date cannot be after To date.', 'error');
    return;
  }

  this.loading.set(true);
  const resolvedUserId = this.auth.currentUser()?.id ?? 0;

  this.expSvc.getReportApi(this.fromDate, this.toDate, resolvedUserId).subscribe({
    next: (res) => {
      this.totalAmount.set(res.totalAmount ?? 0);
      this.totalExpenses.set(res.totalExpenses ?? 0);
      this.expenses.set((res.expenses ?? []).map(e => this.expSvc.mapApiExpensePublic(e)));
      this.breakdown.set((res.categoryBreakdown ?? []).map(item => ({
        category: item.category as any,
        amount: item.amount,
        percentage: item.percentage,
        color: (CATEGORY_META as Record<string, any>)[item.category]?.colorVar || 'var(--muted)'
      })));
      this.generated.set(true);
      this.loading.set(false);
    },
    error: () => {
      this.loading.set(false);
      this.toast.show('Failed to generate report.', 'error');
    }
  });
}

  getCatIcon(cat: string)  { return (CATEGORY_META as Record<string, any>)[cat]?.icon || 'ti-package'; }
  getCatClass(cat: string) {
    const m: any = { Groceries:'green', Electricity:'warn', Rent:'purple', Water:'blue', Kitchen:'warn', Internet:'blue', Other:'gray' };
    return m[cat] || 'gray';
  }
}