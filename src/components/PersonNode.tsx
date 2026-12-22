"use client";

import React from "react";
import { Handle, NodeProps, Position } from "@xyflow/react";
import { ChevronDown, ChevronRight, Heart } from "lucide-react";
import { PersonNodeData } from "@/lib/treeLayout";

interface ExtendedNodeCallbacks {
  onToggleCollapse?: (id: string) => void;
}

export default function PersonNode({
  data,
}: NodeProps & { data: PersonNodeData & ExtendedNodeCallbacks }) {
  const {
    person,
    spouse,
    spouses,
    hasChildren,
    isCollapsed,
    isHighlighted,
    isFocusedRoot,
  } = data;

  const spouseList = spouses && spouses.length > 0 ? spouses : spouse ? [spouse] : [];
  const isMale = person.gender === "male";

  return (
    <div
      className={`relative w-[248px] rounded-xl border-2 bg-[#fffdf8] shadow-md transition-all ${
        isHighlighted
          ? "border-[#c59b27] ring-4 ring-[#c59b27]/40"
          : isFocusedRoot
          ? "border-[#8b1e1e] ring-2 ring-[#8b1e1e]/30"
          : person.isAlive
          ? "border-[#c8a96e]"
          : "border-[#9b8d7d]"
      }`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!h-2 !w-2 !border-none !bg-[#8b1e1e]"
      />

      {/* Dải tiêu đề trên */}
      <div
        className={`flex items-center justify-between rounded-t-[10px] px-3 py-1 text-[11px] font-semibold ${
          person.isAlive
            ? isMale
              ? "bg-[#8b1e1e] text-[#fff8e7]"
              : "bg-[#9e4747] text-[#fff8e7]"
            : "bg-[#5c4f44] text-[#f5efe6]"
        }`}
      >
        <span>Đời {person.generation}</span>
        <span className="max-w-[145px] truncate opacity-90">
          {person.roleTitle ||
            [person.sect, person.branch].filter(Boolean).join(" - ") ||
            (person.isAlive ? "Còn sống" : "Đã khuất")}
        </span>
      </div>

      {/* Thân thẻ thành viên chính */}
      <div className="px-3 py-2.5">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
              isMale
                ? "border-[#8b1e1e]/30 bg-[#8b1e1e]/10 text-[#8b1e1e]"
                : "border-amber-700/30 bg-amber-100 text-amber-900"
            }`}
          >
            {isMale ? "♂" : "♀"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate font-serif-vn text-sm font-bold text-[#2b2118]">
              {person.fullName}
            </div>
            <div className="truncate text-[11px] text-[#6b5b4b]">
              {person.birthDate || "?"}
              {!person.isAlive
                ? ` – ${person.deathDate || "?"}`
                : " – nay"}
            </div>
          </div>
        </div>

        {/* Hiển thị phối ngẫu (Vợ/Chồng — hỗ trợ 2+ người) ngay trong thẻ */}
        {spouseList.length > 0 && (
          <div className="mt-2 space-y-1 border-t border-dashed border-[#e2d5be] pt-1.5 text-[11px] text-[#5c4f44]">
            {spouseList.map((sp) => (
              <div key={sp.id} className="flex items-center gap-1.5">
                <Heart className="h-3 w-3 shrink-0 fill-[#8b1e1e]/20 text-[#8b1e1e]" />
                <span className="truncate font-medium">{sp.fullName}</span>
                {sp.birthDate && (
                  <span className="shrink-0 text-[10px] opacity-75">
                    ({sp.birthDate.slice(-4)})
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Nút thu gọn / mở rộng nhánh con */}
      {hasChildren && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (typeof window !== "undefined") {
              window.dispatchEvent(
                new CustomEvent("giapha:toggle-collapse", {
                  detail: { id: person.id },
                })
              );
            }
          }}
          title={isCollapsed ? "Mở rộng nhánh con cháu" : "Thu gọn nhánh con cháu"}
          className="nodrag nopan absolute -bottom-3 right-2.5 z-20 flex items-center gap-0.5 rounded-full border border-[#8b1e1e] bg-[#fffdf8] px-2 py-0.5 text-[10px] font-bold text-[#8b1e1e] shadow hover:bg-[#8b1e1e] hover:text-white"
        >
          {isCollapsed ? (
            <>
              <ChevronRight className="h-3 w-3" />
              <span>Mở</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3 w-3" />
              <span>Thu</span>
            </>
          )}
        </button>
      )}

      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-2 !w-2 !border-none !bg-[#8b1e1e]"
      />
    </div>
  );
}
