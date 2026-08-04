import { Component, inject, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { TopbarComponent } from '../../../shared/components/topbar/topbar';
import { ExpenseService } from '../../../core/services/expense.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import {
  AddExpenseRequest,
  ExpenseCategory,
  SplitMethod,
} from '../../../core/models/expense.model';

interface MemberSplit {
  id: number;
  username: string;
  avatarInitials: string;
  avatarColor: string;
  included: boolean;
  manual: boolean; // true once the user has typed a custom amount for this member
  amount: number;
}

@Component({
  selector: 'app-add-expense',
  standalone: true,
  imports: [FormsModule, CommonModule, TopbarComponent],
  template: `
    <app-topbar title="Add Expense"></app-topbar>
    <div class="page-wrapper">
      <div class="form-container">
        <div class="card">
          <div class="card-header">
            <span class="card-title">New Expense</span>
            <span class="badge badge-info">
              {{ includedCount() }} of {{ members().length }} members included
            </span>
          </div>

          <form (ngSubmit)="onSubmit()">
            <div class="form-body">
              <div class="form-grid">
                <!-- Amount -->
                <div class="field-group">
                  <label>Amount (₹)</label>
                  <div class="amount-wrap">
                    <span class="currency-prefix">₹</span>
                    <input
                      class="field amount-field"
                      type="number"
                      min="1"
                      [(ngModel)]="form.amount"
                      name="amount"
                      placeholder="0.00"
                      required
                      (input)="onAmountChange()"
                    />
                  </div>
                </div>

                <!-- Category -->
                <div class="field-group">
                  <label>Category</label>
                  <select class="field" [(ngModel)]="form.category" name="category">
                    <option *ngFor="let cat of categories" [value]="cat.value">
                      {{ cat.label }}
                    </option>
                  </select>
                </div>

                <!-- Description -->
                <div class="field-group full">
                  <label>Description</label>
                  <input
                    class="field"
                    type="text"
                    [(ngModel)]="form.description"
                    name="description"
                    placeholder="e.g. Big Basket order, BESCOM electricity bill..."
                    required
                  />
                </div>

                <!-- Paid By -->
                <div class="field-group">
                  <label>Paid By</label>
                  <div class="field paid-by-display">
                    <div class="avatar avatar-xs" [style.background]="currentUserAvatarColor">
                      {{ currentUserInitials }}
                    </div>
                    <span>{{ currentUserName }} (You)</span>
                  </div>
                </div>

                <!-- Date -->
                <div class="field-group">
                  <label>Date</label>
                  <input class="field" type="date" [(ngModel)]="form.date" name="date" required />
                </div>
              </div>

              <!-- CUSTOM SPLIT GRID (editable, removable members) -->
              <div class="split-preview">
                <div class="split-preview-header">
                  <span class="split-preview-title">✏️ Custom Split</span>
                  <span class="text-muted fs-12" [class.text-danger]="!isSplitBalanced()">
                    Assigned: ₹{{ assignedTotal() | number }} / ₹{{ form.amount || 0 | number }}
                  </span>
                </div>

                <div class="split-rows">
                  <div *ngFor="let ms of memberSplits" class="split-row custom-row">
                    <label class="split-user split-user-check">
                      <input
                        type="checkbox"
                        [checked]="ms.included"
                        (change)="toggleMember(ms.id)"
                      />
                      <div class="avatar avatar-sm" [style.background]="ms.avatarColor">
                        {{ ms.avatarInitials }}
                      </div>
                      <span [class.text-muted]="!ms.included">
                        {{ ms.username }}{{ ms.id === currentUserId ? ' (You)' : '' }}
                      </span>
                      <span
                        *ngIf="ms.id === form.paidBy"
                        class="badge badge-info"
                        style="font-size:10px;"
                        >Paid</span
                      >
                    </label>

                    <div class="split-right custom-input-wrap" *ngIf="ms.included">
                      <span class="text-muted fs-12">₹</span>
                      <input
                        class="field split-input"
                        type="number"
                        min="0"
                        [ngModel]="ms.amount"
                        [ngModelOptions]="{ standalone: true }"
                        (input)="onManualAmountChange(ms.id, $event)"
                      />
                      <button
                        type="button"
                        class="btn-remove"
                        title="Remove from split"
                        (click)="removeMember(ms.id)"
                      >
                        <i class="ti ti-x"></i>
                      </button>
                    </div>

                    <span *ngIf="!ms.included" class="text-muted fs-12">Excluded</span>
                  </div>
                </div>

                <div class="split-warning" *ngIf="!isSplitBalanced()">
                  Assigned amounts must add up to the total.
                </div>
              </div>
            </div>
            <!-- /form-body -->

            <div class="form-footer">
              <button
                type="submit"
                class="btn btn-primary"
                [disabled]="loading() || !form.amount || !form.description || !isSplitBalanced()"
              >
                <i class="ti ti-check"></i>
                <span *ngIf="!loading()">Add & Split Expense</span>
                <span *ngIf="loading()">Adding...</span>
              </button>
              <button type="button" class="btn btn-ghost" (click)="router.navigate(['/dashboard'])">
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .form-container {
        max-width: 720px;
      }
      .form-body {
        padding: 24px 24px 0;
      }
      .form-footer {
        padding: 20px 24px 24px;
        display: flex;
        gap: 12px;
      }
      .form-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 0 20px;
      }
      .full {
        grid-column: 1 / -1;
      }

      .amount-wrap {
        position: relative;
      }
      .currency-prefix {
        position: absolute;
        left: 14px;
        top: 50%;
        transform: translateY(-50%);
        color: var(--muted);
        font-size: 15px;
        font-weight: 600;
        pointer-events: none;
      }
      .amount-field {
        padding-left: 28px;
        font-size: 18px;
        font-weight: 600;
      }
      .paid-by-display {
        display: flex;
        align-items: center;
        gap: 8px;
        background: var(--bg3);
        color: var(--muted);
        cursor: not-allowed;
        user-select: none;
      }

      .split-preview {
        background: var(--bg3);
        border: 1px solid var(--border);
        border-radius: var(--rs);
        padding: 16px;
        margin-top: 20px;
      }
      .split-preview-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 12px;
      }
      .split-preview-title {
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.6px;
        color: var(--muted);
        font-weight: 500;
      }
      .split-rows {
      }
      .split-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 0;
        border-bottom: 1px solid var(--border);
        &:last-child {
          border-bottom: none;
        }
      }
      .split-user {
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 13px;
      }
      .split-user-check {
        cursor: pointer;
      }
      .split-user-check input[type='checkbox'] {
        cursor: pointer;
      }
      .split-right {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .split-amt {
        font-size: 14px;
        font-weight: 600;
        color: var(--accent2);
      }

      .custom-row {
        gap: 12px;
      }
      .custom-input-wrap {
        gap: 6px;
      }
      .split-input {
        width: 84px;
        padding: 4px 8px;
        font-size: 13px;
        text-align: right;
      }
      .btn-remove {
        background: transparent;
        border: none;
        color: var(--muted);
        cursor: pointer;
        padding: 4px;
        display: flex;
        align-items: center;
        border-radius: 4px;
        transition: all 0.15s;
        &:hover {
          color: #e5484d;
          background: rgba(229, 72, 77, 0.1);
        }
      }
      .split-warning {
        margin-top: 10px;
        font-size: 12px;
        color: #e5484d;
      }
      .text-danger {
        color: #e5484d !important;
      }
    `,
  ],
})
export class AddExpenseComponent implements OnInit {
  expSvc = inject(ExpenseService);
  auth = inject(AuthService);
  toast = inject(ToastService);
  router = inject(Router);

  members = this.expSvc.members;
  loading = signal(false);

  get currentUserId(): number {
    return this.auth.currentUser()?.id ?? 0;
  }

  ngOnInit(): void {
    if (this.members().length === 0) {
      this.expSvc.loadMembers();
    }
    this.form.paidBy = this.currentUserId;
    this.initMemberSplits();
  }

  form: AddExpenseRequest = {
    amount: 0,
    description: '',
    category: 'Groceries',
    paidBy: 0,
    date: new Date().toISOString().split('T')[0],
    splitMethod: 'custom' as SplitMethod,
  };

  categories = [
    { value: 'Groceries', label: '🛒 Groceries' },
    { value: 'Electricity', label: '⚡ Electricity' },
    { value: 'Rent', label: '🏠 Rent' },
    { value: 'Water', label: '💧 Water' },
    { value: 'Kitchen', label: '🍳 Kitchen' },
    { value: 'Internet', label: '🌐 Internet' },
    { value: 'Other', label: '📦 Other' },
  ];

  // ---- Custom split (removable members) ----
  memberSplits: MemberSplit[] = [];

  private initMemberSplits(): void {
    const memberList = this.members();
    const count = memberList.length || 1;
    const equalShare = Math.round((this.form.amount || 0) / count);

    this.memberSplits = memberList.map((m) => ({
      id: m.id,
      username: m.username,
      avatarInitials: m.avatarInitials ?? '',
      avatarColor: m.avatarColor ?? '',
      included: true,
      manual: false,
      amount: equalShare,
    }));
  }

  get currentUserName(): string {
    return (
      this.members().find((m) => m.id === this.currentUserId)?.username ??
      this.auth.currentUser()?.username ??
      'You'
    );
  }

  get currentUserInitials(): string {
    return this.members().find((m) => m.id === this.currentUserId)?.avatarInitials ?? 'U';
  }

  get currentUserAvatarColor(): string {
    return this.members().find((m) => m.id === this.currentUserId)?.avatarColor ?? 'var(--muted)';
  }
  onAmountChange(): void {
    // Whenever the total amount changes, redistribute across
    // members who haven't manually overridden their share.
    this.recalcCustomSplit();
  }

  includedCount(): number {
    return this.memberSplits.filter((ms) => ms.included).length;
  }

  toggleMember(id: number): void {
    const ms = this.memberSplits.find((x) => x.id === id);
    if (!ms) return;
    ms.included = !ms.included;
    if (!ms.included) {
      ms.manual = false;
      ms.amount = 0;
    }
    this.recalcCustomSplit();
  }

  removeMember(id: number): void {
    const ms = this.memberSplits.find((x) => x.id === id);
    if (!ms) return;
    ms.included = false;
    ms.manual = false;
    ms.amount = 0;
    this.recalcCustomSplit();
  }

  onManualAmountChange(id: number, event: Event): void {
    const value = Number((event.target as HTMLInputElement).value) || 0;
    const ms = this.memberSplits.find((x) => x.id === id);
    if (!ms) return;
    ms.manual = true;
    ms.amount = value;
    this.recalcCustomSplit();
  }

  /** Redistributes the remaining (non-manual) amount evenly among
   *  the included members who haven't been manually edited. */
  private recalcCustomSplit(): void {
    const total = this.form.amount || 0;

    const included = this.memberSplits.filter((ms) => ms.included);
    const manualIncluded = included.filter((ms) => ms.manual);
    const autoIncluded = included.filter((ms) => !ms.manual);

    const manualSum = manualIncluded.reduce((sum, ms) => sum + (ms.amount || 0), 0);
    const remaining = Math.max(total - manualSum, 0);
    const autoShare = autoIncluded.length ? Math.round(remaining / autoIncluded.length) : 0;

    autoIncluded.forEach((ms) => (ms.amount = autoShare));
  }

  assignedTotal(): number {
    return this.memberSplits
      .filter((ms) => ms.included)
      .reduce((sum, ms) => sum + (ms.amount || 0), 0);
  }

  isSplitBalanced(): boolean {
    if (this.includedCount() === 0) return false;
    const target = this.form.amount || 0;
    return Math.abs(this.assignedTotal() - target) <= 1; // allow rounding slack of ₹1
  }

  // async onSubmit(): Promise<void> {
  //   if (!this.form.amount || !this.form.description) return;
  //   if (!this.isSplitBalanced()) {
  //     this.toast.show('Split amounts don\u2019t add up correctly.', 'error');
  //     return;
  //   }
  //   this.loading.set(true);

  //   const customSplits = this.memberSplits
  //     .filter((ms) => ms.included)
  //     .map((ms) => ({ userId: ms.id, amount: ms.amount }));

  //   this.expSvc.addExpense({ ...this.form, customSplits });

  //   this.toast.show('Expense added and split among members! 💸', 'success');
  //   this.loading.set(false);
  //   this.router.navigate(['/dashboard']);
  // }
  onSubmit(): void {
  if (!this.form.amount || !this.form.description) return;
  if (!this.isSplitBalanced()) {
    this.toast.show('Split amounts don\u2019t add up correctly.', 'error');
    return;
  }
  this.loading.set(true);

  const customSplits = this.memberSplits
    .filter((ms) => ms.included)
    .map((ms) => ({ userId: ms.id, amount: ms.amount }));

 this.expSvc.addExpense(
  { ...this.form, customSplits },
  this.currentUserId,
  () => {
    this.toast.show('Expense added and split among members! 💸', 'success');
    this.loading.set(false);
    this.router.navigate(['/dashboard']);
  },
  (msg) => {
    this.toast.show(msg, 'error');
    this.loading.set(false);
  },
);
}
}
