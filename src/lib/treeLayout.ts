import dagre from "@dagrejs/dagre";
import type { Edge, Node } from "@xyflow/react";
import { Person } from "@/types/family";

export interface PersonNodeData extends Record<string, unknown> {
  person: Person;
  spouse?: Person;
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

  const visiblePersons = people.filter((p) => {
    if (spousePairedIntoCard.has(p.id)) return false;
    if (allowedIds && !allowedIds.has(p.id)) return false;
    if (hiddenByCollapse.has(p.id)) return false;
    if (p.generation < options.minGen || p.generation > options.maxGen) {
      return false;
    }
    if (options.sect !== "ALL") {
      // Giữ lại các đời gốc (Đời 1-2) để cây không bị đứt gốc khi lọc theo Phái
      const isRootGen = p.generation <= 2;
      if (!isRootGen && p.sect !== options.sect) {
        return false;
      }
    }
    if (options.branch !== "ALL") {
      // Giữ lại các đời gốc (Đời 1-2) để cây không bị đứt gốc khi lọc theo Chi
      const isRootGen = p.generation <= 2;
      if (!isRootGen && p.branch !== options.branch) {
        return false;
      }
    }
    return true;
  });

  const visibleSet = new Set(visiblePersons.map((p) => p.id));

  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({
    rankdir: "TB",
    nodesep: 38,
    ranksep: 72,
    marginx: 24,
    marginy: 24,
  });

  const nodeHeights = new Map<string, number>();

  for (const p of visiblePersons) {
    const primarySpouse =
      p.spouseIds.length > 0 ? byId.get(p.spouseIds[0]) : undefined;
    const height = primarySpouse ? NODE_HEIGHT_COUPLE : NODE_HEIGHT_SINGLE;
    nodeHeights.set(p.id, height);
    g.setNode(p.id, { width: NODE_WIDTH, height });
  }

  const edges: Edge[] = [];

  for (const p of visiblePersons) {
    const parentId =
      (p.fatherId && visibleSet.has(p.fatherId) && p.fatherId) ||
      (p.motherId && visibleSet.has(p.motherId) && p.motherId) ||
      undefined;

    if (parentId) {
      g.setEdge(parentId, p.id);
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

  dagre.layout(g);

  const nodes: Node<PersonNodeData>[] = visiblePersons.map((p) => {
    const pos = g.node(p.id);
    const height = nodeHeights.get(p.id) || NODE_HEIGHT_SINGLE;
    const primarySpouse =
      p.spouseIds.length > 0 ? byId.get(p.spouseIds[0]) : undefined;
    const children = childrenMap.get(p.id) || [];

    return {
      id: p.id,
      type: "personNode",
      position: {
        x: pos.x - NODE_WIDTH / 2,
        y: pos.y - height / 2,
      },
      data: {
        person: p,
        spouse: primarySpouse,
        hasChildren: children.length > 0,
        isCollapsed: options.collapsedIds.has(p.id),
        isHighlighted: options.highlightedId === p.id,
        isFocusedRoot: options.rootPersonId === p.id,
      },
    };
  });

  return { nodes, edges, visibleCount: visiblePersons.length };
}
