"use client";

import React, { useMemo, useState } from "react";
import { CalendarDays, CalendarHeart, MapPin, Search } from "lucide-react";
import { useFamilyData } from "@/components/FamilyProvider";
import PersonModal from "@/components/PersonModal";
import {
  getDeathAnniversariesForYear,
  getTodayLunarString,
} from "@/lib/lunar";
import { matchesSearch } from "@/lib/vietnamese";
import { Person } from "@/types/family";

export default function LichGioPage() {
  const { config, people, loading } = useFamilyData();
  const currentYear = new Date().getFullYear();

  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [monthFilter, setMonthFilter] = useState<number | "ALL">("ALL");
  const [query, setQuery] = useState("");
  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null);

  const todayLunar = useMemo(() => getTodayLunarString(new Date()), []);

  const anniversaries = useMemo(() => {
    const all = getDeathAnniversariesForYear(people, selectedYear, new Date());
    return all.filter((item) => {
      if (monthFilter !== "ALL" && item.lunarMonth !== monthFilter) return false;
      if (query.trim() && !matchesSearch(item.person.fullName, query))
        return false;
      return true;
    });
  }, [people, selectedYear, monthFilter, query]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-[#6b5b4b]">
        Đang tính toán lịch giỗ Âm - Dương lịch...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-[#e2d5be] bg-[#fffdf8] p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#8b1e1e]">
              <CalendarHeart className="h-6 w-6" />
              <h1 className="font-serif-vn text-2xl font-bold">
                Lịch Giỗ Chạp Tổ Tiên
              </h1>
            </div>
            <p className="mt-1 text-xs text-[#6b5b4b]">
              Hôm nay:{" "}
              <span className="font-semibold text-[#2b2118]">{todayLunar}</span>{" "}
              • Hệ thống tự động quy đổi ngày giỗ Âm lịch sang Dương lịch từng
              năm.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="rounded-xl border border-[#d8c4a0] bg-white px-3 py-2 text-xs font-semibold text-[#2b2118]"
            >
              {[currentYear - 1, currentYear, currentYear + 1, currentYear + 2].map(
                (y) => (
                  <option key={y} value={y}>
                    Năm Dương lịch {y}
                  </option>
                )
              )}
            </select>

            <select
              value={monthFilter}
              onChange={(e) =>
                setMonthFilter(
                  e.target.value === "ALL" ? "ALL" : Number(e.target.value)
                )
              }
              className="rounded-xl border border-[#d8c4a0] bg-white px-3 py-2 text-xs font-semibold text-[#2b2118]"
            >
              <option value="ALL">Cả 12 tháng Âm lịch</option>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  Tháng {m} Âm lịch
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="relative mt-4 max-w-sm">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-[#6b5b4b]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tên cụ..."
            className="w-full rounded-xl border border-[#d8c4a0] bg-white py-2 pr-3 pl-9 text-xs focus:border-[#8b1e1e] focus:outline-none"
          />
        </div>

        {/* Bảng ngày giỗ */}
        <div className="mt-5 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#e2d5be] bg-[#faf6ee] text-xs uppercase text-[#6b5b4b]">
                <th className="px-4 py-3">Ngày giỗ Âm lịch</th>
                <th className="px-4 py-3">Dương lịch ({selectedYear})</th>
                <th className="px-4 py-3">Cụ / Ông / Bà</th>
                <th className="px-4 py-3">Đời / Phái / Chi</th>
                <th className="px-4 py-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f3ead8]">
              {anniversaries.map((item) => (
                <tr
                  key={item.person.id}
                  onClick={() => setSelectedPerson(item.person)}
                  className="cursor-pointer transition hover:bg-[#faf6ee]"
                >
                  <td className="px-4 py-3 font-bold text-[#8b1e1e]">
                    {item.lunarLabel}
                  </td>
                  <td className="px-4 py-3 font-medium text-[#2b2118]">
                    {item.solarLabel}
                  </td>
                  <td className="px-4 py-3 font-serif-vn font-bold text-[#2b2118]">
                    {item.person.fullName}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#6b5b4b]">
                    {[
                      `Đời ${item.person.generation}`,
                      item.person.sect,
                      item.person.branch,
                    ]
                      .filter(Boolean)
                      .join(" • ")}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {selectedYear === currentYear ? (
                      item.daysUntil === 0 ? (
                        <span className="rounded-full bg-[#8b1e1e] px-2.5 py-0.5 font-semibold text-white">
                          Hôm nay
                        </span>
                      ) : item.daysUntil > 0 ? (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-900">
                          Còn {item.daysUntil} ngày
                        </span>
                      ) : (
                        <span className="text-[#6b5b4b]">Đã qua trong năm</span>
                      )
                    ) : (
                      <span className="text-[#6b5b4b]">Năm {selectedYear}</span>
                    )}
                  </td>
                </tr>
              ))}
              {anniversaries.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-xs text-[#6b5b4b]"
                  >
                    Không có ngày giỗ nào khớp bộ lọc.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Lễ nghi & Sự kiện chung của dòng họ */}
      <section className="rounded-2xl border border-[#e2d5be] bg-[#fffdf8] p-6 shadow-xs">
        <div className="mb-4 flex items-center gap-2 border-b border-[#e2d5be] pb-3">
          <CalendarDays className="h-5 w-5 text-[#8b1e1e]" />
          <h2 className="font-serif-vn text-xl font-bold text-[#8b1e1e]">
            Lễ Trọng &amp; Sự Kiện Thường Niên Dòng Họ
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(config?.events || []).map((ev) => (
            <div
              key={ev.id}
              className="rounded-xl border border-[#e2d5be] bg-[#faf6ee] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif-vn text-base font-bold text-[#2b2118]">
                  {ev.title}
                </h3>
                <span className="shrink-0 rounded-full bg-[#8b1e1e] px-3 py-0.5 text-xs font-bold text-[#fff8e7]">
                  {ev.lunarDate} ÂL
                </span>
              </div>
              {ev.location && (
                <div className="mt-1.5 flex items-center gap-1 text-xs font-medium text-[#8b1e1e]">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>{ev.location}</span>
                </div>
              )}
              <p className="mt-2 text-xs leading-relaxed text-[#6b5b4b]">
                {ev.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <PersonModal
        person={selectedPerson}
        allPeople={people}
        onClose={() => setSelectedPerson(null)}
        onSelectPerson={(p) => setSelectedPerson(p)}
      />
    </div>
  );
}
