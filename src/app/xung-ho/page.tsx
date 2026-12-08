"use client";

import React, { useMemo, useState } from "react";
import { ArrowLeftRight, GitCommitHorizontal, Users } from "lucide-react";
import { useFamilyData } from "@/components/FamilyProvider";
import { calculateKinship } from "@/lib/kinship";
import { matchesSearch } from "@/lib/vietnamese";
import { Person } from "@/types/family";

function PersonSelector({
  label,
  people,
  selectedId,
  onSelect,
}: {
  label: string;
  people: Person[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const [filter, setFilter] = useState("");
  const filtered = useMemo(() => {
    const sorted = [...people].sort((a, b) => a.generation - b.generation);
    if (!filter.trim()) return sorted;
    return sorted.filter((p) => matchesSearch(p.fullName, filter));
  }, [people, filter]);

  return (
    <div className="space-y-2 rounded-xl border border-[#e2d5be] bg-[#faf6ee] p-4">
      <label className="block text-xs font-bold uppercase tracking-wider text-[#8b1e1e]">
        {label}
      </label>
      <input
        type="text"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="Gõ tên để lọc nhanh..."
        className="w-full rounded-lg border border-[#d8c4a0] bg-white px-3 py-1.5 text-xs focus:border-[#8b1e1e] focus:outline-none"
      />
      <select
        value={selectedId}
        onChange={(e) => onSelect(e.target.value)}
        className="w-full rounded-lg border border-[#d8c4a0] bg-white px-3 py-2 text-sm font-medium text-[#2b2118] focus:border-[#8b1e1e] focus:outline-none"
      >
        {filtered.map((p) => {
          const line = [p.sect, p.branch].filter(Boolean).join(" - ");
          return (
            <option key={p.id} value={p.id}>
              [Đời {p.generation}] {p.fullName}
              {line ? ` — ${line}` : ""}
            </option>
          );
        })}
      </select>
    </div>
  );
}

export default function XungHoPage() {
  const { people, loading } = useFamilyData();

  const defaultA = people.find((p) => p.generation >= 13)?.id || people[0]?.id || "";
  const defaultB = people.find((p) => p.generation === 11)?.id || people[1]?.id || "";

  const [personAId, setPersonAId] = useState<string>("");
  const [personBId, setPersonBId] = useState<string>("");

  const effectiveA = personAId || defaultA;
  const effectiveB = personBId || defaultB;

  const personA = people.find((p) => p.id === effectiveA);
  const personB = people.find((p) => p.id === effectiveB);

  const result = useMemo(
    () => calculateKinship(people, effectiveA, effectiveB),
    [people, effectiveA, effectiveB]
  );

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-[#6b5b4b]">
        Đang tải dữ liệu tra cứu xưng hô...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#e2d5be] bg-[#fffdf8] p-6 shadow-xs">
        <div className="flex items-center gap-2 text-[#8b1e1e]">
          <Users className="h-6 w-6" />
          <h1 className="font-serif-vn text-2xl font-bold">
            Tra Cứu Quan Hệ &amp; Xưng Hô Dòng Họ
          </h1>
        </div>
        <p className="mt-1 text-xs text-[#6b5b4b]">
          Chọn 2 thành viên bất kỳ trong dòng họ để hệ thống tự động tìm Tổ tiên
          chung gần nhất và xác định cách gọi vai vế chuẩn xác.
        </p>

        <div className="mt-5 grid grid-cols-1 items-center gap-4 md:grid-cols-11">
          <div className="md:col-span-5">
            <PersonSelector
              label="Thành viên A"
              people={people}
              selectedId={effectiveA}
              onSelect={setPersonAId}
            />
          </div>

          <div className="flex justify-center md:col-span-1">
            <button
              onClick={() => {
                setPersonAId(effectiveB);
                setPersonBId(effectiveA);
              }}
              title="Đổi vị trí A và B"
              className="rounded-full border border-[#d8c4a0] bg-[#faf6ee] p-2.5 text-[#8b1e1e] hover:bg-[#8b1e1e] hover:text-white"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>
          </div>

          <div className="md:col-span-5">
            <PersonSelector
              label="Thành viên B"
              people={people}
              selectedId={effectiveB}
              onSelect={setPersonBId}
            />
          </div>
        </div>

        {/* Kết quả xưng hô */}
        {personA && personB && (
          <div className="mt-6 space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border-2 border-[#8b1e1e]/30 bg-gradient-to-br from-[#fffdf8] to-[#faf6ee] p-5 text-center">
                <div className="text-xs font-medium text-[#6b5b4b]">
                  <strong className="text-[#2b2118]">{personA.fullName}</strong>{" "}
                  gọi{" "}
                  <strong className="text-[#2b2118]">{personB.fullName}</strong>{" "}
                  là:
                </div>
                <div className="mt-2 font-serif-vn text-2xl font-bold text-[#8b1e1e]">
                  {result.callAtoB}
                </div>
              </div>

              <div className="rounded-2xl border-2 border-[#c59b27]/40 bg-gradient-to-br from-[#fffdf8] to-[#faf6ee] p-5 text-center">
                <div className="text-xs font-medium text-[#6b5b4b]">
                  <strong className="text-[#2b2118]">{personB.fullName}</strong>{" "}
                  gọi{" "}
                  <strong className="text-[#2b2118]">{personA.fullName}</strong>{" "}
                  là:
                </div>
                <div className="mt-2 font-serif-vn text-2xl font-bold text-[#8b1e1e]">
                  {result.callBtoA}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#e2d5be] bg-[#faf6ee] p-4 text-sm text-[#2b2118]">
              <strong>Giải thích phả hệ:</strong> {result.summary}
            </div>

            {/* Đường nối huyết thống */}
            {result.commonAncestor && (
              <div className="rounded-2xl border border-[#e2d5be] bg-white p-5">
                <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8b1e1e]">
                  <GitCommitHorizontal className="h-4 w-4" />
                  <span>
                    Tổ tiên chung gần nhất: {result.commonAncestor.fullName}{" "}
                    (Đời {result.commonAncestor.generation})
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-xl bg-[#faf6ee] p-3">
                    <div className="mb-2 text-xs font-bold text-[#6b5b4b]">
                      Nhánh của {personA.fullName}:
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      {[...result.pathA].reverse().map((p, i) => (
                        <React.Fragment key={p.id}>
                          {i > 0 && <span className="text-[#c59b27]">→</span>}
                          <span className="rounded-md border border-[#d8c4a0] bg-white px-2 py-1 font-medium">
                            {p.fullName} (Đ{p.generation})
                          </span>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#faf6ee] p-3">
                    <div className="mb-2 text-xs font-bold text-[#6b5b4b]">
                      Nhánh của {personB.fullName}:
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      {[...result.pathB].reverse().map((p, i) => (
                        <React.Fragment key={p.id}>
                          {i > 0 && <span className="text-[#c59b27]">→</span>}
                          <span className="rounded-md border border-[#d8c4a0] bg-white px-2 py-1 font-medium">
                            {p.fullName} (Đ{p.generation})
                          </span>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
