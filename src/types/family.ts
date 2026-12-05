export type Gender = "male" | "female";

export interface Person {
  id: string;
  fullName: string;
  otherName?: string; // Tên húy, tự, hiệu
  gender: Gender;
  generation: number; // Đời thứ 1..14+
  sect?: string; // Phái (cấp lớn hơn Chi, VD: "Phái Nhất")
  branch?: string; // Chi (cấp nhỏ hơn Phái, VD: "Chi 1")
  roleTitle?: string; // Thủy Tổ, Trưởng Chi, Đích Tôn...
  birthDate?: string; // DD/MM/YYYY hoặc YYYY (Dương lịch)
  deathDate?: string; // DD/MM/YYYY hoặc YYYY (Dương lịch)
  deathLunar?: string; // DD/MM (Âm lịch, dùng tính ngày giỗ)
  isAlive: boolean;
  isBloodline: boolean; // true = con cháu dòng chính, false = dâu / rể
  fatherId?: string;
  motherId?: string;
  spouseIds: string[];
  birthOrder?: number; // Thứ tự con (1, 2, 3...)
  hometown?: string;
  burialPlace?: string;
  burialMapUrl?: string;
  occupation?: string;
  biography?: string;
  avatarUrl?: string;
  // Thông tin nhạy cảm - chỉ hiển thị khi nhập Mã Dòng Họ hoặc Admin
  phone?: string;
  address?: string;
  email?: string;
  hasHiddenContact?: boolean;
}

export interface ClanEvent {
  id: string;
  title: string;
  lunarDate: string; // VD: "15/02" hoặc "Rằm tháng Giêng"
  description: string;
  location?: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: "nha-tho" | "hop-ho" | "tu-lieu" | "khac";
  year?: string;
  description: string;
  imageUrl?: string;
}

export interface FamilyConfig {
  clanName: string;
  subTitle: string;
  origin: string;
  mottoLeft: string;
  mottoRight: string;
  horizontalPlaque: string; // Hoành phi (VD: "Đức Lưu Quang")
  introduction: string;
  branches?: string[];
  events: ClanEvent[];
  gallery: GalleryItem[];
}

export interface AuthState {
  isFamilyUnlocked: boolean;
  isAdmin: boolean;
}

export interface FamilyDataResponse {
  config: FamilyConfig;
  people: Person[];
  auth: AuthState;
  storageMode: "github" | "local";
}
