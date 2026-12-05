"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarHeart,
  GitFork,
  Images,
  Layers,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useFamilyData } from "@/components/FamilyProvider";
import {
  BannerDragons,
  BannerOrnateFrame,
  TrongDongBackdrop,
} from "@/components/TrongDongBackdrop";
import { getTodayLunarString, getUpcomingAnniversaries } from "@/lib/lunar";

export default function HomePage() {
  const { config, people, loading } = useFamilyData();

  const stats = useMemo(() => {
    const maxGen = people.reduce((m, p) => Math.max(m, p.generation), 0);
    const livingCount = people.filter((p) => p.isAlive).length;
    const sectSet = new Set(people.map((p) => p.sect?.trim()).filter(Boolean));
    const branchSet = new Set(
      people.map((p) => p.branch?.trim()).filter(Boolean)
    );
    return {
      maxGen,
      total: people.length,
      livingCount,
      sectCount: sectSet.size,
      branchCount: branchSet.size,
    };
  }, [people]);

  const upcomingAnniversaries = useMemo(
    () => getUpcomingAnniversaries(people, new Date(), 5),
    [people]
  );

  const todayLunar = useMemo(() => getTodayLunarString(new Date()), []);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-[#6b5b4b]">
        Đang tải dữ liệu gia phả...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Banner Hoành phi & Câu đối */}
      <section className="border-traditional relative overflow-hidden rounded-2xl bg-[radial-gradient(ellipse_at_center,#982323_0%,#761717_55%,#4f0d0d_100%)] px-8 py-12 text-center text-[#faf6ee] shadow-xl sm:px-14 sm:py-14">
        <TrongDongBackdrop />
        <BannerOrnateFrame />
        <BannerDragons />
        <div className="relative z-10 mx-auto max-w-4xl">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#c59b27]/60 bg-[#6b1313]/80 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-[#f4d87c]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Hoành phi: {config?.horizontalPlaque || "Đức Lưu Quang"}</span>
          </div>

          <h1 className="font-serif-vn text-3xl font-bold tracking-wide text-[#fff8e7] sm:text-5xl">
            {config?.clanName || "Gia Phả Dòng Tộc"}
          </h1>
          <p className="mt-3 text-base text-[#f5e6c8] sm:text-lg">
            {config?.subTitle}
          </p>

          {/* Câu đối */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[#c59b27]/40 bg-black/15 px-4 py-3 font-serif-vn text-sm italic text-[#f4d87c] sm:text-base">
              “{config?.mottoLeft}”
            </div>
            <div className="rounded-xl border border-[#c59b27]/40 bg-black/15 px-4 py-3 font-serif-vn text-sm italic text-[#f4d87c] sm:text-base">
              “{config?.mottoRight}”
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/cay-gia-pha"
              className="inline-flex items-center gap-2 rounded-xl bg-[#c59b27] px-6 py-3 text-sm font-bold text-[#2b2118] shadow-lg transition hover:bg-[#d8ad38]"
            >
              <GitFork className="h-4 w-4" />
              <span>Mở Sơ Đồ Cây Gia Phả</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/xung-ho"
              className="inline-flex items-center gap-2 rounded-xl border border-[#e6d39c]/60 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              <Users className="h-4 w-4" />
              <span>Tra Cứu Xưng Hô</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Thống kê tổng quan */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#e2d5be] bg-[#fffdf8] p-5 shadow-xs">
          <div className="flex items-center justify-between text-[#8b1e1e]">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6b5b4b]">
              Bề dày truyền thống
            </span>
            <Layers className="h-5 w-5" />
          </div>
          <div className="mt-2 font-serif-vn text-3xl font-bold text-[#8b1e1e]">
            {stats.maxGen} Đời
          </div>
          <div className="mt-1 text-xs text-[#6b5b4b]">
            Từ Thủy Tổ đến thế hệ thứ {stats.maxGen}
          </div>
        </div>

        <div className="rounded-2xl border border-[#e2d5be] bg-[#fffdf8] p-5 shadow-xs">
          <div className="flex items-center justify-between text-[#8b1e1e]">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6b5b4b]">
              Tổng thành viên
            </span>
            <Users className="h-5 w-5" />
          </div>
          <div className="mt-2 font-serif-vn text-3xl font-bold text-[#2b2118]">
            {stats.total}
          </div>
          <div className="mt-1 text-xs text-[#6b5b4b]">
            Đã số hóa trong phả hệ
          </div>
        </div>

        <div className="rounded-2xl border border-[#e2d5be] bg-[#fffdf8] p-5 shadow-xs">
          <div className="flex items-center justify-between text-[#8b1e1e]">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6b5b4b]">
              Các Phái / Chi
            </span>
            <GitFork className="h-5 w-5" />
          </div>
          <div className="mt-2 font-serif-vn text-2xl font-bold text-[#2b2118] sm:text-3xl">
            {stats.sectCount} Phái • {stats.branchCount} Chi
          </div>
          <div className="mt-1 text-xs text-[#6b5b4b]">
            Tổng hợp tự động theo các đời
          </div>
        </div>

        <div className="rounded-2xl border border-[#e2d5be] bg-[#fffdf8] p-5 shadow-xs">
          <div className="flex items-center justify-between text-[#8b1e1e]">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6b5b4b]">
              Con cháu hiện tại
            </span>
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="mt-2 font-serif-vn text-3xl font-bold text-emerald-800">
            {stats.livingCount}
          </div>
          <div className="mt-1 text-xs text-[#6b5b4b]">
            Đang sinh sống &amp; kết nối
          </div>
        </div>
      </section>

      {/* Phả ký & Ngày giỗ sắp tới */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Phả ký dòng họ */}
        <div className="rounded-2xl border border-[#e2d5be] bg-[#fffdf8] p-6 shadow-xs lg:col-span-3">
          <div className="mb-4 flex items-center gap-2 border-b border-[#e2d5be] pb-3">
            <BookOpen className="h-5 w-5 text-[#8b1e1e]" />
            <h2 className="font-serif-vn text-xl font-bold text-[#8b1e1e]">
              Phả Ký &amp; Nguồn Gốc Phát Tích
            </h2>
          </div>

          <div className="mb-3 rounded-xl bg-[#faf6ee] px-4 py-2.5 text-xs font-medium text-[#6b5b4b]">
            <span className="font-bold text-[#2b2118]">Phát tích: </span>
            {config?.origin}
          </div>

          <div className="whitespace-pre-line text-sm leading-7 text-[#2b2118]">
            {config?.introduction}
          </div>
        </div>

        {/* Lịch giỗ sắp tới */}
        <div className="rounded-2xl border border-[#e2d5be] bg-[#fffdf8] p-6 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between border-b border-[#e2d5be] pb-3">
            <div className="flex items-center gap-2">
              <CalendarHeart className="h-5 w-5 text-[#8b1e1e]" />
              <h2 className="font-serif-vn text-xl font-bold text-[#8b1e1e]">
                Ngày Giỗ Sắp Tới
              </h2>
            </div>
            <Link
              href="/lich-gio"
              className="text-xs font-semibold text-[#8b1e1e] hover:underline"
            >
              Xem cả năm →
            </Link>
          </div>

          <div className="mb-4 rounded-xl bg-[#faf6ee] px-3.5 py-2 text-xs text-[#6b5b4b]">
            Hôm nay: <span className="font-semibold text-[#2b2118]">{todayLunar}</span>
          </div>

          {upcomingAnniversaries.length > 0 ? (
            <div className="space-y-3">
              {upcomingAnniversaries.map((item) => (
                <div
                  key={item.person.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#e2d5be] bg-white p-3"
                >
                  <div className="min-w-0">
                    <div className="truncate font-serif-vn text-sm font-bold text-[#2b2118]">
                      {item.person.fullName}
                    </div>
                    <div className="text-xs text-[#6b5b4b]">
                      Đời {item.person.generation} • Giỗ{" "}
                      <span className="font-semibold text-[#8b1e1e]">
                        {item.lunarLabel}
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-xs font-bold text-[#2b2118]">
                      {item.solarLabel}
                    </div>
                    <div className="text-[11px] font-medium text-amber-700">
                      {item.daysUntil === 0
                        ? "Hôm nay"
                        : `Còn ${item.daysUntil} ngày`}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#6b5b4b]">
              Chưa có dữ liệu ngày giỗ Âm lịch.
            </p>
          )}
        </div>
      </section>

      {/* Lối tắt chức năng */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          href="/lich-gio"
          className="group rounded-2xl border border-[#e2d5be] bg-[#fffdf8] p-5 transition hover:border-[#8b1e1e]"
        >
          <CalendarHeart className="h-6 w-6 text-[#8b1e1e]" />
          <h3 className="mt-3 font-serif-vn text-base font-bold group-hover:text-[#8b1e1e]">
            Lịch Giỗ &amp; Lễ Họ
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#6b5b4b]">
            Tự động quy đổi ngày giỗ Âm lịch sang Dương lịch cho từng năm.
          </p>
        </Link>

        <Link
          href="/thu-vien"
          className="group rounded-2xl border border-[#e2d5be] bg-[#fffdf8] p-5 transition hover:border-[#8b1e1e]"
        >
          <Images className="h-6 w-6 text-[#8b1e1e]" />
          <h3 className="mt-3 font-serif-vn text-base font-bold group-hover:text-[#8b1e1e]">
            Thư Viện Tư Liệu
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#6b5b4b]">
            Lưu giữ ảnh nhà thờ họ, sắc phong, bản phả cổ và ảnh họp họ.
          </p>
        </Link>

        <Link
          href="/admin"
          className="group rounded-2xl border border-[#e2d5be] bg-[#fffdf8] p-5 transition hover:border-[#8b1e1e]"
        >
          <ShieldCheck className="h-6 w-6 text-[#8b1e1e]" />
          <h3 className="mt-3 font-serif-vn text-base font-bold group-hover:text-[#8b1e1e]">
            Quản Trị &amp; Nhập Excel
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#6b5b4b]">
            Thêm/sửa thành viên hoặc nhập hàng loạt 14 đời từ file CSV/JSON,
            đồng bộ thẳng lên GitHub.
          </p>
        </Link>
      </section>
    </div>
  );
}
