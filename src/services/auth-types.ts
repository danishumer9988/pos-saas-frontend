export interface AuthUser {
  id: string;
  name: string;
  username: string;
  email: string;
  role: string;
  permissions: Record<string, string[]>;
}

export interface SignupPayload {
  companyName: string;
  fullName: string;
  email: string;
  password: string;
}

export interface ProfileUpdatePayload {
  name?: string;
  email?: string;
}