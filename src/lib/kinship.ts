import { Person } from "@/types/family";

export interface KinshipResult {
  callAtoB: string; // A gọi B là gì
  callBtoA: string; // B gọi A là gì
  summary: string;
  commonAncestor?: Person;
  pathA: Person[];
  pathB: Person[];
}

function getAncestorsWithDepth(
  startId: string,
  byId: Map<string, Person>
): Map<string, { depth: number; path: Person[] }> {
  const result = new Map<string, { depth: number; path: Person[] }>();
  const queue: { id: string; depth: number; path: Person[] }[] = [];

  const startPerson = byId.get(startId);
  if (!startPerson) return result;

  queue.push({ id: startId, depth: 0, path: [startPerson] });

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (result.has(curr.id)) continue;
    result.set(curr.id, { depth: curr.depth, path: curr.path });

    const p = byId.get(curr.id);
    if (!p) continue;

    if (p.fatherId && byId.has(p.fatherId)) {
      const f = byId.get(p.fatherId)!;
      queue.push({
        id: f.id,
        depth: curr.depth + 1,
        path: [...curr.path, f],
      });
    }
    if (p.motherId && byId.has(p.motherId)) {
      const m = byId.get(p.motherId)!;
      queue.push({
        id: m.id,
        depth: curr.depth + 1,
        path: [...curr.path, m],
      });
    }
  }

  return result;
}

function directAncestorTerm(depth: number, gender: "male" | "female"): string {
  if (depth === 1) return gender === "male" ? "Cha (Bố)" : "Mẹ";
  if (depth === 2) return gender === "male" ? "Ông nội" : "Bà nội";
  if (depth === 3) return gender === "male" ? "Cụ ông" : "Cụ bà";
  if (depth === 4) return gender === "male" ? "Kỵ ông" : "Kỵ bà";
  return `Tổ tiên đời trên (${depth} đời)`;
}

function directDescendantTerm(depth: number): string {
  if (depth === 1) return "Con";
  if (depth === 2) return "Cháu";
  if (depth === 3) return "Chắt";
  if (depth === 4) return "Chút (Chít)";
  return `Hậu duệ (${depth} đời dưới)`;
}

function determineOlderBranch(
  branchA: Person[],
  branchB: Person[]
): "A_OLDER" | "B_OLDER" | "UNKNOWN" {
  // branchA[length-1] == commonAncestor, branchA[length-2] == child of commonAncestor on A's side
  const childA = branchA.length >= 2 ? branchA[branchA.length - 2] : undefined;
  const childB = branchB.length >= 2 ? branchB[branchB.length - 2] : undefined;
  if (!childA || !childB) return "UNKNOWN";

  if (
    childA.birthOrder !== undefined &&
    childB.birthOrder !== undefined &&
    childA.birthOrder !== childB.birthOrder
  ) {
    return childA.birthOrder < childB.birthOrder ? "A_OLDER" : "B_OLDER";
  }

  const yA = parseInt(childA.birthDate?.slice(-4) || "", 10);
  const yB = parseInt(childB.birthDate?.slice(-4) || "", 10);
  if (!isNaN(yA) && !isNaN(yB) && yA !== yB) {
    return yA < yB ? "A_OLDER" : "B_OLDER";
  }
  return "UNKNOWN";
}

export function calculateKinship(
  people: Person[],
  personAId: string,
  personBId: string
): KinshipResult {
  const byId = new Map<string, Person>(people.map((p) => [p.id, p]));
  const personA = byId.get(personAId);
  const personB = byId.get(personBId);

  if (!personA || !personB) {
    return {
      callAtoB: "Không xác định",
      callBtoA: "Không xác định",
      summary: "Vui lòng chọn đầy đủ 2 thành viên.",
      pathA: [],
      pathB: [],
    };
  }

  if (personA.id === personB.id) {
    return {
      callAtoB: "Chính mình",
      callBtoA: "Chính mình",
      summary: "Hai người đang chọn là cùng một thành viên.",
      pathA: [personA],
      pathB: [personB],
    };
  }

  // Kiểm tra quan hệ vợ chồng trực tiếp
  if (personA.spouseIds.includes(personB.id)) {
    return {
      callAtoB: personB.gender === "male" ? "Chồng" : "Vợ",
      callBtoA: personA.gender === "male" ? "Chồng" : "Vợ",
      summary: `${personA.fullName} và ${personB.fullName} là vợ chồng.`,
      pathA: [personA],
      pathB: [personB],
    };
  }

  // Nếu một người là dâu/rể, ánh xạ sang người phối ngẫu huyết thống để dò cây tổ tiên
  let effectiveA = personA;
  let spouseNoteA = "";
  if (!personA.isBloodline && personA.spouseIds.length > 0) {
    const sp = byId.get(personA.spouseIds[0]);
    if (sp) {
      effectiveA = sp;
      spouseNoteA = personA.gender === "female" ? " (theo chồng)" : " (theo vợ)";
    }
  }

  let effectiveB = personB;
  let spouseNoteB = "";
  if (!personB.isBloodline && personB.spouseIds.length > 0) {
    const sp = byId.get(personB.spouseIds[0]);
    if (sp) {
      effectiveB = sp;
      spouseNoteB = personB.gender === "female" ? " (theo chồng)" : " (theo vợ)";
    }
  }

  const ancA = getAncestorsWithDepth(effectiveA.id, byId);
  const ancB = getAncestorsWithDepth(effectiveB.id, byId);

  let lca: Person | undefined;
  let bestScore = Infinity;
  let depthA = 0;
  let depthB = 0;
  let pathA: Person[] = [];
  let pathB: Person[] = [];

  for (const [ancId, infoA] of ancA) {
    const infoB = ancB.get(ancId);
    if (infoB) {
      const score = infoA.depth + infoB.depth;
      if (score < bestScore) {
        bestScore = score;
        lca = byId.get(ancId);
        depthA = infoA.depth;
        depthB = infoB.depth;
        pathA = infoA.path;
        pathB = infoB.path;
      }
    }
  }

  if (!lca) {
    const genDiff = personB.generation - personA.generation;
    return {
      callAtoB:
        genDiff < 0
          ? `Bậc bề trên (cách ${Math.abs(genDiff)} đời)`
          : genDiff > 0
          ? `Bậc con cháu (cách ${genDiff} đời)`
          : "Cùng thế hệ trong họ",
      callBtoA:
        genDiff > 0
          ? `Bậc bề trên (cách ${genDiff} đời)`
          : genDiff < 0
          ? `Bậc con cháu (cách ${Math.abs(genDiff)} đời)`
          : "Cùng thế hệ trong họ",
      summary:
        "Chưa nối đủ cha/mẹ trên cây để tìm tổ tiên chung gần nhất, ước lượng theo số Đời.",
      pathA: [personA],
      pathB: [personB],
    };
  }

  // Trường hợp trực hệ: B là tổ tiên của A
  if (depthB === 0) {
    const callAtoB = directAncestorTerm(depthA, personB.gender) + spouseNoteB;
    const callBtoA = directDescendantTerm(depthA) + spouseNoteA;
    return {
      callAtoB,
      callBtoA,
      summary: `${personB.fullName} là bậc trên trực hệ ${depthA} đời của ${personA.fullName}.`,
      commonAncestor: lca,
      pathA,
      pathB,
    };
  }

  // Trường hợp trực hệ: A là tổ tiên của B
  if (depthA === 0) {
    const callAtoB = directDescendantTerm(depthB) + spouseNoteB;
    const callBtoA = directAncestorTerm(depthB, personA.gender) + spouseNoteA;
    return {
      callAtoB,
      callBtoA,
      summary: `${personA.fullName} là bậc trên trực hệ ${depthB} đời của ${personB.fullName}.`,
      commonAncestor: lca,
      pathA,
      pathB,
    };
  }

  // Cùng thế hệ ngang hàng (depthA === depthB)
  const olderSide = determineOlderBranch(pathA, pathB);
  if (depthA === depthB) {
    const prefix = depthA === 1 ? "ruột" : "họ";
    let callAtoB = `Anh/Chị/Em ${prefix}`;
    let callBtoA = `Anh/Chị/Em ${prefix}`;

    if (olderSide === "A_OLDER") {
      callAtoB = personB.gender === "male" ? `Em trai (${prefix})` : `Em gái (${prefix})`;
      callBtoA = personA.gender === "male" ? `Anh trai (${prefix})` : `Chị gái (${prefix})`;
    } else if (olderSide === "B_OLDER") {
      callAtoB = personB.gender === "male" ? `Anh trai (${prefix})` : `Chị gái (${prefix})`;
      callBtoA = personA.gender === "male" ? `Em trai (${prefix})` : `Em gái (${prefix})`;
    }

    return {
      callAtoB: callAtoB + spouseNoteB,
      callBtoA: callBtoA + spouseNoteA,
      summary: `Hai người cùng thế hệ (cách cụ chung ${lca.fullName} ${depthA} đời).`,
      commonAncestor: lca,
      pathA,
      pathB,
    };
  }

  // Khác thế hệ (B là bậc trên của A, tức depthB < depthA)
  const diff = Math.abs(depthA - depthB);
  const bIsHigher = depthB < depthA;

  if (diff === 1) {
    let higherCallsLower = "Cháu";
    let lowerCallsHigher = "Bác / Chú / Cô";

    if (bIsHigher) {
      if (olderSide === "B_OLDER") {
        lowerCallsHigher = personB.gender === "male" ? "Bác (trai)" : "Bác (gái)";
      } else if (olderSide === "A_OLDER") {
        lowerCallsHigher = personB.gender === "male" ? "Chú" : "Cô";
      } else {
        lowerCallsHigher = personB.gender === "male" ? "Bác / Chú" : "Bác / Cô";
      }
      return {
        callAtoB: lowerCallsHigher + spouseNoteB,
        callBtoA: higherCallsLower + spouseNoteA,
        summary: `${personB.fullName} là vai trên 1 đời (nhánh của cụ chung ${lca.fullName}).`,
        commonAncestor: lca,
        pathA,
        pathB,
      };
    } else {
      if (olderSide === "A_OLDER") {
        lowerCallsHigher = personA.gender === "male" ? "Bác (trai)" : "Bác (gái)";
      } else if (olderSide === "B_OLDER") {
        lowerCallsHigher = personA.gender === "male" ? "Chú" : "Cô";
      } else {
        lowerCallsHigher = personA.gender === "male" ? "Bác / Chú" : "Bác / Cô";
      }
      return {
        callAtoB: higherCallsLower + spouseNoteB,
        callBtoA: lowerCallsHigher + spouseNoteA,
        summary: `${personA.fullName} là vai trên 1 đời (nhánh của cụ chung ${lca.fullName}).`,
        commonAncestor: lca,
        pathA,
        pathB,
      };
    }
  }

  // Chênh 2 đời trở lên (Ông/Bà họ - Cháu họ, Cụ họ - Chắt họ)
  const seniorTerm = (g: "male" | "female") => {
    if (diff === 2) return g === "male" ? "Ông (họ)" : "Bà (họ)";
    if (diff === 3) return g === "male" ? "Cụ ông (họ)" : "Cụ bà (họ)";
    return g === "male" ? `Bề trên ${diff} đời (Ông)` : `Bề trên ${diff} đời (Bà)`;
  };
  const juniorTerm = diff === 2 ? "Cháu (họ)" : diff === 3 ? "Chắt (họ)" : `Con cháu dưới ${diff} đời`;

  if (bIsHigher) {
    return {
      callAtoB: seniorTerm(personB.gender) + spouseNoteB,
      callBtoA: juniorTerm + spouseNoteA,
      summary: `${personB.fullName} hơn ${personA.fullName} ${diff} đời theo tổ tiên chung ${lca.fullName}.`,
      commonAncestor: lca,
      pathA,
      pathB,
    };
  }

  return {
    callAtoB: juniorTerm + spouseNoteB,
    callBtoA: seniorTerm(personA.gender) + spouseNoteA,
    summary: `${personA.fullName} hơn ${personB.fullName} ${diff} đời theo tổ tiên chung ${lca.fullName}.`,
    commonAncestor: lca,
    pathA,
    pathB,
  };
}
