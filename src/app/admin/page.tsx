"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Cloud,
  Download,
  Edit3,
  FileSpreadsheet,
  HardDrive,
  LogOut,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useFamilyData } from "@/components/FamilyProvider";
import {
  exportPeopleToCsv,
  exportVietnameseTemplateCsv,
  parseCsvToPeople,
} from "@/lib/csv";
import { matchesSearch } from "@/lib/vietnamese";
import { FamilyConfig, Person } from "@/types/family";

type AdminTab = "members" | "import-export" | "config";

const EMPTY_PERSON: Partial<Person> = {
  fullName: "",
  otherName: "",
  gender: "male",
  generation: 1,
  sect: "",
  branch: "",
  roleTitle: "",
  birthDate: "",
  deathDate: "",
  deathLunar: "",
  isAlive: true,
  isBloodline: true,
  fatherId: "",
  motherId: "",
  spouseIds: [],
  birthOrder: 1,
  hometown: "",
  burialPlace: "",
  burialMapUrl: "",
  occupation: "",
  biography: "",
  phone: "",
  address: "",
  email: "",
};

export default function AdminPage() {
  const { config, people, auth, storageMode, refreshData, loading } =
    useFamilyData();

  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<AdminTab>("members");
  const [search, setSearch] = useState("");
  const [genFilter, setGenFilter] = useState<string>("ALL");

  const [editingPerson, setEditingPerson] = useState<Partial<Person> | null>(
    null
  );
  const [isCreating, setIsCreating] = useState(false);
  const [savingPerson, setSavingPerson] = useState(false);
  const [lastSavedId, setLastSavedId] = useState<string | null>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    };
  }, []);

  // Import state
  const [importMode, setImportMode] = useState<"merge" | "replace">("merge");
  const [importing, setImporting] = useState(false);

  // Config state
  const [configDraft, setConfigDraft] = useState<FamilyConfig | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);

  const activeConfig = configDraft || config;

  const peopleById = useMemo(
    () => new Map(people.map((p) => [p.id, p])),
    [people]
  );

  const filteredPeople = useMemo(() => {
    return people
      .filter((p) => {
        if (genFilter !== "ALL" && p.generation !== Number(genFilter)) {
          return false;
        }
        if (search.trim() && !matchesSearch(p.fullName, search)) return false;
        return true;
      })
      .sort((a, b) => a.generation - b.generation);
  }, [people, genFilter, search]);

  const maxGen = useMemo(
    () => Math.max(14, people.reduce((m, p) => Math.max(m, p.generation), 1)),
    [people]
  );

  const existingSects = useMemo(
    () =>
      Array.from(
        new Set(people.map((p) => p.sect?.trim()).filter(Boolean) as string[])
      ),
    [people]
  );

  const existingBranches = useMemo(
    () =>
      Array.from(
        new Set(people.map((p) => p.branch?.trim()).filter(Boolean) as string[])
      ),
    [people]
  );

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError("");
    try {
      const res = await fetch("/api/auth/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const d = (await res.json()) as { error?: string };
        setLoginError(d.error || "Sai mật khẩu quản trị.");
        return;
      }
      setPassword("");
      await refreshData();
    } catch {
      setLoginError("Không thể kết nối máy chủ.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/admin", { method: "DELETE" });
    await refreshData();
  }

  async function handleSavePerson(e: React.FormEvent) {
    e.preventDefault();
    if (!editingPerson?.fullName?.trim()) return;
    const savedId = editingPerson.id || null;
    const savedScrollY = window.scrollY;
    const wasCreating = isCreating;
    setSavingPerson(true);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/admin/person", {
        method: wasCreating ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingPerson),
      });
      const data = (await res.json()) as { error?: string; person?: Person };
      if (!res.ok) {
        setErrorMessage(data.error || "Không thể lưu thành viên.");
        return;
      }
      const finalId = data.person?.id || savedId;
      setEditingPerson(null);
      setIsCreating(false);
      setStatusMessage(
        wasCreating
          ? "Đã thêm thành viên mới vào gia phả."
          : "Đã cập nhật hồ sơ thành viên."
      );
      await refreshData();
      if (finalId) {
        setLastSavedId(finalId);
        if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
        highlightTimerRef.current = setTimeout(() => {
          setLastSavedId(null);
        }, 2500);
      }
      requestAnimationFrame(() => {
        window.scrollTo({ top: savedScrollY, behavior: "instant" });
        if (finalId) {
          const rowEl = document.getElementById(`member-row-${finalId}`);
          if (rowEl) {
            const rect = rowEl.getBoundingClientRect();
            const outOfView = rect.top < 60 || rect.bottom > window.innerHeight - 20;
            if (outOfView) {
              rowEl.scrollIntoView({ block: "center", behavior: "smooth" });
            }
          }
        }
      });
    } catch {
      setErrorMessage("Lỗi kết nối khi lưu thành viên.");
    } finally {
      setSavingPerson(false);
    }
  }

  async function handleDeletePerson(person: Person) {
    if (
      !confirm(
        `Bạn có chắc muốn xóa "${person.fullName}" (Đời ${person.generation})?`
      )
    ) {
      return;
    }
    const savedScrollY = window.scrollY;
    setStatusMessage(null);
    setErrorMessage(null);
    const res = await fetch(
      `/api/admin/person?id=${encodeURIComponent(person.id)}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      const d = (await res.json()) as { error?: string };
      setErrorMessage(d.error || "Không thể xóa thành viên.");
      return;
    }
    setStatusMessage(`Đã xóa thành viên ${person.fullName}.`);
    await refreshData();
    requestAnimationFrame(() => {
      window.scrollTo({ top: savedScrollY, behavior: "instant" });
    });
  }

  function downloadFile(content: string, filename: string, mime: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const text = await file.text();
      let importedPeople: Person[] = [];
      if (file.name.toLowerCase().endsWith(".json")) {
        const parsed = JSON.parse(text);
        importedPeople = Array.isArray(parsed) ? parsed : [];
      } else {
        importedPeople = parseCsvToPeople(text, people);
      }

      if (importedPeople.length === 0) {
        setErrorMessage(
          "Không đọc được thành viên nào từ file. Hãy kiểm tra đúng định dạng mẫu CSV hoặc JSON."
        );
        return;
      }

      const res = await fetch("/api/admin/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: importMode, people: importedPeople }),
      });
      const data = (await res.json()) as {
        error?: string;
        importedCount?: number;
        totalCount?: number;
      };
      if (!res.ok) {
        setErrorMessage(data.error || "Nhập dữ liệu thất bại.");
        return;
      }
      setStatusMessage(
        `Đã nhập thành công ${data.importedCount} thành viên (tổng hiện có ${data.totalCount} thành viên).`
      );
      await refreshData();
    } catch {
      setErrorMessage("File không hợp lệ hoặc bị lỗi định dạng.");
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  }

  async function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault();
    if (!activeConfig) return;
    setSavingConfig(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/admin/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(activeConfig),
      });
      if (!res.ok) {
        const d = (await res.json()) as { error?: string };
        setErrorMessage(d.error || "Không thể lưu cấu hình.");
        return;
      }
      setStatusMessage("Đã lưu thông tin Phả ký & cấu hình dòng họ.");
      await refreshData();
    } catch {
      setErrorMessage("Lỗi kết nối khi lưu cấu hình.");
    } finally {
      setSavingConfig(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-[#6b5b4b]">
        Đang tải trang quản trị...
      </div>
    );
  }

  if (!auth.isAdmin) {
    return (
      <div className="mx-auto mt-10 max-w-md rounded-2xl border border-[#d4b87a] bg-[#fffdf8] p-8 shadow-lg">
        <div className="mb-5 flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#8b1e1e]/10 text-[#8b1e1e]">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="mt-3 font-serif-vn text-2xl font-bold text-[#8b1e1e]">
            Đăng Nhập Quản Trị
          </h1>
          <p className="mt-1 text-xs text-[#6b5b4b]">
            Chỉ Trưởng tộc / Người quản trị mới có quyền thêm, sửa, xóa dữ liệu
            gia phả.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase text-[#6b5b4b]">
              Mật khẩu quản trị
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu Admin..."
              className="w-full rounded-xl border border-[#d8c4a0] bg-white px-4 py-2.5 text-sm focus:border-[#8b1e1e] focus:outline-none"
              required
              autoFocus
            />
          </div>

          {loginError && (
            <div className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {loginError}
            </div>
          )}

          <button
            type="submit"
            disabled={loggingIn}
            className="w-full rounded-xl bg-[#8b1e1e] py-2.5 text-sm font-bold text-white hover:bg-[#6b1313] disabled:opacity-60"
          >
            {loggingIn ? "Đang đăng nhập..." : "Đăng nhập Quản Trị"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Storage Mode */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#e2d5be] bg-[#fffdf8] p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif-vn text-2xl font-bold text-[#8b1e1e]">
            Quản Trị Gia Phả ({people.length} thành viên)
          </h1>
          <div className="mt-1 flex items-center gap-2 text-xs">
            {storageMode === "github" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-900">
                <Cloud className="h-3.5 w-3.5" />
                Đang đồng bộ trực tiếp lên GitHub Repository
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-900">
                <HardDrive className="h-3.5 w-3.5" />
                Chế độ Local JSON (thêm GITHUB_TOKEN trên Vercel để lưu thẳng
                lên GitHub)
              </span>
            )}
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-[#d8c4a0] px-4 py-2 text-xs font-semibold text-[#6b5b4b] hover:bg-[#faf6ee]"
        >
          <LogOut className="h-4 w-4" />
          <span>Đăng xuất Admin</span>
        </button>
      </div>

      {/* Thông báo */}
      {statusMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          {errorMessage}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setTab("members")}
          className={`rounded-xl px-4 py-2 text-xs font-bold ${
            tab === "members"
              ? "bg-[#8b1e1e] text-white"
              : "border border-[#d8c4a0] bg-white text-[#6b5b4b]"
          }`}
        >
          Danh sách thành viên
        </button>
        <button
          onClick={() => setTab("import-export")}
          className={`rounded-xl px-4 py-2 text-xs font-bold ${
            tab === "import-export"
              ? "bg-[#8b1e1e] text-white"
              : "border border-[#d8c4a0] bg-white text-[#6b5b4b]"
          }`}
        >
          Nhập / Xuất Excel (CSV) &amp; JSON
        </button>
        <button
          onClick={() => {
            if (!configDraft && config) setConfigDraft(config);
            setTab("config");
          }}
          className={`rounded-xl px-4 py-2 text-xs font-bold ${
            tab === "config"
              ? "bg-[#8b1e1e] text-white"
              : "border border-[#d8c4a0] bg-white text-[#6b5b4b]"
          }`}
        >
          Thông tin Dòng họ &amp; Phả ký
        </button>
      </div>

      {/* TAB 1: DANH SÁCH THÀNH VIÊN */}
      {tab === "members" && (
        <div className="rounded-2xl border border-[#e2d5be] bg-[#fffdf8] p-5 shadow-xs">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo tên..."
                className="rounded-xl border border-[#d8c4a0] bg-white px-3.5 py-2 text-xs focus:border-[#8b1e1e] focus:outline-none"
              />
              <select
                value={genFilter}
                onChange={(e) => setGenFilter(e.target.value)}
                className="rounded-xl border border-[#d8c4a0] bg-white px-3 py-2 text-xs"
              >
                <option value="ALL">Tất cả các đời (1–{maxGen})</option>
                {Array.from({ length: maxGen }, (_, i) => i + 1).map((g) => (
                  <option key={g} value={g}>
                    Đời thứ {g}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => {
                setIsCreating(true);
                const latestGen =
                  people.length === 0
                    ? 1
                    : people.reduce((m, p) => Math.max(m, p.generation), 1);
                setEditingPerson({
                  ...EMPTY_PERSON,
                  id: `p_${Date.now()}`,
                  generation: latestGen,
                  sect: "",
                  branch: "",
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#8b1e1e] px-4 py-2 text-xs font-bold text-white hover:bg-[#6b1313]"
            >
              <Plus className="h-4 w-4" />
              <span>Thêm thành viên mới</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#e2d5be] bg-[#faf6ee] text-xs uppercase text-[#6b5b4b]">
                  <th className="px-3 py-2.5">Đời</th>
                  <th className="px-3 py-2.5">Họ và Tên</th>
                  <th className="px-3 py-2.5">Cha</th>
                  <th className="px-3 py-2.5">Mẹ</th>
                  <th className="px-3 py-2.5">Phái / Chi</th>
                  <th className="px-3 py-2.5">Sinh – Mất</th>
                  <th className="px-3 py-2.5">Ngày giỗ ÂL</th>
                  <th className="px-3 py-2.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f3ead8]">
                {filteredPeople.map((p) => {
                  const fatherName = p.fatherId
                    ? peopleById.get(p.fatherId)?.fullName
                    : undefined;
                  const motherName = p.motherId
                    ? peopleById.get(p.motherId)?.fullName
                    : undefined;
                  return (
                  <tr
                    key={p.id}
                    id={`member-row-${p.id}`}
                    className={`transition-colors duration-500 ${
                      lastSavedId === p.id
                        ? "bg-emerald-50/90"
                        : "hover:bg-[#faf6ee]/70"
                    }`}
                  >
                    <td className="px-3 py-2.5 font-bold text-[#8b1e1e]">
                      Đời {p.generation}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-serif-vn font-bold text-[#2b2118]">
                        {p.fullName}
                      </div>
                      {p.roleTitle && (
                        <div className="text-[11px] text-[#6b5b4b]">
                          {p.roleTitle}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-[#2b2118]">
                      {fatherName || "—"}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-[#2b2118]">
                      {motherName || "—"}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-[#6b5b4b]">
                      {[p.sect, p.branch].filter(Boolean).join(" • ") || "—"}
                    </td>
                    <td className="px-3 py-2.5 text-xs">
                      {p.birthDate || "?"}
                      {!p.isAlive ? ` – ${p.deathDate || "?"}` : " – nay"}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-medium text-[#8b1e1e]">
                      {p.deathLunar || "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          onClick={() => {
                            setIsCreating(false);
                            setEditingPerson({ ...p });
                          }}
                          className="rounded-lg border border-[#d8c4a0] p-1.5 text-[#2b2118] hover:bg-[#faf6ee]"
                          title="Chỉnh sửa"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeletePerson(p)}
                          className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                          title="Xóa"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: NHẬP / XUẤT HÀNG LOẠT */}
      {tab === "import-export" && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[#e2d5be] bg-[#fffdf8] p-6 shadow-xs">
            <div className="flex items-center gap-2 text-[#8b1e1e]">
              <FileSpreadsheet className="h-5 w-5" />
              <h2 className="font-serif-vn text-lg font-bold">
                Nhập hàng loạt từ Excel (CSV) / JSON
              </h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#6b5b4b]">
              Với dòng họ nhiều đời đông thành viên, bạn có thể tải file CSV mẫu
              về mở bằng Excel, điền danh sách rồi tải lên lại chỉ trong 1 lần.
            </p>

            <div className="mt-4 space-y-3">
              <div className="flex gap-3 text-xs">
                <label className="flex items-center gap-1.5 font-medium">
                  <input
                    type="radio"
                    checked={importMode === "merge"}
                    onChange={() => setImportMode("merge")}
                  />
                  Gộp / Cập nhật theo ID
                </label>
                <label className="flex items-center gap-1.5 font-medium text-red-700">
                  <input
                    type="radio"
                    checked={importMode === "replace"}
                    onChange={() => setImportMode("replace")}
                  />
                  Thay thế toàn bộ dữ liệu cũ
                </label>
              </div>

              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#c59b27] bg-[#faf6ee] px-4 py-6 text-xs font-bold text-[#8b1e1e] hover:bg-[#f3ead8]">
                <Upload className="h-4 w-4" />
                <span>
                  {importing
                    ? "Đang xử lý & đồng bộ..."
                    : "Chọn file .CSV hoặc .JSON để tải lên"}
                </span>
                <input
                  type="file"
                  accept=".csv,.json"
                  onChange={handleImportFile}
                  disabled={importing}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="rounded-2xl border border-[#e2d5be] bg-[#fffdf8] p-6 shadow-xs">
            <div className="flex items-center gap-2 text-[#8b1e1e]">
              <Download className="h-5 w-5" />
              <h2 className="font-serif-vn text-lg font-bold">
                Bảng mẫu Google Sheets / Excel &amp; Sao lưu
              </h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#6b5b4b]">
              Toàn bộ tiêu đề cột đều là <strong>Tiếng Việt dễ hiểu</strong> (có
              thể gõ <code>Nam/Nữ</code>, <code>Còn sống/Đã mất</code>, và gõ
              tên Cha/Mẹ/Vợ/Chồng trực tiếp). Mở bằng Google Sheets rồi tải về{" "}
              <code>.csv</code> để nhập lên đây.
            </p>

            <div className="mt-5 flex flex-col gap-3">
              <button
                onClick={() =>
                  downloadFile(
                    exportVietnameseTemplateCsv(),
                    "Mau_Nhap_Gia_Pha_Google_Sheets.csv",
                    "text/csv;charset=utf-8;"
                  )
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#c59b27] bg-amber-50 px-4 py-2.5 text-xs font-bold text-[#8b1e1e] hover:bg-amber-100"
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>Tải bảng mẫu Tiếng Việt (Google Sheets / Excel)</span>
              </button>

              <button
                onClick={() =>
                  downloadFile(
                    exportPeopleToCsv(people),
                    "gia-pha-tieng-viet.csv",
                    "text/csv;charset=utf-8;"
                  )
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#8b1e1e] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#6b1313]"
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>Tải dữ liệu gia phả hiện tại (.CSV Tiếng Việt)</span>
              </button>

              <button
                onClick={() =>
                  downloadFile(
                    JSON.stringify(people, null, 2),
                    "family-backup.json",
                    "application/json"
                  )
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#d8c4a0] bg-white px-4 py-2.5 text-xs font-bold text-[#2b2118] hover:bg-[#faf6ee]"
              >
                <Download className="h-4 w-4 text-[#8b1e1e]" />
                <span>Tải bản sao lưu JSON (family.json)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CẤU HÌNH DÒNG HỌ */}
      {tab === "config" && activeConfig && (
        <form
          onSubmit={handleSaveConfig}
          className="space-y-4 rounded-2xl border border-[#e2d5be] bg-[#fffdf8] p-6 shadow-xs"
        >
          <h2 className="font-serif-vn text-lg font-bold text-[#8b1e1e]">
            Thông Tin Chung &amp; Phả Ký Dòng Họ
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#6b5b4b]">
                Tên dòng họ (Tiêu đề chính)
              </label>
              <input
                type="text"
                value={activeConfig.clanName}
                onChange={(e) =>
                  setConfigDraft({ ...activeConfig, clanName: e.target.value })
                }
                className="w-full rounded-xl border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#6b5b4b]">
                Hoành phi (3–4 chữ)
              </label>
              <input
                type="text"
                value={activeConfig.horizontalPlaque}
                onChange={(e) =>
                  setConfigDraft({
                    ...activeConfig,
                    horizontalPlaque: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#6b5b4b]">
                Địa chỉ
              </label>
              <input
                type="text"
                value={activeConfig.subTitle}
                onChange={(e) =>
                  setConfigDraft({ ...activeConfig, subTitle: e.target.value })
                }
                className="w-full rounded-xl border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#6b5b4b]">
                Nguồn gốc phát tích
              </label>
              <input
                type="text"
                value={activeConfig.origin}
                onChange={(e) =>
                  setConfigDraft({ ...activeConfig, origin: e.target.value })
                }
                className="w-full rounded-xl border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#6b5b4b]">
                Vế đối trái
              </label>
              <input
                type="text"
                value={activeConfig.mottoLeft}
                onChange={(e) =>
                  setConfigDraft({
                    ...activeConfig,
                    mottoLeft: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#6b5b4b]">
                Vế đối phải
              </label>
              <input
                type="text"
                value={activeConfig.mottoRight}
                onChange={(e) =>
                  setConfigDraft({
                    ...activeConfig,
                    mottoRight: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#6b5b4b]">
              Bài Phả ký / Giới thiệu dòng họ
            </label>
            <textarea
              rows={6}
              value={activeConfig.introduction}
              onChange={(e) =>
                setConfigDraft({
                  ...activeConfig,
                  introduction: e.target.value,
                })
              }
              className="w-full rounded-xl border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={savingConfig}
            className="inline-flex items-center gap-2 rounded-xl bg-[#8b1e1e] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#6b1313] disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{savingConfig ? "Đang lưu..." : "Lưu thông tin dòng họ"}</span>
          </button>
        </form>
      )}

      {/* MODAL THÊM / SỬA THÀNH VIÊN */}
      {editingPerson && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#d4b87a] bg-[#fffdf8] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#e2d5be] pb-3">
              <h3 className="font-serif-vn text-xl font-bold text-[#8b1e1e]">
                {isCreating ? "Thêm thành viên mới" : "Chỉnh sửa hồ sơ"}
              </h3>
              <button
                onClick={() => setEditingPerson(null)}
                className="rounded-lg p-1 text-[#6b5b4b] hover:bg-[#faf6ee]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSavePerson} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold">Họ và Tên *</label>
                  <input
                    type="text"
                    required
                    value={editingPerson.fullName || ""}
                    onChange={(e) =>
                      setEditingPerson({
                        ...editingPerson,
                        fullName: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">
                    Tên Húy / Tự / Hiệu
                  </label>
                  <input
                    type="text"
                    value={editingPerson.otherName || ""}
                    onChange={(e) =>
                      setEditingPerson({
                        ...editingPerson,
                        otherName: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-bold">Đời thứ *</label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    required
                    value={editingPerson.generation || 1}
                    onChange={(e) =>
                      setEditingPerson({
                        ...editingPerson,
                        generation: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-lg border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Giới tính</label>
                  <select
                    value={editingPerson.gender || "male"}
                    onChange={(e) =>
                      setEditingPerson({
                        ...editingPerson,
                        gender: e.target.value as "male" | "female",
                      })
                    }
                    className="w-full rounded-lg border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
                  >
                    <option value="male">Nam</option>
                    <option value="female">Nữ</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-bold">
                    Phái (Cấp lớn hơn Chi)
                  </label>
                  <input
                    type="text"
                    list="giapha-sect-list"
                    placeholder="VD: Phái Nhất, Phái Nhì..."
                    value={editingPerson.sect || ""}
                    onChange={(e) =>
                      setEditingPerson({
                        ...editingPerson,
                        sect: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
                  />
                  <datalist id="giapha-sect-list">
                    {existingSects.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="mb-1 block font-bold">
                    Chi (Thuộc Phái)
                  </label>
                  <input
                    type="text"
                    list="giapha-branch-list"
                    placeholder="VD: Chi 1, Chi 2..."
                    value={editingPerson.branch || ""}
                    onChange={(e) =>
                      setEditingPerson({
                        ...editingPerson,
                        branch: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
                  />
                  <datalist id="giapha-branch-list">
                    {existingBranches.map((b) => (
                      <option key={b} value={b} />
                    ))}
                  </datalist>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-bold">
                    Vai trò (Thủy Tổ, Trưởng Phái, Trưởng Chi...)
                  </label>
                  <input
                    type="text"
                    value={editingPerson.roleTitle || ""}
                    onChange={(e) =>
                      setEditingPerson({
                        ...editingPerson,
                        roleTitle: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-bold">Cha (trên cây)</label>
                  <select
                    value={editingPerson.fatherId || ""}
                    onChange={(e) =>
                      setEditingPerson({
                        ...editingPerson,
                        fatherId: e.target.value || undefined,
                      })
                    }
                    className="w-full rounded-lg border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
                  >
                    <option value="">-- Không chọn --</option>
                    {people
                      .filter((p) => p.id !== editingPerson.id && p.gender === "male")
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          [Đ{p.generation}] {p.fullName}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold">Mẹ (trên cây)</label>
                  <select
                    value={editingPerson.motherId || ""}
                    onChange={(e) =>
                      setEditingPerson({
                        ...editingPerson,
                        motherId: e.target.value || undefined,
                      })
                    }
                    className="w-full rounded-lg border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
                  >
                    <option value="">-- Không chọn --</option>
                    {people
                      .filter(
                        (p) => p.id !== editingPerson.id && p.gender === "female"
                      )
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          [Đ{p.generation}] {p.fullName}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-bold">
                    Vợ / Chồng (hỗ trợ nhiều người)
                  </label>
                  {(editingPerson.spouseIds || []).length > 0 && (
                    <div className="mb-2 flex flex-wrap gap-1.5">
                      {(editingPerson.spouseIds || []).map((sid) => {
                        const sp = peopleById.get(sid);
                        return (
                          <span
                            key={sid}
                            className="inline-flex items-center gap-1 rounded-full border border-[#c8a96e] bg-[#faf6ee] px-2.5 py-1 text-xs font-medium text-[#2b2118]"
                          >
                            <span>
                              {sp
                                ? `[Đ${sp.generation}] ${sp.fullName}`
                                : `Mã: ${sid}`}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setEditingPerson({
                                  ...editingPerson,
                                  spouseIds: (
                                    editingPerson.spouseIds || []
                                  ).filter((id) => id !== sid),
                                })
                              }
                              className="rounded-full p-0.5 text-[#8b1e1e] hover:bg-[#8b1e1e]/10"
                              title="Gỡ bỏ vợ/chồng này"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  )}
                  <select
                    value=""
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val) return;
                      const current = editingPerson.spouseIds || [];
                      if (!current.includes(val)) {
                        setEditingPerson({
                          ...editingPerson,
                          spouseIds: [...current, val],
                        });
                      }
                    }}
                    className="w-full rounded-lg border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
                  >
                    <option value="">+ Thêm Vợ / Chồng...</option>
                    {people
                      .filter(
                        (p) =>
                          p.id !== editingPerson.id &&
                          !(editingPerson.spouseIds || []).includes(p.id)
                      )
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          [Đ{p.generation}] {p.fullName}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-bold">
                    Thứ tự con (1, 2, 3...)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editingPerson.birthOrder || ""}
                    onChange={(e) =>
                      setEditingPerson({
                        ...editingPerson,
                        birthOrder: e.target.value
                          ? Number(e.target.value)
                          : undefined,
                      })
                    }
                    className="w-full rounded-lg border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-bold">
                    Ngày sinh (DD/MM/YYYY hoặc YYYY)
                  </label>
                  <input
                    type="text"
                    value={editingPerson.birthDate || ""}
                    onChange={(e) =>
                      setEditingPerson({
                        ...editingPerson,
                        birthDate: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex items-center gap-4 pt-5">
                  <label className="flex items-center gap-1.5 font-bold">
                    <input
                      type="checkbox"
                      checked={editingPerson.isAlive ?? true}
                      onChange={(e) =>
                        setEditingPerson({
                          ...editingPerson,
                          isAlive: e.target.checked,
                        })
                      }
                    />
                    Còn sống
                  </label>
                  <label className="flex items-center gap-1.5 font-bold">
                    <input
                      type="checkbox"
                      checked={editingPerson.isBloodline ?? true}
                      onChange={(e) =>
                        setEditingPerson({
                          ...editingPerson,
                          isBloodline: e.target.checked,
                        })
                      }
                    />
                    Con cháu dòng chính
                  </label>
                </div>

                {!editingPerson.isAlive && (
                  <>
                    <div>
                      <label className="mb-1 block font-bold">
                        Ngày mất (Dương lịch)
                      </label>
                      <input
                        type="text"
                        value={editingPerson.deathDate || ""}
                        onChange={(e) =>
                          setEditingPerson({
                            ...editingPerson,
                            deathDate: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">
                        Ngày giỗ Âm lịch (DD/MM)
                      </label>
                      <input
                        type="text"
                        placeholder="VD: 12/03"
                        value={editingPerson.deathLunar || ""}
                        onChange={(e) =>
                          setEditingPerson({
                            ...editingPerson,
                            deathLunar: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">Nơi an táng</label>
                      <input
                        type="text"
                        value={editingPerson.burialPlace || ""}
                        onChange={(e) =>
                          setEditingPerson({
                            ...editingPerson,
                            burialPlace: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">
                        Link Google Maps mộ phần
                      </label>
                      <input
                        type="url"
                        value={editingPerson.burialMapUrl || ""}
                        onChange={(e) =>
                          setEditingPerson({
                            ...editingPerson,
                            burialMapUrl: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="mb-1 block font-bold">
                    Số điện thoại (Bảo mật)
                  </label>
                  <input
                    type="text"
                    value={editingPerson.phone || ""}
                    onChange={(e) =>
                      setEditingPerson({
                        ...editingPerson,
                        phone: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">
                    Địa chỉ hiện tại (Bảo mật)
                  </label>
                  <input
                    type="text"
                    value={editingPerson.address || ""}
                    onChange={(e) =>
                      setEditingPerson({
                        ...editingPerson,
                        address: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold">Tiểu sử / Công đức</label>
                <textarea
                  rows={3}
                  value={editingPerson.biography || ""}
                  onChange={(e) =>
                    setEditingPerson({
                      ...editingPerson,
                      biography: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-[#d8c4a0] bg-white px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPerson(null)}
                  className="rounded-xl border border-[#d8c4a0] px-4 py-2 text-xs font-bold text-[#6b5b4b]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingPerson}
                  className="rounded-xl bg-[#8b1e1e] px-5 py-2 text-xs font-bold text-white hover:bg-[#6b1313] disabled:opacity-60"
                >
                  {savingPerson ? "Đang lưu..." : "Lưu thành viên"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
