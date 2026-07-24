// ============================================================
// Core Types for Football Match Voting & Cost Splitting System
// ============================================================

export interface CostConfig {
  fieldCost: number;      // Giá sân
  jerseysCost: number;    // Giá áo đá
  ballCost: number;       // Giá bóng
  otherCosts: number;     // Phụ phí khác
}

export interface PaymentConfig {
  bankName: string;           // Tên ngân hàng
  accountNumber: string;      // Số tài khoản
  accountHolder: string;      // Tên chủ tài khoản
  bankCode: string;           // Bank code for VietQR
  customQrImage?: string;     // Admin-uploaded QR image (base64 data URL or URL)
}

export interface BrandingConfig {
  primaryColor: string;       // Màu chủ đạo (hex)
  logoUrl?: string;           // Logo URL (base64 or external)
  secondaryColor: string;     // Màu phụ
}

export interface Match {
  id: string;                 // Unique match ID (UUID)
  name: string;               // Tên trận đấu
  datetime: string;           // ISO datetime string
  location: string;           // Địa điểm
  costs: CostConfig;
  payment: PaymentConfig;
  branding: BrandingConfig;
  language: string;           // Ngôn ngữ (vi | en)
  status: 'active' | 'closed';
  createdAt: string;
  updatedAt: string;
}

export interface Participant {
  id: string;                 // UUID
  matchId: string;
  name: string;               // e.g., "Tus - Số 24"
  registeredAt: string;       // ISO datetime
  hasPaid?: boolean;
}

export interface MatchWithParticipants extends Match {
  participants: Participant[];
  totalCost: number;
  costPerPerson: number;
}

// API Response wrappers
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Auth
export interface AdminCredentials {
  username: string;
  password: string;
}

export interface AuthToken {
  token: string;
  expiresAt: string;
}

// VietQR
export interface VietQRParams {
  bankCode: string;
  accountNumber: string;
  amount: number;
  description: string;
  accountName?: string;
}
