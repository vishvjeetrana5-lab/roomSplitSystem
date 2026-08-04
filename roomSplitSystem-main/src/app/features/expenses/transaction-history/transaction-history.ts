import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TopbarComponent } from '../../../shared/components/topbar/topbar';
import { ExpenseService } from '../../../core/services/expense.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { Expense, ExpenseCategory, CATEGORY_META } from '../../../core/models/expense.model';

@Component({
  selector: 'app-transaction-history',
  standalone: true,
  imports: [CommonModule, FormsModule, TopbarComponent],
  template: `
    <app-topbar title="Transaction History"></app-topbar>
    <div class="page-wrapper">
      <!-- FILTERS -->
      <div class="filter-bar">
        <div class="chips-row" style="margin-bottom:0;flex:1;flex-wrap:wrap;">
          <div
            class="chip"
            [class.active]="activeCategory() === ''"
            (click)="activeCategory.set('')"
          >
            All ({{ allExpenses().length }})
          </div>
          <div
            *ngFor="let cat of categoryList"
            class="chip"
            [class.active]="activeCategory() === cat"
            (click)="activeCategory.set(cat)"
          >
            {{ cat }}
          </div>
        </div>
        <div class="filter-inputs">
          <input
            class="field"
            style="width:190px;"
            type="text"
            [(ngModel)]="searchTerm"
            placeholder="🔍 Search..."
          />
          <select class="field" style="width:150px;" [(ngModel)]="selectedMember">
            <option value="">All Members</option>
            <option *ngFor="let m of members()" [value]="m.id">{{ m.username }}</option>
          </select>
          <select class="field" style="width:130px;" [(ngModel)]="sortBy">
            <option value="date">Latest First</option>
            <option value="amount_desc">Highest Amount</option>
            <option value="amount_asc">Lowest Amount</option>
          </select>
        </div>
      </div>

      <!-- EXPENSE TABLE -->
      <div class="card">
        <div class="card-header">
          <span class="card-title">All Transactions</span>
          <span class="text-muted fs-12"
            >{{ filtered().length }} of {{ allExpenses().length }} expenses</span
          >
        </div>

        <div *ngIf="filtered().length === 0" class="empty-state">
          <div class="icon"><i class="ti ti-receipt-off"></i></div>
          <h3>No transactions found</h3>
          <p>Try changing your filters or add a new expense</p>
        </div>

        <table *ngIf="filtered().length > 0" class="data-table">
          <thead>
            <tr>
              <th>Description</th>
              <th>Category</th>
              <th>Paid By</th>
              <th>Date</th>
              <th>Amount</th>
              <th>Your Share</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let exp of filtered()">
              <td>
                <div class="exp-name-cell">
                  <div class="icon-box icon-box-sm" [ngClass]="getCatClass(exp.category)">
                    <i class="ti {{ getCatIcon(exp.category) }}"></i>
                  </div>
                  <span>{{ exp.description }}</span>
                </div>
              </td>
              <td>
                <span class="badge" [ngClass]="getCatBadge(exp.category)">{{ exp.category }}</span>
              </td>
              <td>
                <div class="paid-by-cell">
                  <div class="avatar avatar-xs" [style.background]="getMemberColor(exp.paidBy)">
                    {{ getMemberInitials(exp.paidBy) }}
                  </div>
                  {{ exp.paidByName }}
                </div>
              </td>
              <td class="text-muted">{{ exp.date | date: 'd MMM yyyy' }}</td>
              <td>
                <span
                  class="fw-600 font-head"
                  [class.text-green]="exp.paidBy === currentUserId"
                  [class.text-red]="exp.paidBy !== currentUserId"
                >
                  ₹{{ exp.amount | number }}
                </span>
              </td>
              <td class="text-muted">₹{{ getMyShare(exp) | number }}</td>
              <td>
                <span
                  class="badge"
                  [ngClass]="exp.paidBy === currentUserId ? 'badge-success' : getMyStatus(exp)"
                >
                  {{ exp.paidBy === currentUserId ? 'You paid' : getMyStatusLabel(exp) }}
                </span>
              </td>
              <td>
                <button
                  *ngIf="exp.paidBy === currentUserId"
                  type="button"
                  class="btn-icon-delete"
                  title="Delete expense"
                  [disabled]="deletingId() === exp.id"
                  (click)="requestDelete(exp)"
                >
                  <i class="ti ti-trash"></i>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- DELETE CONFIRMATION MODAL -->
      <div *ngIf="pendingDelete()" class="modal-overlay" (click)="cancelDelete()">
        <div class="modal-box" (click)="$event.stopPropagation()">
          <div class="modal-icon"><i class="ti ti-alert-triangle"></i></div>
          <h3 class="modal-title">Delete this expense?</h3>
          <p class="modal-body">
            "{{ pendingDelete()?.description }}" (₹{{ pendingDelete()?.amount | number }}) will be
            permanently removed. This cannot be undone.
          </p>
          <div class="modal-actions">
            <button type="button" class="btn btn-ghost" (click)="cancelDelete()">
              No, keep it
            </button>
            <button
              type="button"
              class="btn btn-danger"
              [disabled]="deletingId() !== null"
              (click)="confirmDelete()"
            >
              <span *ngIf="deletingId() === null">Yes, delete</span>
              <span *ngIf="deletingId() !== null">Deleting...</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .filter-bar {
        display: flex;
        align-items: flex-start;
        gap: 16px;
        margin-bottom: 18px;
        flex-wrap: wrap;
      }
      .filter-inputs {
        display: flex;
        gap: 10px;
        flex-shrink: 0;
        align-items: center;
      }
      .exp-name-cell {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .paid-by-cell {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .btn-icon-delete {
        background: transparent;
        border: none;
        color: var(--muted);
        cursor: pointer;
        padding: 6px;
        display: flex;
        align-items: center;
        border-radius: 4px;
        transition: all 0.15s;
        &:hover:not(:disabled) {
          color: #e5484d;
          background: rgba(229, 72, 77, 0.1);
        }
        &:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }
      }

      .modal-overlay {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1000;
      }
      .modal-box {
        background: var(--bg2, #fff);
        border-radius: var(--rs, 10px);
        padding: 28px;
        max-width: 380px;
        width: 90%;
        text-align: center;
        box-shadow: 0 10px 40px rgba(0, 0, 0, 0.25);
      }
      .modal-icon {
        font-size: 32px;
        color: #e5484d;
        margin-bottom: 12px;
      }
      .modal-title {
        font-size: 16px;
        font-weight: 700;
        margin: 0 0 8px;
      }
      .modal-body {
        font-size: 13.5px;
        color: var(--muted);
        margin: 0 0 20px;
        line-height: 1.5;
      }
      .modal-actions {
        display: flex;
        gap: 10px;
        justify-content: center;
      }
      .btn-danger {
        background: #e5484d;
        color: #fff;
        border: none;
        padding: 9px 16px;
        border-radius: 8px;
        font-weight: 600;
        cursor: pointer;
        &:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
      }
    `,
  ],
})
export class TransactionHistoryComponent implements OnInit {
  expSvc = inject(ExpenseService);
  auth = inject(AuthService);
  toast = inject(ToastService);

  members = this.expSvc.members;
  allExpenses = this.expSvc.expenses;

  pendingDelete = signal<Expense | null>(null);
  deletingId = signal<number | null>(null);

  get currentUserId(): number {
    return this.auth.currentUser()?.id ?? 0;
  }

 ngOnInit(): void {
  if (this.members().length === 0) {
    this.expSvc.loadMembers();
  }
  this.expSvc.loadExpenses(this.currentUserId);
}

  searchTerm = '';
  selectedMember = '';
  sortBy = 'date';
  activeCategory = signal('');

  categoryList: ExpenseCategory[] = [
    'Groceries',
    'Electricity',
    'Rent',
    'Water',
    'Kitchen',
    'Internet',
    'Other',
  ];

  filtered = computed(() => {
    let list = [...this.allExpenses()];
    if (this.activeCategory()) list = list.filter((e) => e.category === this.activeCategory());
    if (this.searchTerm) {
      const q = this.searchTerm.toLowerCase();
      list = list.filter(
        (e) => e.description.toLowerCase().includes(q) || e.paidByName?.toLowerCase().includes(q),
      );
    }
    if (this.selectedMember) list = list.filter((e) => e.paidBy === +this.selectedMember);
    if (this.sortBy === 'amount_desc') list.sort((a, b) => b.amount - a.amount);
    else if (this.sortBy === 'amount_asc') list.sort((a, b) => a.amount - b.amount);
    else list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return list;
  });

  // ---- Delete flow ----
  requestDelete(exp: Expense): void {
    this.pendingDelete.set(exp);
  }

  cancelDelete(): void {
    if (this.deletingId() !== null) return; // don't allow closing mid-request
    this.pendingDelete.set(null);
  }

  confirmDelete(): void {
    const exp = this.pendingDelete();
    if (!exp) return;

    this.deletingId.set(exp.id);
    this.expSvc.deleteExpense(
      exp.id,
      () => {
        this.toast.show('Expense deleted.', 'success');
        this.deletingId.set(null);
        this.pendingDelete.set(null);
      },
      (msg) => {
        this.toast.show(msg, 'error');
        this.deletingId.set(null);
      },
    );
  }

  getCatIcon(cat: string) {
    return (CATEGORY_META as Record<string, any>)[cat]?.icon || 'ti-package';
  }
  getCatClass(cat: string) {
    const m: any = {
      Groceries: 'green',
      Electricity: 'warn',
      Rent: 'purple',
      Water: 'blue',
      Kitchen: 'warn',
      Internet: 'blue',
      Other: 'gray',
    };
    return m[cat] || 'gray';
  }
  getCatBadge(cat: string) {
    const m: any = {
      Groceries: 'badge-success',
      Electricity: 'badge-warn',
      Rent: 'badge-purple',
      Water: 'badge-info',
      Kitchen: 'badge-warn',
      Internet: 'badge-info',
      Other: '',
    };
    return m[cat] || '';
  }
  getMyShare(exp: Expense) {
    const count = exp.totalMembers || this.members().length || 1;
    return (
      exp.splits?.find((s) => s.userId === this.currentUserId)?.shareAmount ??
      Math.round(exp.amount / count)
    );
  }
  getMyStatus(exp: Expense) {
    const s = exp.splits?.find((sp) => sp.userId === this.currentUserId)?.status;
    return s === 'paid' ? 'badge-success' : 'badge-warn';
  }
  getMyStatusLabel(exp: Expense) {
    const s = exp.splits?.find((sp) => sp.userId === this.currentUserId)?.status;
    return s === 'paid' ? 'Settled' : `Owe ₹${this.getMyShare(exp)}`;
  }
  getMemberColor(id: number) {
    return this.members().find((m) => m.id === id)?.avatarColor || '';
  }
  getMemberInitials(id: number) {
    return this.members().find((m) => m.id === id)?.avatarInitials || '?';
  }
}
