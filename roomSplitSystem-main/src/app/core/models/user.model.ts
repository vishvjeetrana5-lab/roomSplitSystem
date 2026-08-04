export interface User {
  id: number;
  username: string;
  email: string;
  mobile: string;
  avatarInitials?: string;
  avatarColor?: string;
  totalSpent?: number;
  totalOwed?: number;
  totalToReceive?: number;
  netBalance?: number;
}

// Shape returned directly by the backend (GET /api/Setting/allUsers)
export interface ApiUser {
  id: number;
  name: string;
  email: string;
  phoneNumber: string;
  createdAt: string;
}

export interface ApiUsersResponse {
  message: string;
  status: number;
  timestamp: string;
  users: ApiUser[];
}

export interface AuthRequest {
  mobile: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  mobile: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  expirationTime?: string;
  user?: User;
}
