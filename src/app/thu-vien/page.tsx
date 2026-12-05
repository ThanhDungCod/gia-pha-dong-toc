"use client";

import React, { useMemo, useState } from "react";
import { BookText, Camera, Images, Landmark } from "lucide-react";
import { useFamilyData } from "@/components/FamilyProvider";

const CATEGORY_LABELS: Record<string, string> = {
  ALL: "Tất cả tư liệu",
  "nha-tho": "Nhà thờ họ",
  "hop-ho": "Họp họ & Lễ hội",
  "tu-lieu": "Sắc phong & Phả cổ",
  khac: "Khác",
};

export default function ThuVienPage() {
  const { config, loading } = useFamilyData();
  const [cat, setCat] = useState("ALL");

  const items = useMemo(() => {
    const list = config?.gallery || [];
    if (cat === "ALL") return list;
    return list.filter((i) => i.category === cat);
  }, [config, cat]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-[#6b5b4b]">
        Đang tải thư viện tư liệu...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#e2d5be] bg-[#fffdf8] p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#8b1e1e]">
              <Images className="h-6 w-6" />
              <h1 className="font-serif-vn text-2xl font-bold">
                Thư Viện Ảnh &amp; Tư Liệu Dòng Họ
              </h1>
            </div>
            <p className="mt-1 text-xs text-[#6b5b4b]">
              Lưu giữ hình ảnh nhà thờ tổ, hoành phi câu đối, gia phả cổ và các
              kỳ họp mặt con cháu.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setCat(key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  cat === key
                    ? "bg-[#8b1e1e] text-white"
                    : "border border-[#d8c4a0] bg-[#faf6ee] text-[#6b5b4b] hover:text-[#2b2118]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-2">
          {items.map((item) => (
            <article
              key={item.id}
              className="overflow-hidden rounded-2xl border border-[#e2d5be] bg-[#faf6ee] transition hover:border-[#8b1e1e]/50"
            >
              {item.imageUrl ? (
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="h-56 w-full object-cover"
                />
              ) : (
                <div className="flex h-48 flex-col items-center justify-center bg-gradient-to-br from-[#f3ead8] to-[#e7d6b5] text-[#8b1e1e]/70">
                  {item.category === "nha-tho" ? (
                    <Landmark className="h-12 w-12" />
                  ) : item.category === "tu-lieu" ? (
                    <BookText className="h-12 w-12" />
                  ) : (
                    <Camera className="h-12 w-12" />
                  )}
                  <span className="mt-2 text-xs font-medium text-[#6b5b4b]">
                    Chưa gắn ảnh (có thể thêm URL ảnh trong mục Quản trị hoặc
                    thư mục public/images)
                  </span>
                </div>
              )}

              <div className="p-5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#8b1e1e]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#8b1e1e]">
                    {CATEGORY_LABELS[item.category] || "Tư liệu"}
                  </span>
                  {item.year && (
                    <span className="text-xs font-semibold text-[#6b5b4b]">
                      Năm {item.year}
                    </span>
                  )}
                </div>
                <h2 className="font-serif-vn text-lg font-bold text-[#2b2118]">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#6b5b4b]">
                  {item.description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
