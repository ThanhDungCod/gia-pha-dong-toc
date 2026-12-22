import dagre from "@dagrejs/dagre";
import type { Edge, Node } from "@xyflow/react";
import { Person } from "@/types/family";

export interface PersonNodeData extends Record<string, unknown> {
  person: Person;
  spouse?: Person;
  spouses?: Person[];
  hasChildren: boolean;
  isCollapsed: boolean;
  isHighlighted: boolean;
  isFocusedRoot: boolean;
}

export interface TreeFilterOptions {
  minGen: number;
  maxGen: number;
  sect: string; // "ALL" hoặc tên Phái
  branch: string; // "ALL" hoặc tên Chi
  rootPersonId?: string;
  collapsedIds: Set<string>;
  highlightedId?: string;
}

const NODE_WIDTH = 248;
const NODE_HEIGHT_SINGLE = 104;
const NODE_HEIGHT_COUPLE = 148;

function collectDescendants(
  rootId: string,
  childrenMap: Map<string, Person[]>,
  visited: Set<string>
): void {
  if (visited.has(rootId)) return;
  visited.add(rootId);
  const children = childrenMap.get(rootId) || [];
  for (const child of children) {
    collectDescendants(child.id, childrenMap, visited);
  }
}

export function buildFamilyTreeGraph(
  people: Person[],
  options: TreeFilterOptions
): { nodes: Node<PersonNodeData>[]; edges: Edge[]; visibleCount: number } {
  const byId = new Map<string, Person>(people.map((p) => [p.id, p]));

  // Map cha/mẹ ruột -> danh sách con (ưu tiên gắn theo nhánh huyết thống)
  const childrenMap = new Map<string, Person[]>();
  for (const p of people) {
    const primaryParentId =
      (p.fatherId && byId.has(p.fatherId) && p.fatherId) ||
      (p.motherId && byId.has(p.motherId) && p.motherId) ||
      undefined;
    if (primaryParentId) {
      const list = childrenMap.get(primaryParentId) || [];
      list.push(p);
      childrenMap.set(primaryParentId, list);
    }
  }
  for (const [, list] of childrenMap) {
    list.sort((a, b) => (a.birthOrder ?? 99) - (b.birthOrder ?? 99));
  }

  // Nếu có Focus Subtree (rootPersonId) -> chỉ lấy người đó và con cháu
  let allowedIds: Set<string> | null = null;
  if (options.rootPersonId && byId.has(options.rootPersonId)) {
    allowedIds = new Set<string>();
    collectDescendants(options.rootPersonId, childrenMap, allowedIds);
  }

  // Xác định những nhánh bị thu gọn (collapsedIds): ẩn toàn bộ hậu duệ của nút đang thu gọn
  const hiddenByCollapse = new Set<string>();
  for (const cId of options.collapsedIds) {
    const children = childrenMap.get(cId) || [];
    for (const child of children) {
      collectDescendants(child.id, childrenMap, hiddenByCollapse);
    }
  }

  // Lọc các thành viên huyết thống (hoặc người không có cha mẹ & có con) để làm node chính;
  // vợ/chồng (isBloodline === false) sẽ được ghép chung trong thẻ đôi nếu có spouse là huyết thống.
  const spousePairedIntoCard = new Set<string>();
  for (const p of people) {
    if (!p.isBloodline && p.spouseIds.length > 0) {
      const primarySpouse = byId.get(p.spouseIds[0]);
      if (primarySpouse && primarySpouse.isBloodline) {
        spousePairedIntoCard.add(p.id);
      }
    }
  }

  // Khi lọc theo Phái / Chi: giữ nguyên toàn bộ chuỗi tổ tiên trực hệ từ người khớp bộ lọc ngược lên Đời 1
  let ancestorKeepSet: Set<string> | null = null;
  if (options.sect !== "ALL" || options.branch !== "ALL") {
    ancestorKeepSet = new Set<string>();
    const stack: Person[] = [];
    for (const p of people) {
      if (spousePairedIntoCard.has(p.id)) continue;
      if (allowedIds && !allowedIds.has(p.id)) continue;
      if (hiddenByCollapse.has(p.id)) continue;
      if (options.sect !== "ALL" && p.sect !== options.sect) continue;
      if (options.branch !== "ALL" && p.branch !== options.branch) continue;
      stack.push(p);
    }
    while (stack.length > 0) {
      const cur = stack.pop()!;
      if (ancestorKeepSet.has(cur.id)) continue;
      ancestorKeepSet.add(cur.id);
      if (cur.fatherId && byId.has(cur.fatherId) && !ancestorKeepSet.has(cur.fatherId)) {
        stack.push(byId.get(cur.fatherId)!);
      }
      if (cur.motherId && byId.has(cur.motherId) && !ancestorKeepSet.has(cur.motherId)) {
        stack.push(byId.get(cur.motherId)!);
      }
    }
  }

  const visiblePersons = people.filter((p) => {
    if (spousePairedIntoCard.has(p.id)) return false;
    if (allowedIds && !allowedIds.has(p.id)) return false;
    if (hiddenByCollapse.has(p.id)) return false;
    if (p.generation < options.minGen || p.generation > options.maxGen) {
      return false;
    }
    if (ancestorKeepSet) {
      return ancestorKeepSet.has(p.id);
    }
    return true;
  });

  if (visiblePersons.length === 0) {
    return { nodes: [], edges: [], visibleCount: 0 };
  }

  const visibleSet = new Set(visiblePersons.map((p) => p.id));
  const visibleById = new Map(visiblePersons.map((p) => [p.id, p]));

  const nodeHeights = new Map<string, number>();
  for (const p of visiblePersons) {
    const validSpouses = (p.spouseIds || [])
      .map((sid) => byId.get(sid))
      .filter((s): s is Person => Boolean(s));
    const height =
      validSpouses.length === 0
        ? NODE_HEIGHT_SINGLE
        : NODE_HEIGHT_COUPLE + (validSpouses.length - 1) * 24;
    nodeHeights.set(p.id, height);
  }

  // Xác định cha/mẹ hiển thị & tập con hiển thị
  const visibleParent = new Map<string, string>();
  const visibleChildren = new Map<string, string[]>();
  const edges: Edge[] = [];

  for (const p of visiblePersons) {
    const parentId =
      (p.fatherId && visibleSet.has(p.fatherId) && p.fatherId) ||
      (p.motherId && visibleSet.has(p.motherId) && p.motherId) ||
      undefined;

    if (parentId) {
      visibleParent.set(p.id, parentId);
      const list = visibleChildren.get(parentId) || [];
      list.push(p.id);
      visibleChildren.set(parentId, list);
      edges.push({
        id: `e-${parentId}-${p.id}`,
        source: parentId,
        target: p.id,
        type: "smoothstep",
        style: {
          stroke: "#8b1e1e",
          strokeWidth: 2,
        },
      });
    }
  }

  for (const [, list] of visibleChildren) {
    list.sort((a, b) => {
      const pa = visibleById.get(a)!;
      const pb = visibleById.get(b)!;
      return (pa.birthOrder ?? 99) - (pb.birthOrder ?? 99);
    });
  }

  // Tính tọa độ Y cố định theo đúng từng Đời (mỗi Đời nằm gọn trên 1 hàng ngang)
  const gensSorted = Array.from(new Set(visiblePersons.map((p) => p.generation))).sort(
    (a, b) => a - b
  );
  const minGenVis = gensSorted[0];
  const ROW_GAP = 72;
  const MARGIN_X = 24;
  const MARGIN_Y = 24;
  const MIN_NODE_GAP = 32;
  const FLOAT_GAP = 48;

  const genTopY = new Map<number, number>();
  let cursorY = MARGIN_Y;
  for (const gen of gensSorted) {
    let maxH = NODE_HEIGHT_SINGLE;
    for (const p of visiblePersons) {
      if (p.generation === gen) {
        const h = nodeHeights.get(p.id) || NODE_HEIGHT_SINGLE;
        if (h > maxH) maxH = h;
      }
    }
    genTopY.set(gen, cursorY);
    cursorY += maxH + ROW_GAP;
  }

  // Phân tách cây chính (gốc ở minGenVis) và các nhánh mồ côi (không có cha/mẹ hiển thị, generation > minGenVis)
  const collectSubtree = (rootId: string): string[] => {
    const out: string[] = [];
    const seen = new Set<string>();
    const stack = [rootId];
    while (stack.length > 0) {
      const cur = stack.pop()!;
      if (seen.has(cur)) continue;
      seen.add(cur);
      out.push(cur);
      const kids = visibleChildren.get(cur) || [];
      for (let i = kids.length - 1; i >= 0; i--) {
        if (!seen.has(kids[i])) stack.push(kids[i]);
      }
    }
    return out;
  };

  const mainRoots: string[] = [];
  const orphanRoots: string[] = [];
  for (const p of visiblePersons) {
    if (!visibleParent.has(p.id)) {
      if (p.generation === minGenVis) {
        mainRoots.push(p.id);
      } else {
        orphanRoots.push(p.id);
      }
    }
  }

  // Sắp xếp nhánh mồ côi theo đời -> chi -> tên để dễ tra cứu
  orphanRoots.sort((a, b) => {
    const pa = visibleById.get(a)!;
    const pb = visibleById.get(b)!;
    if (pa.generation !== pb.generation) return pa.generation - pb.generation;
    const br = (pa.branch || "").localeCompare(pb.branch || "", "vi");
    if (br !== 0) return br;
    return pa.fullName.localeCompare(pb.fullName, "vi");
  });

  const mainIds = new Set<string>();
  for (const rid of mainRoots) {
    for (const id of collectSubtree(rid)) mainIds.add(id);
  }

  const runDagreX = (ids: string[]): Map<string, number> => {
    const xMap = new Map<string, number>();
    if (ids.length === 0) return xMap;
    if (ids.length === 1) {
      xMap.set(ids[0], MARGIN_X);
      return xMap;
    }
    const idSet = new Set(ids);
    const g = new dagre.graphlib.Graph();
    g.setDefaultEdgeLabel(() => ({}));
    g.setGraph({
      rankdir: "TB",
      nodesep: 38,
      ranksep: 72,
      marginx: MARGIN_X,
      marginy: MARGIN_Y,
    });
    for (const id of ids) {
      g.setNode(id, {
        width: NODE_WIDTH,
        height: nodeHeights.get(id) || NODE_HEIGHT_SINGLE,
      });
    }
    for (const id of ids) {
      const parentId = visibleParent.get(id);
      if (parentId && idSet.has(parentId)) {
        g.setEdge(parentId, id);
      }
    }
    dagre.layout(g);
    for (const id of ids) {
      const pos = g.node(id);
      xMap.set(id, pos.x - NODE_WIDTH / 2);
    }
    return xMap;
  };

  const posX = new Map<string, number>();
  const rowRightX = new Map<number, number>();
  const trackRight = (gen: number, x: number) => {
    const right = x + NODE_WIDTH;
    if (!rowRightX.has(gen) || right > rowRightX.get(gen)!) {
      rowRightX.set(gen, right);
    }
  };

  // Bố trí cây chính trước
  const mainX = runDagreX(Array.from(mainIds));
  for (const [id, x] of mainX) {
    posX.set(id, x);
    trackRight(visibleById.get(id)!.generation, x);
  }

  // Đặt các nhánh mồ côi gọn sang bên phải đúng hàng Đời của chúng
  for (const rid of orphanRoots) {
    const subIds = collectSubtree(rid).filter((id) => !posX.has(id));
    if (subIds.length === 0) continue;
    const subX = runDagreX(subIds);
    let minSubX = Infinity;
    let targetStartX = MARGIN_X;
    for (const id of subIds) {
      const x = subX.get(id)!;
      if (x < minSubX) minSubX = x;
      const gen = visibleById.get(id)!.generation;
      if (rowRightX.has(gen)) {
        const candidate = rowRightX.get(gen)! + FLOAT_GAP;
        if (candidate > targetStartX) targetStartX = candidate;
      }
    }
    const shiftX = targetStartX - minSubX;
    for (const id of subIds) {
      const finalX = subX.get(id)! + shiftX;
      posX.set(id, finalX);
      trackRight(visibleById.get(id)!.generation, finalX);
    }
  }

  // Quét chống chồng lấn trái -> phải cho từng Đời
  for (const gen of gensSorted) {
    const rowIds = visiblePersons
      .filter((p) => p.generation === gen)
      .map((p) => p.id)
      .sort((a, b) => (posX.get(a) ?? 0) - (posX.get(b) ?? 0));
    for (let i = 1; i < rowIds.length; i++) {
      const prevX = posX.get(rowIds[i - 1]) ?? 0;
      const curX = posX.get(rowIds[i]) ?? 0;
      if (curX < prevX + NODE_WIDTH + MIN_NODE_GAP) {
        posX.set(rowIds[i], prevX + NODE_WIDTH + MIN_NODE_GAP);
      }
    }
  }

  const nodes: Node<PersonNodeData>[] = visiblePersons.map((p) => {
    const validSpouses = (p.spouseIds || [])
      .map((sid) => byId.get(sid))
      .filter((s): s is Person => Boolean(s));
    const primarySpouse = validSpouses[0];
    const children = childrenMap.get(p.id) || [];

    return {
      id: p.id,
      type: "personNode",
      position: {
        x: posX.get(p.id) ?? MARGIN_X,
        y: genTopY.get(p.generation) ?? MARGIN_Y,
      },
      data: {
        person: p,
        spouse: primarySpouse,
        spouses: validSpouses,
        hasChildren: children.length > 0,
        isCollapsed: options.collapsedIds.has(p.id),
        isHighlighted: options.highlightedId === p.id,
        isFocusedRoot: options.rootPersonId === p.id,
      },
    };
  });

  return { nodes, edges, visibleCount: visiblePersons.length };
}
