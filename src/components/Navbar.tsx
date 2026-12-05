"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarHeart,
  GitFork,
  Home,
  Images,
  KeyRound,
  Lock,
  LockOpen,
  Menu,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useFamilyData } from "./FamilyProvider";
import { NavbarOrnateBackdrop } from "./TrongDongBackdrop";

const NAV_ITEMS = [
  { href: "/", label: "Trang Chủ", icon: Home },
  { href: "/cay-gia-pha", label: "Cây Gia Phả", icon: GitFork },
  { href: "/lich-gio", label: "Lịch Giỗ", icon: CalendarHeart },
  { href: "/xung-ho", label: "Xưng Hô", icon: Users },
  { href: "/thu-vien", label: "Thư Viện", icon: Images },
  { href: "/admin", label: "Quản Trị", icon: ShieldCheck },
];

export default function Navbar() {
  const pathname = usePathname();
  const {
    config,
    auth,
    refreshData,
    unlockModalOpen,
    setUnlockModalOpen,
  } = useFamilyData();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [codeInput, setCodeInput] = useState("");
  const [unlockError, setUnlockError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleUnlockSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setUnlockError("");
    try {
      const res = await fetch("/api/auth/family", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: codeInput }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setUnlockError(data.error || "Mã truy cập không đúng.");
        return;
      }
      setCodeInput("");
      setUnlockModalOpen(false);
      await refreshData();
    } catch {
      setUnlockError("Không thể kết nối máy chủ.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLockFamily() {
    await fetch("/api/auth/family", { method: "DELETE" });
    await refreshData();
  }

  return (
    <>
      <header className="no-print sticky top-0 z-40 bg-[linear-gradient(90deg,#5d1010_0%,#8b1e1e_25%,#8b1e1e_75%,#5d1010_100%)] text-[#faf6ee] shadow-lg">
        <div className="relative">
          <NavbarOrnateBackdrop />
          <div className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#c59b27] bg-[#6b1313] font-serif-vn text-lg font-bold text-[#f4d87c]">
              族
            </div>
            <div>
              <div className="font-serif-vn text-base font-bold tracking-wide text-[#fff8e7] sm:text-lg">
                {config?.clanName || "Gia Phả Dòng Tộc"}
              </div>
              <div className="hidden text-xs text-[#f4d87c] sm:block">
                {config?.horizontalPlaque || "Đức Lưu Quang"}
              </div>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-1 lg:flex">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-[#6b1313] text-[#f4d87c] ring-1 ring-[#c59b27]/60"
                      : "text-[#faf6ee]/90 hover:bg-[#761717] hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Family privacy button & mobile toggle */}
          <div className="flex items-center gap-2">
            {auth.isFamilyUnlocked ? (
              <button
                onClick={handleLockFamily}
                title="Đã mở khóa thông tin liên hệ dòng họ (bấm để khóa lại)"
                className="flex items-center gap-1.5 rounded-full border border-[#c59b27]/70 bg-[#6b1313] px-3 py-1.5 text-xs font-medium text-[#f4d87c] transition hover:bg-[#570e0e]"
              >
                <LockOpen className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Đã mở khóa Họ</span>
              </button>
            ) : (
              <button
                onClick={() => setUnlockModalOpen(true)}
                className="flex items-center gap-1.5 rounded-full border border-[#e6d39c]/60 bg-[#faf6ee]/10 px-3 py-1.5 text-xs font-medium text-[#fff8e7] transition hover:bg-[#faf6ee]/20"
              >
                <Lock className="h-3.5 w-3.5 text-[#f4d87c]" />
                <span className="hidden sm:inline">Mã Dòng Họ</span>
              </button>
            )}

            <button
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Mở menu"
              className="rounded-lg p-2 text-[#faf6ee] hover:bg-[#761717] lg:hidden"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="border-t border-[#a53333] bg-[#761717] px-4 py-3 lg:hidden">
            <div className="grid grid-cols-2 gap-2">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium ${
                      active
                        ? "bg-[#5b1010] text-[#f4d87c] ring-1 ring-[#c59b27]/60"
                        : "text-[#faf6ee]/90 hover:bg-[#6b1313]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Modal nhập Mã Truy Cập Dòng Họ */}
      {unlockModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#d4b87a] bg-[#fffdf8] p-6 shadow-2xl">
            <div className="mb-4 flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#8b1e1e]/10 text-[#8b1e1e]">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-serif-vn text-lg font-bold text-[#2b2118]">
                    Mở khóa thông tin Dòng Họ
                  </h3>
                  <p className="text-xs text-[#6b5b4b]">
                    Hiển thị Số điện thoại, Địa chỉ & Email con cháu
                  </p>
                </div>
              </div>
              <button
                onClick={() => setUnlockModalOpen(false)}
                className="rounded-lg p-1 text-[#6b5b4b] hover:bg-[#f3ead8]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUnlockSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#2b2118]">
                  Nhập Mã truy cập dòng họ
                </label>
                <input
                  type="password"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="Nhập mã bí mật của dòng họ..."
                  className="w-full rounded-xl border border-[#d8c4a0] bg-white px-4 py-2.5 text-sm text-[#2b2118] focus:border-[#8b1e1e] focus:outline-none"
                  autoFocus
                  required
                />
                <p className="mt-1.5 text-xs text-[#6b5b4b]">
                  Cây gia phả công khai cho mọi người; chỉ thông tin liên hệ cá
                  nhân mới được bảo vệ bằng mã này.
                </p>
              </div>

              {unlockError && (
                <div className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {unlockError}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setUnlockModalOpen(false)}
                  className="rounded-xl border border-[#d8c4a0] px-4 py-2 text-sm font-medium text-[#6b5b4b] hover:bg-[#f3ead8]"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-[#8b1e1e] px-5 py-2 text-sm font-medium text-white hover:bg-[#6b1313] disabled:opacity-60"
                >
                  {submitting ? "Đang kiểm tra..." : "Xác nhận"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
