import { Person } from "@/types/family";

const CSV_HEADERS = [
  "id",
  "fullName",
  "otherName",
  "gender",
  "generation",
  "sect",
  "branch",
  "roleTitle",
  "birthDate",
  "deathDate",
  "deathLunar",
  "isAlive",
  "isBloodline",
  "fatherId",
  "motherId",
  "spouseIds",
  "birthOrder",
  "hometown",
  "burialPlace",
  "burialMapUrl",
  "occupation",
  "biography",
  "phone",
  "address",
  "email",
] as const;

function escapeCsvCell(val: string | number | boolean | undefined): string {
  if (val === undefined || val === null) return "";
  const str = String(val);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportPeopleToCsv(people: Person[]): string {
  const rows = [CSV_HEADERS.join(",")];
  for (const p of people) {
    const line = [
      escapeCsvCell(p.id),
      escapeCsvCell(p.fullName),
      escapeCsvCell(p.otherName),
      escapeCsvCell(p.gender),
      escapeCsvCell(p.generation),
      escapeCsvCell(p.sect),
      escapeCsvCell(p.branch),
      escapeCsvCell(p.roleTitle),
      escapeCsvCell(p.birthDate),
      escapeCsvCell(p.deathDate),
      escapeCsvCell(p.deathLunar),
      escapeCsvCell(p.isAlive ? "true" : "false"),
      escapeCsvCell(p.isBloodline ? "true" : "false"),
      escapeCsvCell(p.fatherId),
      escapeCsvCell(p.motherId),
      escapeCsvCell((p.spouseIds || []).join(";")),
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
  // BOM UTF-8 để Excel mở tiếng Việt không bị lỗi font
  return "\uFEFF" + rows.join("\r\n");
}

function parseCsvRow(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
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
        cells.push(current);
        current = "";
      } else {
        current += ch;
      }
    }
  }
  cells.push(current);
  return cells;
}

export function parseCsvToPeople(csvText: string): Person[] {
  const cleaned = csvText.replace(/^\uFEFF/, "").trim();
  if (!cleaned) return [];

  const lines = cleaned.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const headerCells = parseCsvRow(lines[0]).map((h) => h.trim());
  const indexOf = (name: string) => headerCells.indexOf(name);

  const people: Person[] = [];

  for (let r = 1; r < lines.length; r++) {
    const row = parseCsvRow(lines[r]);
    const get = (col: string): string | undefined => {
      const idx = indexOf(col);
      if (idx === -1 || idx >= row.length) return undefined;
      const val = row[idx].trim();
      return val === "" ? undefined : val;
    };

    const fullName = get("fullName");
    if (!fullName) continue;

    const id = get("id") || `csv_${Date.now()}_${r}`;
    const genderRaw = (get("gender") || "male").toLowerCase();
    const gender = genderRaw === "female" || genderRaw === "nữ" ? "female" : "male";
    const generation = Math.max(1, parseInt(get("generation") || "1", 10) || 1);
    const isAliveRaw = (get("isAlive") || "true").toLowerCase();
    const isAlive = isAliveRaw !== "false" && isAliveRaw !== "0" && isAliveRaw !== "không";
    const isBloodRaw = (get("isBloodline") || "true").toLowerCase();
    const isBloodline = isBloodRaw !== "false" && isBloodRaw !== "0";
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

  return people;
}
