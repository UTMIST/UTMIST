export const PROFILE_COLUMNS =
  "id,email,name,title,bio,organization,avatar,linkedin,github,twitter,discord,calendly,year,resume_upload,created_at,updated_at";

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  title?: string;
  bio?: string;
  organization?: string;
  avatar?: string;
  linkedin?: string;
  github?: string;
  twitter?: string;
  discord?: string;
  calendly?: string;
  year?: string;
  created_at?: string;
  updated_at?: string;
  resume_upload?: Date;
}

export interface AuthUser {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  name?: string;
}

export interface AuthResponse {
  token: string;
  profile: UserProfile;
  message?: string;
}

export interface AuthError {
  error: string;
}

export type AuthErrorCode = 
  | 'EMAIL_ALREADY_TAKEN'
  | 'EMAIL_NEEDS_CONFIRMATION'
  | 'INVALID_CREDENTIALS'
  | 'WEAK_PASSWORD'
  | 'NETWORK_ERROR'
  | 'UNKNOWN_ERROR';

export interface RegistrationResult {
  requiresEmailConfirmation: boolean;
  message?: string;
  errorCode?: AuthErrorCode;
} 
export type MistyMembership =
  | { linked: false; status: "unlinked" | "unavailable" }
  | { linked: true; status: "active"; canEditWebsite?: true }
  | { linked: true; status: "inactive" | "unavailable" };
