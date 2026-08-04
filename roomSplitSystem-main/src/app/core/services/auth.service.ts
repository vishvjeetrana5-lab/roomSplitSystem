import { Injectable, signal, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { User, AuthRequest, RegisterRequest, AuthResponse } from '../models/user.model';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly TOKEN_KEY = 'roomsplit_token';
  private readonly USER_KEY = 'roomsplit_user';
  private readonly API = environment.apiUrl;

  private http = inject(HttpClient);
  private router = inject(Router);

  currentUser = signal<User | null>(this.loadUser());
  isLoggedIn = signal<boolean>(!!this.loadToken());

  // ─── REGISTER ─────────────────────────────────────────────────────────────
  // POST http://localhost:6060/api/auth/register
  // Body: { username, email, mobile, password }
  async register(req: RegisterRequest): Promise<void> {
    try {
      const res = await firstValueFrom(
        this.http.post<any>(`${this.API}/auth/register`, {
          name: req.username,
          email: req.email,
          phoneNumber: req.mobile,
          password: req.password,
        }),
      );

      console.log(res.message);
    } catch (err) {
      throw this.parseError(err);
    }
  }

  // ─── LOGIN ────────────────────────────────────────────────────────────────
  // POST http://localhost:6060/api/auth/login
  // Body: { mobile, password }
  async login(req: AuthRequest): Promise<void> {
    try {
      const res = await firstValueFrom(
        this.http.post<AuthResponse>(`${this.API}/auth/login`, {
          mobile: req.mobile,
          password: req.password,
        }),
      );
      this.handleAuthResponse(res);
    } catch (err) {
      throw this.parseError(err);
    }
  }

  // ─── LOGOUT ───────────────────────────────────────────────────────────────
  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.currentUser.set(null);
    this.isLoggedIn.set(false);
    this.router.navigate(['/auth/login']);
  }

  getProfile() {
    return this.http.get<any>(`${this.API}/Setting/profile`);
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  // ─── PRIVATE HELPERS ──────────────────────────────────────────────────────

  /**
   * Handle the API response.
   * Your Spring Boot may return different shapes — adjust the field names below
   * to match your actual JSON response keys.
   *
   * Expected response shape (adjust if your backend differs):
   * {
   *   "token": "eyJhbGci...",
   *   "user": { "id": 1, "username": "...", "email": "...", "mobile": "..." }
   * }
   *
   * If your backend returns just { "token": "..." } without a user object,
   * we build a minimal User from the register request.
   */
  private handleAuthResponse(res: AuthResponse, fallbackUsername?: string): void {
    const token = res.token || (res as any).accessToken || (res as any).jwt;

    if (!token) {
      throw 'No token received from server';
    }

    let user: User | null = res.user ?? null;

    if (!user || !user.id) {
      // Fallback: decode JWT payload only if backend didn't send a proper user object
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        user = {
          id: payload.id || payload.userId || payload.sub || 0,
          username: payload.username || payload.name || fallbackUsername || 'User',
          email: payload.email || '',
          mobile: payload.mobile || '',
          avatarInitials: (payload.username || fallbackUsername || 'U').slice(0, 2).toUpperCase(),
          avatarColor: 'linear-gradient(135deg, #4f8ef7, #a78bfa)',
        };
      } catch {
        user = {
          id: 0,
          username: fallbackUsername || 'User',
          email: '',
          mobile: '',
          avatarInitials: (fallbackUsername || 'U').slice(0, 2).toUpperCase(),
          avatarColor: 'linear-gradient(135deg, #4f8ef7, #a78bfa)',
        };
      }
    }

    // Ensure avatar fields are present
    if (!user.avatarInitials) {
      user.avatarInitials = (user.username || 'U').slice(0, 2).toUpperCase();
    }
    if (!user.avatarColor) {
      user.avatarColor = 'linear-gradient(135deg, #4f8ef7, #a78bfa)';
    }

    this.setSession(token, user);
  }

  /**
   * Parse HTTP error responses into a user-friendly string.
   * Handles Spring Boot's default error format:
   * { "message": "...", "error": "...", "status": 400 }
   */
  private parseError(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      const body = err.error;

      // Spring Boot error formats
      if (body?.message) return body.message;
      if (body?.error) return body.error;
      if (typeof body === 'string' && body.length < 200) return body;

      // HTTP status fallbacks
      switch (err.status) {
        case 0:
          return 'Cannot connect to server. Make sure the backend is running on port 6060.';
        case 400:
          return 'Invalid request. Please check your details.';
        case 401:
          return 'Invalid credentials. Please try again.';
        case 409:
          return 'Account already exists with this mobile number or email.';
        case 422:
          return 'Validation failed. Please check all fields.';
        case 500:
          return 'Server error. Please try again later.';
        default:
          return `Error ${err.status}: ${err.statusText}`;
      }
    }
    return 'An unexpected error occurred.';
  }

  private setSession(token: string, user: User): void {
    localStorage.setItem(this.TOKEN_KEY, token);
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    this.currentUser.set(user);
    this.isLoggedIn.set(true);
  }

  private loadToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  private loadUser(): User | null {
    const u = localStorage.getItem(this.USER_KEY);
    return u ? JSON.parse(u) : null;
  }
}
