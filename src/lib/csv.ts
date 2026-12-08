import { removeDiacritics } from "@/lib/vietnamese";
import { Person } from "@/types/family";

export const CSV_HEADERS_VI = [
  "Mã số",
  "Họ và tên",
  "Tên húy / Tên khác",
  "Giới tính",
  "Đời thứ",
  "Phái",
  "Chi",
  "Vai trò / Chức danh",
  "Ngày sinh (Dương lịch)",
  "Tình trạng",
  "Ngày mất (Dương lịch)",
  "Ngày giỗ (Âm lịch)",
  "Quan hệ huyết thống",
  "Cha (Mã số hoặc Họ tên)",
  "Mẹ (Mã số hoặc Họ tên)",
  "Vợ / Chồng (Mã số hoặc Họ tên)",
  "Con thứ mấy",
  "Quê quán",
  "Nơi an táng",
  "Link bản đồ mộ phần",
  "Nghề nghiệp",
  "Tiểu sử / Công đức",
  "Số điện thoại",
  "Địa chỉ hiện tại",
  "Email",
] as const;

type FieldKey =
  | "id"
  | "fullName"
  | "otherName"
  | "gender"
  | "generation"
  | "sect"
  | "branch"
  | "roleTitle"
  | "birthDate"
  | "isAlive"
  | "deathDate"
  | "deathLunar"
  | "isBloodline"
  | "fatherId"
  | "motherId"
  | "spouseIds"
  | "birthOrder"
  | "hometown"
  | "burialPlace"
  | "burialMapUrl"
  | "occupation"
  | "biography"
  | "phone"
  | "address"
  | "email";

const HEADER_ALIASES: Record<FieldKey, string[]> = {
  id: ["id", "ma so", "ma thanh vien", "ma"],
  fullName: ["fullname", "ho va ten", "ho ten", "ten"],
  otherName: ["othername", "ten huy / ten khac", "ten huy", "ten khac", "tu hieu"],
  gender: ["gender", "gioi tinh"],
  generation: ["generation", "doi thu", "doi"],
  sect: ["sect", "phai"],
  branch: ["branch", "chi", "chi / phai"],
  roleTitle: ["roletitle", "vai tro / chuc danh", "vai tro", "chuc danh"],
  birthDate: ["birthdate", "ngay sinh (duong lich)", "ngay sinh", "nam sinh"],
  isAlive: ["isalive", "tinh trang", "con song"],
  deathDate: ["deathdate", "ngay mat (duong lich)", "ngay mat", "nam mat"],
  deathLunar: ["deathlunar", "ngay gio (am lich)", "ngay gio am lich", "ngay gio"],
  isBloodline: ["isbloodline", "quan he huyet thong", "huyet thong", "dong chinh"],
  fatherId: ["fatherid", "cha (ma so hoac ho ten)", "cha", "bo", "ten cha"],
  motherId: ["motherid", "me (ma so hoac ho ten)", "me", "ten me"],
  spouseIds: [
    "spouseids",
    "vo / chong (ma so hoac ho ten)",
    "vo / chong",
    "vo chong",
    "vo",
    "chong",
  ],
  birthOrder: ["birthorder", "con thu may", "thu tu con", "thu tu"],
  hometown: ["hometown", "que quan"],
  burialPlace: ["burialplace", "noi an tang", "mo phan"],
  burialMapUrl: ["burialmapurl", "link ban do mo phan", "ban do mo phan"],
  occupation: ["occupation", "nghe nghiep"],
  biography: ["biography", "tieu su / cong duc", "tieu su", "cong duc"],
  phone: ["phone", "so dien thoai", "sdt", "dien thoai"],
  address: ["address", "dia chi hien tai", "dia chi"],
  email: ["email"],
};

function escapeCsvCell(val: string | number | boolean | undefined): string {
  if (val === undefined || val === null) return "";
  const str = String(val);
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function serializePeopleRows(people: Person[]): string {
  const rows = [CSV_HEADERS_VI.map((h) => escapeCsvCell(h)).join(",")];
  for (const p of people) {
    const line = [
      escapeCsvCell(p.id),
      escapeCsvCell(p.fullName),
      escapeCsvCell(p.otherName),
      escapeCsvCell(p.gender === "female" ? "Nữ" : "Nam"),
      escapeCsvCell(p.generation),
      escapeCsvCell(p.sect),
      escapeCsvCell(p.branch),
      escapeCsvCell(p.roleTitle),
      escapeCsvCell(p.birthDate),
      escapeCsvCell(p.isAlive ? "Còn sống" : "Đã mất"),
      escapeCsvCell(p.deathDate),
      escapeCsvCell(p.deathLunar),
      escapeCsvCell(p.isBloodline ? "Con cháu ruột" : "Dâu - Rể"),
      escapeCsvCell(p.fatherId),
      escapeCsvCell(p.motherId),
      escapeCsvCell((p.spouseIds || []).join("; ")),
      escapeCsvCell(p.birthOrder),
      escapeCsvCell(p.hometown),
      escapeCsvCell(p.burialPlace),
      escapeCsvCell(p.burialMapUrl),
      escapeCsvCell(p.occupation),
      escapeCsvCell(p.biography),
      escapeCsvCell(p.phone),
      escapeCsvCell(p.address),
      escapeCsvCell(p.email),
    ].join(",");
    rows.push(line);
  }
  // BOM UTF-8 để Google Sheets và Excel mở tiếng Việt không bị lỗi font
  return "\uFEFF" + rows.join("\r\n");
}

export function exportPeopleToCsv(people: Person[]): string {
  return serializePeopleRows(people);
}

/**
 * Tạo file bảng tính mẫu 100% tiếng Việt để mở trực tiếp trên Google Sheets / Excel.
 */
export function exportVietnameseTemplateCsv(): string {
  const samplePeople: Person[] = [
    {
      id: "1",
      fullName: "Nguyễn Tấn A (Mẫu - Xóa dòng này khi nhập)",
      otherName: "Húy Phúc An",
      gender: "male",
      generation: 1,
      sect: "Phái Nhì",
      branch: "",
      roleTitle: "Thủy Tổ Đời 1",
      birthDate: "1800",
      isAlive: false,
      deathDate: "1870",
      deathLunar: "12/03",
      isBloodline: true,
      spouseIds: ["2"],
      birthOrder: 1,
      hometown: "Thôn Nam Hà, xã Thăng An, TP. Đà Nẵng",
      burialPlace: "Nghĩa trang Dòng họ",
      biography: "Ví dụ cách nhập Cụ Thủy Tổ (có thể sửa trực tiếp hoặc xóa dòng mẫu này).",
    },
    {
      id: "2",
      fullName: "Trần Thị B (Mẫu)",
      gender: "female",
      generation: 1,
      sect: "Phái Nhì",
      roleTitle: "Thủy Tổ Mẫu",
      birthDate: "1805",
      isAlive: false,
      deathDate: "1878",
      deathLunar: "19/08",
      isBloodline: false,
      spouseIds: ["1"],
      hometown: "Quảng Nam",
    },
    {
      id: "3",
      fullName: "Nguyễn Tấn C (Mẫu)",
      gender: "male",
      generation: 2,
      sect: "Phái Nhì",
      branch: "Chi 1",
      roleTitle: "Trưởng Chi 1",
      birthDate: "1830",
      isAlive: false,
      deathDate: "1902",
      deathLunar: "05/05",
      isBloodline: true,
      fatherId: "1",
      motherId: "2",
      spouseIds: [],
      birthOrder: 1,
      biography: "Ở cột Cha và Mẹ có thể gõ Mã số (1, 2) hoặc gõ thẳng Họ và tên đều được.",
    },
  ];
  return serializePeopleRows(samplePeople);
}

/**
 * Đọc chuẩn RFC-4180 (hỗ trợ ô có xuống dòng bên trong dấu ngoặc kép).
 */
function parseCsvMatrix(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    if (inQuotes) {
      if (ch === '"' && csvText[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(current);
        current = "";
      } else if (ch === "\r" || ch === "\n") {
        if (ch === "\r" && csvText[i + 1] === "\n") i++;
        row.push(current);
        if (row.some((c) => c.trim() !== "")) {
          rows.push(row);
        }
        row = [];
        current = "";
      } else {
        current += ch;
      }
    }
  }

  row.push(current);
  if (row.some((c) => c.trim() !== "")) {
    rows.push(row);
  }
  return rows;
}

function buildColumnIndexMap(headerRow: string[]): Map<FieldKey, number> {
  const map = new Map<FieldKey, number>();
  const normalizedHeaders = headerRow.map((h) => removeDiacritics(h));

  for (const [field, aliases] of Object.entries(HEADER_ALIASES) as [
    FieldKey,
    string[],
  ][]) {
    for (const alias of aliases) {
      const idx = normalizedHeaders.indexOf(alias);
      if (idx !== -1) {
        map.set(field, idx);
        break;
      }
    }
  }
  return map;
}

function resolvePersonRef(
  rawRef: string | undefined,
  byId: Map<string, Person>,
  byName: Map<string, Person[]>
): string | undefined {
  if (!rawRef) return undefined;
  const trimmed = rawRef.trim();
  if (!trimmed) return undefined;
  if (byId.has(trimmed)) return trimmed;

  const normalized = removeDiacritics(trimmed);
  const matches = byName.get(normalized);
  if (matches && matches.length > 0) {
    // Ưu tiên người ở đời trên cùng nếu trùng tên
    const sorted = [...matches].sort((a, b) => a.generation - b.generation);
    return sorted[0].id;
  }
  return trimmed;
}

export function parseCsvToPeople(
  csvText: string,
  existingPeople: Person[] = []
): Person[] {
  const cleaned = csvText.replace(/^\uFEFF/, "").trim();
  if (!cleaned) return [];

  const matrix = parseCsvMatrix(cleaned);
  if (matrix.length < 2) return [];

  const colMap = buildColumnIndexMap(matrix[0]);
  const people: Person[] = [];

  for (let r = 1; r < matrix.length; r++) {
    const row = matrix[r];
    const get = (field: FieldKey): string | undefined => {
      const idx = colMap.get(field);
      if (idx === undefined || idx >= row.length) return undefined;
      const val = row[idx].trim();
      return val === "" ? undefined : val;
    };

    const fullName = get("fullName");
    if (!fullName) continue;

    const id = get("id") || `tv_${Date.now()}_${r}`;
    const genderNorm = removeDiacritics(get("gender") || "nam");
    const gender =
      genderNorm === "female" ||
      genderNorm === "nu" ||
      genderNorm === "f" ||
      genderNorm === "gai"
        ? "female"
        : "male";

    const generation = Math.max(1, parseInt(get("generation") || "1", 10) || 1);

    const aliveNorm = removeDiacritics(get("isAlive") || "con song");
    const isAlive = !(
      aliveNorm === "false" ||
      aliveNorm === "0" ||
      aliveNorm === "khong" ||
      aliveNorm.includes("mat") ||
      aliveNorm.includes("khuat")
    );

    const bloodNorm = removeDiacritics(get("isBloodline") || "con chau ruot");
    const isBloodline = !(
      bloodNorm === "false" ||
      bloodNorm === "0" ||
      bloodNorm.includes("dau") ||
      bloodNorm.includes("re") ||
      bloodNorm.includes("ngoai")
    );

    const spouseRaw = get("spouseIds");
    const spouseIds = spouseRaw
      ? spouseRaw
          .split(/[;|]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const birthOrderRaw = get("birthOrder");
    const birthOrder = birthOrderRaw ? parseInt(birthOrderRaw, 10) : undefined;

    people.push({
      id,
      fullName,
      otherName: get("otherName"),
      gender,
      generation,
      sect: get("sect"),
      branch: get("branch"),
      roleTitle: get("roleTitle"),
      birthDate: get("birthDate"),
      deathDate: get("deathDate"),
      deathLunar: get("deathLunar"),
      isAlive,
      isBloodline,
      fatherId: get("fatherId"),
      motherId: get("motherId"),
      spouseIds,
      birthOrder: Number.isNaN(birthOrder) ? undefined : birthOrder,
      hometown: get("hometown"),
      burialPlace: get("burialPlace"),
      burialMapUrl: get("burialMapUrl"),
      occupation: get("occupation"),
      biography: get("biography"),
      phone: get("phone"),
      address: get("address"),
      email: get("email"),
    });
  }

  // Cho phép người lớn tuổi nhập tên Cha/Mẹ/Vợ/Chồng thay cho Mã số -> tự quy đổi sang ID
  const combined = [...existingPeople, ...people];
  const byId = new Map<string, Person>(combined.map((p) => [p.id, p]));
  const byName = new Map<string, Person[]>();
  for (const p of combined) {
    const key = removeDiacritics(p.fullName);
    const arr = byName.get(key) || [];
    arr.push(p);
    byName.set(key, arr);
  }

  const resolvedPeople = people.map((p) => ({
    ...p,
    fatherId: resolvePersonRef(p.fatherId, byId, byName),
    motherId: resolvePersonRef(p.motherId, byId, byName),
    spouseIds: p.spouseIds
      .map((s) => resolvePersonRef(s, byId, byName))
      .filter((s): s is string => Boolean(s)),
  }));

  // Đồng bộ quan hệ vợ/chồng 2 chiều trong tập vừa nhập
  const importedById = new Map<string, Person>(
    resolvedPeople.map((p) => [p.id, p])
  );
  for (const p of resolvedPeople) {
    for (const spId of p.spouseIds) {
      const sp = importedById.get(spId);
      if (sp && !sp.spouseIds.includes(p.id)) {
        sp.spouseIds.push(p.id);
      }
    }
  }

  return resolvedPeople;
}
