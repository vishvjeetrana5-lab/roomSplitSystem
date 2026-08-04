import { Injectable, signal } from '@angular/core';
import {
  Expense,
  ExpenseSplit,
  AddExpenseRequest,
  DashboardStats,
  Balance,
  CategoryBreakdown,
  CATEGORY_META,
  ApiExpense,
  ApiExpenseResponse,
  ExpenseCategory,
  SplitMethod,
  SplitStatus,
  DashboardApiResponse,
  ReportApiResponse,
  BalancesApiResponse,
} from '../models/expense.model';
import { User, ApiUser, ApiUsersResponse } from '../models/user.model';
import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';

const AVATAR_COLORS = [
  'linear-gradient(135deg,#2563eb,#16a34a)',
  'linear-gradient(135deg,#16a34a,#eab308)',
  'linear-gradient(135deg,#eab308,#2563eb)',
  'linear-gradient(135deg,#2563eb,#7c3aed)',
  'linear-gradient(135deg,#16a34a,#2563eb)',
];

@Injectable({ providedIn: 'root' })
export class ExpenseService {
  private http = inject(HttpClient);
  private readonly API = environment.apiUrl;

  // Real members loaded from the backend
  members = signal<User[]>([]);

  // Real expenses loaded from the backend
  expenses = signal<Expense[]>([]);

  // ─── MEMBERS / USERS ────────────────────────────────────────────────────

  // GET /api/Setting/allUsers
  // Response: { message, status, timestamp, users: [{ id, name, email, phoneNumber, createdAt }] }
  getAllUsers() {
    return this.http.get<ApiUsersResponse>(`${this.API}/Setting/allUsers`);
  }

  // Fetches users from the backend and stores them as members
  loadMembers(): void {
    this.getAllUsers().subscribe({
      next: (res) => {
        const users = (res?.users ?? []).map((u, i) => this.mapApiUser(u, i));
        this.members.set(users);
      },
      error: () => {
        this.members.set([]);
      },
    });
  }

  private mapApiUser(u: ApiUser, index: number): User {
    const name = (u.name || '').trim();
    const initials = name
      ? name
          .split(/\s+/)
          .map((p) => p[0])
          .slice(0, 2)
          .join('')
          .toUpperCase()
      : 'U';
    return {
      id: u.id,
      username: name,
      email: u.email,
      mobile: u.phoneNumber,
      avatarInitials: initials,
      avatarColor: AVATAR_COLORS[index % AVATAR_COLORS.length],
    };
  }

  // ─── EXPENSES ───────────────────────────────────────────────────────────

  // GET /api/expenses
  // Response: { status, message, expenses: [...] }
  getAllExpenses(userId: number) {
  return this.http.get<ApiExpenseResponse>(`${this.API}/expenses`, {
    params: { userId },
  });
}

  addExpenseApi(req: AddExpenseRequest) {
  return this.http.post<ApiExpenseResponse>(`${this.API}/expenses`, req);
}
addExpense(
  req: AddExpenseRequest,
  userId: number,
  onSuccess?: () => void,
  onError?: (msg: string) => void,
): void {
  this.addExpenseApi(req).subscribe({
    next: (res) => {
      if (res?.expense) {
        const mapped = this.mapApiExpense(res.expense);
        this.expenses.set([mapped, ...this.expenses()]);
      } else {
        this.loadExpenses(userId);
      }
      onSuccess?.();
    },
    error: (err) => {
      const msg = err?.error?.message || 'Failed to add expense.';
      onError?.(msg);
    },
  });
}

// Loads expenses from the backend and stores them in the `expenses` signal
loadExpenses(userId: number): void {
  this.getAllExpenses(userId).subscribe({
    next: (res) => {
      const list = (res?.expenses ?? []).map((e) => this.mapApiExpense(e));
      this.expenses.set(list);
    },
    error: () => {
      this.expenses.set([]);
    },
  });
}

  private mapApiExpense(e: ApiExpense): Expense {
    const memberColorById = new Map<number, string>();
    this.members().forEach((m, i) =>
      memberColorById.set(m.id, m.avatarColor || AVATAR_COLORS[i % AVATAR_COLORS.length]),
    );

    const splits: ExpenseSplit[] = (e.splits ?? []).map((s) => {
      const member = this.members().find((m) => m.id === s.userId);
      return {
        id: s.id,
        expenseId: s.expenseId,
        userId: s.userId,
        userName: s.userName ?? member?.username,
        userInitials: member?.avatarInitials,
        userColor: member?.avatarColor ?? memberColorById.get(s.userId),
        shareAmount: s.shareAmount,
        status: (s.status?.toLowerCase() === 'paid' ? 'paid' : 'unpaid') as SplitStatus,
      };
    });

    return {
      id: e.id,
      amount: e.amount,
      description: e.description,
      category: e.category as ExpenseCategory,
      paidBy: e.paidBy,
      paidByName: e.paidByName,
      date: e.date,
      splitMethod: (e.splitMethod?.toLowerCase() as SplitMethod) ?? 'equal',
      splits,
      totalMembers: e.totalMembers ?? splits.length,
    };
  }
  mapApiExpensePublic(e: ApiExpense): Expense {
    return this.mapApiExpense(e);
  }
  getExpenses(): Expense[] {
    return this.expenses();
  }

  // ─── DASHBOARD / STATS (derived from real expenses) ───────────────────

getDashboardStats(currentUserId: number): DashboardStats {
    const allExpenses = this.expenses();
    let totalSpent = 0,
      totalOwed = 0,
      totalToReceive = 0;
    let settled = 0,
      pending = 0;

    allExpenses.forEach((e) => {
      const mySplit = e.splits?.find((s) => s.userId === currentUserId);
      if (mySplit) {
        if (e.paidBy === currentUserId) {
          totalSpent += e.amount;
          e.splits
            ?.filter((s) => s.userId !== currentUserId && s.status === 'unpaid')
            .forEach((s) => (totalToReceive += s.shareAmount));
        } else {
          if (mySplit.status === 'unpaid') {
            totalOwed += mySplit.shareAmount;
            pending++;
          } else settled++;
        }
      }
    });

    return {
      totalSpent,
      totalOwed,
      totalToReceive,
      netBalance: totalToReceive - totalOwed,
      monthlyExpenses: allExpenses.length,
      settledCount: settled,
      pendingCount: pending,
      memberCount: this.members().length,
    };
  }

  getBalances(): { owe: Balance[]; receive: Balance[] } {
    const currentUserId = this.members()[0]?.id ?? 0;
    const owedByMe: Record<number, number> = {};
    const owedToMe: Record<number, number> = {};

    this.expenses().forEach((e) => {
      const mySplit = e.splits?.find((s) => s.userId === currentUserId);

      if (e.paidBy === currentUserId) {
        // Others owe me their unpaid shares
        e.splits
          ?.filter((s) => s.userId !== currentUserId && s.status === 'unpaid')
          .forEach((s) => (owedToMe[s.userId] = (owedToMe[s.userId] || 0) + s.shareAmount));
      } else if (mySplit && mySplit.status === 'unpaid') {
        // I owe the person who paid
        owedByMe[e.paidBy] = (owedByMe[e.paidBy] || 0) + mySplit.shareAmount;
      }
    });

    const findMember = (id: number) => this.members().find((m) => m.id === id);

    const receive: Balance[] = Object.entries(owedToMe).map(([userId, amount]) => {
      const m = findMember(+userId);
      return {
        userId: +userId,
        userName: m?.username || 'Unknown',
        userInitials: m?.avatarInitials || '?',
        userColor: m?.avatarColor || AVATAR_COLORS[0],
        amount,
        direction: 'receive' as const,
        status: 'pending' as const,
      };
    });

    const owe: Balance[] = Object.entries(owedByMe).map(([userId, amount]) => {
      const m = findMember(+userId);
      return {
        userId: +userId,
        userName: m?.username || 'Unknown',
        userInitials: m?.avatarInitials || '?',
        userColor: m?.avatarColor || AVATAR_COLORS[0],
        amount,
        direction: 'owe' as const,
        status: 'pending' as const,
      };
    });

    return { owe, receive };
  }

  getCategoryBreakdown(): CategoryBreakdown[] {
    const totals: Partial<Record<string, number>> = {};
    this.expenses().forEach((e) => {
      totals[e.category] = (totals[e.category] || 0) + e.amount;
    });
    const grand = Object.values(totals).reduce((a, b) => a! + b!, 0) || 1;
    return Object.entries(totals)
      .sort(([, a], [, b]) => b! - a!)
      .map(([cat, amt]) => ({
        category: cat as any,
        amount: amt!,
        percentage: Math.round((amt! / grand) * 100),
        color: (CATEGORY_META as Record<string, any>)[cat]?.colorVar || 'var(--muted)',
      }));
  }
  // GET /api/dashboard
  // Response: { status, message, stats, recentExpenses: [...], categoryBreakdown: [...] }
 getDashboardApi(userId: number) {
  return this.http.get<DashboardApiResponse>(
    `${this.API}/dashboard?userId=${userId}`
  );
}
  // GET /api/expenses/report?fromDate=...&toDate=...&userId=... (userId optional)
  getReportApi(fromDate: string, toDate: string, userId: number) {
  const params: any = { fromDate, toDate, userId };
  return this.http.get<ReportApiResponse>(`${this.API}/expenses/report`, { params });
}
  // DELETE /api/expenses/{id}
  deleteExpenseApi(id: number) {
    return this.http.delete<{ status: number; message: string }>(`${this.API}/expenses/${id}`);
  }

  // Deletes an expense via the backend, then removes it from local state
  deleteExpense(id: number, onSuccess?: () => void, onError?: (msg: string) => void): void {
    this.deleteExpenseApi(id).subscribe({
      next: () => {
        this.expenses.set(this.expenses().filter((e) => e.id !== id));
        onSuccess?.();
      },
      error: (err) => {
        const msg = err?.error?.message || 'Failed to delete expense.';
        onError?.(msg);
      },
    });
  }
  getBalancesApi(userId: number) {
  return this.http.get<BalancesApiResponse>(`${this.API}/balances`, {
    params: { userId },
  });
}
}
