"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronRight, GitFork, Heart, User } from "lucide-react";
import { Person } from "@/types/family";

interface OutlineTreeViewProps {
  people: Person[];
  onSelectPerson: (person: Person) => void;
  onFocusSubtree: (person: Person) => void;
  highlightedId?: string;
}

export default function OutlineTreeView({
  people,
  onSelectPerson,
  onFocusSubtree,
  highlightedId,
}: OutlineTreeViewProps) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const byId = new Map(people.map((p) => [p.id, p]));
  const childrenMap = new Map<string, Person[]>();

  for (const p of people) {
    const parentId =
      (p.fatherId && byId.has(p.fatherId) && p.fatherId) ||
      (p.motherId && byId.has(p.motherId) && p.motherId) ||
      undefined;
    if (parentId) {
      const list = childrenMap.get(parentId) || [];
      list.push(p);
      childrenMap.set(parentId, list);
    }
  }

  for (const [, list] of childrenMap) {
    list.sort((a, b) => (a.birthOrder ?? 99) - (b.birthOrder ?? 99));
  }

  // Các nút gốc là những thành viên huyết thống không có cha/mẹ nằm trong danh sách hiện tại
  const roots = people
    .filter((p) => {
      if (!p.isBloodline && p.spouseIds.some((sid) => byId.has(sid))) {
        return false;
      }
      const hasParentInSet =
        (p.fatherId && byId.has(p.fatherId)) ||
        (p.motherId && byId.has(p.motherId));
      return !hasParentInSet;
    })
    .sort((a, b) => a.generation - b.generation);

  function toggle(id: string) {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function renderNode(person: Person, depth: number): React.ReactNode {
    const children = childrenMap.get(person.id) || [];
    const isCollapsed = collapsed.has(person.id);
    const spouses = (person.spouseIds || [])
      .map((id) => byId.get(id))
      .filter((s): s is Person => Boolean(s));

    return (
      <div key={person.id} className="select-none">
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition ${
            highlightedId === person.id
              ? "border-[#c59b27] bg-amber-50 ring-2 ring-[#c59b27]/40"
              : "border-[#e2d5be] bg-white hover:border-[#8b1e1e]/50"
          }`}
          style={{ marginLeft: `${Math.min(depth, 10) * 18}px` }}
        >
          <div className="flex min-w-0 items-center gap-2">
            {children.length > 0 ? (
              <button
                onClick={() => toggle(person.id)}
                className="rounded-md p-1 text-[#8b1e1e] hover:bg-[#faf6ee]"
                title={isCollapsed ? "Mở rộng" : "Thu gọn"}
              >
                {isCollapsed ? (
                  <ChevronRight className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>
            ) : (
              <span className="w-6 text-center text-xs text-[#c59b27]">•</span>
            )}

            <span className="shrink-0 rounded-md bg-[#8b1e1e] px-2 py-0.5 text-[11px] font-bold text-white">
              Đời {person.generation}
            </span>

            <button
              onClick={() => onSelectPerson(person)}
              className="truncate text-left font-serif-vn text-sm font-bold text-[#2b2118] hover:text-[#8b1e1e] hover:underline"
            >
              {person.fullName}
            </button>

            {person.roleTitle && (
              <span className="hidden rounded bg-[#f3ead8] px-2 py-0.5 text-[11px] font-medium text-[#6b5b4b] sm:inline">
                {person.roleTitle}
              </span>
            )}

            {spouses.map((sp) => (
              <button
                key={sp.id}
                onClick={() => onSelectPerson(sp)}
                className="inline-flex items-center gap-1 rounded-full bg-[#faf6ee] px-2 py-0.5 text-xs text-[#6b5b4b] hover:text-[#8b1e1e]"
              >
                <Heart className="h-3 w-3 text-[#8b1e1e]" />
                <span>{sp.fullName}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs text-[#6b5b4b]">
            <span>
              {person.birthDate || "?"}
              {!person.isAlive ? ` – ${person.deathDate || "?"}` : ""}
            </span>
            <button
              onClick={() => onSelectPerson(person)}
              className="rounded-lg border border-[#d8c4a0] px-2 py-1 text-[11px] font-medium hover:bg-[#faf6ee]"
            >
              <User className="inline h-3 w-3 mr-1" />
              Hồ sơ
            </button>
            {children.length > 0 && (
              <button
                onClick={() => onFocusSubtree(person)}
                className="rounded-lg border border-[#8b1e1e]/30 px-2 py-1 text-[11px] font-medium text-[#8b1e1e] hover:bg-[#8b1e1e]/10"
              >
                <GitFork className="inline h-3 w-3 mr-1" />
                Nhánh ({children.length})
              </button>
            )}
          </div>
        </div>

        {!isCollapsed && children.length > 0 && (
          <div className="mt-1.5 space-y-1.5 border-l-2 border-[#e2d5be] pl-2">
            {children.map((ch) => renderNode(ch, depth + 1))}
          </div>
        )}
      </div>
    );
  }

  if (roots.length === 0) {
    return (
      <div className="rounded-2xl border border-[#e2d5be] bg-white p-8 text-center text-sm text-[#6b5b4b]">
        Không có thành viên nào khớp với bộ lọc hiện tại.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {roots.map((root) => renderNode(root, 0))}
    </div>
  );
}
