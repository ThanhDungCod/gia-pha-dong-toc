import crypto from "crypto";
import { cookies } from "next/headers";
import { AuthState, Person } from "@/types/family";

export const FAMILY_COOKIE = "giapha_family";
export const ADMIN_COOKIE = "giapha_admin";

function getSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    "giapha-dev-secret-key-please-change-in-vercel"
  );
}

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "admin2026";
}

export function getFamilyAccessCode(): string {
  return process.env.FAMILY_ACCESS_CODE || "dongho2026";
}

function signToken(payload: string): string {
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

function verifyToken(token: string | undefined, expectedPrefix: string): boolean {
  if (!token) return false;
  const idx = token.lastIndexOf(".");
  if (idx <= 0) return false;
  const payload = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  if (!payload.startsWith(expectedPrefix)) return false;

  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("hex");

  try {
    return crypto.timingSafeEqual(
      Buffer.from(sig, "utf8"),
      Buffer.from(expectedSig, "utf8")
    );
  } catch {
    return false;
  }
}

export function createSessionCookieValue(role: "family" | "admin"): string {
  const nonce = crypto.randomBytes(8).toString("hex");
  return signToken(`${role}:${Date.now()}:${nonce}`);
}

export async function getAuthState(): Promise<AuthState> {
  const cookieStore = await cookies();
  const familyCookie = cookieStore.get(FAMILY_COOKIE)?.value;
  const adminCookie = cookieStore.get(ADMIN_COOKIE)?.value;

  const isAdmin = verifyToken(adminCookie, "admin:");
  const isFamilyUnlocked = isAdmin || verifyToken(familyCookie, "family:");

  return {
    isFamilyUnlocked,
    isAdmin,
  };
}

/**
 * Bảo mật 2 lớp ở phía server:
 * Chỉ trả về phone/address/email nếu người dùng đã nhập Mã Dòng Họ hoặc là Admin.
 * Nếu chưa mở khóa, xóa sạch các trường nhạy cảm và gắn cờ hasHiddenContact = true.
 */
export function sanitizePeople(
  people: Person[],
  isFamilyUnlocked: boolean
): Person[] {
  if (isFamilyUnlocked) {
    return people;
  }

  return people.map((person) => {
    const hasHiddenContact = Boolean(
      person.phone || person.address || person.email
    );
    const { phone: _p, address: _a, email: _e, ...rest } = person;
    void _p;
    void _a;
    void _e;
    return {
      ...rest,
      hasHiddenContact,
    };
  });
}
