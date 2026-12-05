"use client";

import React from "react";
import {
  Briefcase,
  Calendar,
  ExternalLink,
  GitFork,
  Lock,
  Mail,
  MapPin,
  Phone,
  User,
  Users,
  X,
} from "lucide-react";
import { Person } from "@/types/family";
import { useFamilyData } from "./FamilyProvider";

interface PersonModalProps {
  person: Person | null;
  allPeople: Person[];
  onClose: () => void;
  onSelectPerson: (person: Person) => void;
  onFocusSubtree?: (person: Person) => void;
}

export default function PersonModal({
  person,
  allPeople,
  onClose,
  onSelectPerson,
  onFocusSubtree,
}: PersonModalProps) {
  const { auth, setUnlockModalOpen } = useFamilyData();
  if (!person) return null;

  const byId = new Map(allPeople.map((p) => [p.id, p]));
  const father = person.fatherId ? byId.get(person.fatherId) : undefined;
  const mother = person.motherId ? byId.get(person.motherId) : undefined;
  const spouses = (person.spouseIds || [])
    .map((id) => byId.get(id))
    .filter((p): p is Person => Boolean(p));
  const children = allPeople
    .filter((p) => p.fatherId === person.id || p.motherId === person.id)
    .sort((a, b) => (a.birthOrder ?? 99) - (b.birthOrder ?? 99));

  const initials = person.fullName
    .split(" ")
    .slice(-2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#d4b87a] bg-[#fffdf8] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header banner */}
        <div
          className={`relative px-6 py-5 text-white ${
            person.isAlive
              ? "bg-gradient-to-r from-[#8b1e1e] to-[#a93226]"
              : "bg-gradient-to-r from-[#4a3b32] to-[#6b5b4b]"
          }`}
        >
          <button
            onClick={onClose}
            aria-label="Đóng hồ sơ"
            className="absolute top-4 right-4 rounded-full bg-black/20 p-1.5 text-white/90 hover:bg-black/35"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            {person.avatarUrl ? (
              <img
                src={person.avatarUrl}
                alt={person.fullName}
                className="h-20 w-20 rounded-full border-2 border-[#c59b27] object-cover shadow"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-[#c59b27] bg-[#faf6ee] font-serif-vn text-2xl font-bold text-[#8b1e1e] shadow">
                {initials}
              </div>
            )}

            <div>
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#c59b27] px-2.5 py-0.5 text-xs font-bold text-[#2b2118]">
                  Đời thứ {person.generation}
                </span>
                {person.sect && (
                  <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-xs font-semibold text-white">
                    {person.sect}
                  </span>
                )}
                {person.branch && (
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-medium text-white">
                    {person.branch}
                  </span>
                )}
                {!person.isBloodline && (
                  <span className="rounded-full bg-amber-200/90 px-2.5 py-0.5 text-xs font-medium text-[#2b2118]">
                    {person.gender === "female" ? "Con dâu" : "Con rể"}
                  </span>
                )}
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    person.isAlive
                      ? "bg-emerald-500/25 text-emerald-100"
                      : "bg-black/30 text-stone-200"
                  }`}
                >
                  {person.isAlive ? "Còn sống" : "Đã khuất"}
                </span>
              </div>

              <h2 className="font-serif-vn text-2xl font-bold tracking-wide">
                {person.fullName}
              </h2>
              {(person.otherName || person.roleTitle) && (
                <p className="mt-0.5 text-sm text-[#f4d87c]">
                  {[person.otherName, person.roleTitle]
                    .filter(Boolean)
                    .join(" • ")}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-6 p-6 text-sm text-[#2b2118]">
          {/* Action bar */}
          {onFocusSubtree && (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  onFocusSubtree(person);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#8b1e1e]/30 bg-[#8b1e1e]/5 px-3.5 py-2 text-xs font-semibold text-[#8b1e1e] hover:bg-[#8b1e1e]/10"
              >
                <GitFork className="h-4 w-4" />
                <span>Xem riêng nhánh con cháu từ người này</span>
              </button>
            </div>
          )}

          {/* Thông tin cơ bản */}
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#e2d5be] bg-[#faf6ee] p-4 sm:grid-cols-2">
            <div className="flex items-start gap-2.5">
              <User className="mt-0.5 h-4 w-4 shrink-0 text-[#8b1e1e]" />
              <div>
                <div className="text-xs text-[#6b5b4b]">Giới tính & Thứ tự</div>
                <div className="font-medium">
                  {person.gender === "male" ? "Nam" : "Nữ"}
                  {person.birthOrder ? ` • Con thứ ${person.birthOrder}` : ""}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#8b1e1e]" />
              <div>
                <div className="text-xs text-[#6b5b4b]">Sinh — Mất</div>
                <div className="font-medium">
                  Sinh: {person.birthDate || "Chưa rõ"}
                </div>
                {!person.isAlive && (
                  <div className="text-xs text-[#6b5b4b]">
                    Mất: {person.deathDate || "Chưa rõ"}
                    {person.deathLunar
                      ? ` (Ngày giỗ: ${person.deathLunar} Âm lịch)`
                      : ""}
                  </div>
                )}
              </div>
            </div>

            {person.occupation && (
              <div className="flex items-start gap-2.5">
                <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-[#8b1e1e]" />
                <div>
                  <div className="text-xs text-[#6b5b4b]">Nghề nghiệp</div>
                  <div className="font-medium">{person.occupation}</div>
                </div>
              </div>
            )}

            {(person.hometown || person.burialPlace) && (
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8b1e1e]" />
                <div>
                  {person.hometown && (
                    <div>
                      <span className="text-xs text-[#6b5b4b]">Quê quán: </span>
                      <span className="font-medium">{person.hometown}</span>
                    </div>
                  )}
                  {person.burialPlace && (
                    <div className="mt-0.5">
                      <span className="text-xs text-[#6b5b4b]">An táng: </span>
                      <span className="font-medium">{person.burialPlace}</span>
                      {person.burialMapUrl && (
                        <a
                          href={person.burialMapUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="ml-2 inline-flex items-center gap-0.5 text-xs font-semibold text-[#8b1e1e] underline"
                        >
                          Bản đồ <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Tiểu sử */}
          {person.biography && (
            <div>
              <h3 className="mb-1.5 font-serif-vn text-base font-bold text-[#8b1e1e]">
                Tiểu sử & Công đức
              </h3>
              <p className="whitespace-pre-line rounded-xl border border-[#e2d5be] bg-white p-4 leading-relaxed text-[#2b2118]">
                {person.biography}
              </p>
            </div>
          )}

          {/* Thông tin liên hệ riêng tư */}
          <div>
            <h3 className="mb-2 font-serif-vn text-base font-bold text-[#8b1e1e]">
              Thông tin liên hệ (Riêng tư dòng họ)
            </h3>
            {auth.isFamilyUnlocked ? (
              person.phone || person.address || person.email ? (
                <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                  {person.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-emerald-700" />
                      <span className="font-medium">{person.phone}</span>
                    </div>
                  )}
                  {person.address && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-emerald-700" />
                      <span>{person.address}</span>
                    </div>
                  )}
                  {person.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-emerald-700" />
                      <span>{person.email}</span>
                    </div>
                  )}
                </div>
              ) : (
                <p className="rounded-xl border border-[#e2d5be] bg-[#faf6ee] px-4 py-3 text-xs text-[#6b5b4b]">
                  Chưa cập nhật số điện thoại hoặc địa chỉ cho thành viên này.
                </p>
              )
            ) : (
              <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50/70 p-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2.5 text-amber-900">
                  <Lock className="h-4 w-4 shrink-0" />
                  <span className="text-xs sm:text-sm">
                    {person.hasHiddenContact
                      ? "Thông tin SĐT / Địa chỉ đang được ẩn để bảo mật."
                      : "Cần nhập Mã Dòng Họ để xem thông tin liên hệ cá nhân."}
                  </span>
                </div>
                <button
                  onClick={() => setUnlockModalOpen(true)}
                  className="shrink-0 rounded-lg bg-[#8b1e1e] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#6b1313]"
                >
                  Nhập Mã Dòng Họ
                </button>
              </div>
            )}
          </div>

          {/* Mối quan hệ gia đình */}
          <div>
            <h3 className="mb-2 flex items-center gap-1.5 font-serif-vn text-base font-bold text-[#8b1e1e]">
              <Users className="h-4 w-4" />
              <span>Quan hệ trực hệ</span>
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#e2d5be] bg-white p-3">
                <div className="mb-1 text-xs font-semibold uppercase text-[#6b5b4b]">
                  Cha / Mẹ
                </div>
                {father || mother ? (
                  <div className="space-y-1">
                    {father && (
                      <button
                        onClick={() => onSelectPerson(father)}
                        className="block text-left font-medium text-[#8b1e1e] hover:underline"
                      >
                        Cha: {father.fullName} (Đời {father.generation})
                      </button>
                    )}
                    {mother && (
                      <button
                        onClick={() => onSelectPerson(mother)}
                        className="block text-left font-medium text-[#8b1e1e] hover:underline"
                      >
                        Mẹ: {mother.fullName}
                      </button>
                    )}
                  </div>
                ) : (
                  <span className="text-xs text-[#6b5b4b]">Chưa gắn thông tin</span>
                )}
              </div>

              <div className="rounded-xl border border-[#e2d5be] bg-white p-3">
                <div className="mb-1 text-xs font-semibold uppercase text-[#6b5b4b]">
                  Vợ / Chồng
                </div>
                {spouses.length > 0 ? (
                  <div className="space-y-1">
                    {spouses.map((sp) => (
                      <button
                        key={sp.id}
                        onClick={() => onSelectPerson(sp)}
                        className="block text-left font-medium text-[#8b1e1e] hover:underline"
                      >
                        {sp.fullName}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="text-xs text-[#6b5b4b]">Chưa có / Chưa cập nhật</span>
                )}
              </div>
            </div>

            {children.length > 0 && (
              <div className="mt-3 rounded-xl border border-[#e2d5be] bg-white p-3">
                <div className="mb-2 text-xs font-semibold uppercase text-[#6b5b4b]">
                  Con cái ({children.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {children.map((ch) => (
                    <button
                      key={ch.id}
                      onClick={() => onSelectPerson(ch)}
                      className="rounded-lg border border-[#d8c4a0] bg-[#faf6ee] px-3 py-1.5 text-xs font-medium text-[#2b2118] hover:border-[#8b1e1e] hover:text-[#8b1e1e]"
                    >
                      {ch.fullName} (Đời {ch.generation})
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
