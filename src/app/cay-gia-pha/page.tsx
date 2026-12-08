"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Controls,
  Edge,
  MiniMap,
  Node,
  ReactFlow,
  ReactFlowInstance,
  useEdgesState,
  useNodesState,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { toPng } from "html-to-image";
import {
  Download,
  GitFork,
  ListTree,
  Printer,
  RotateCcw,
  Search,
} from "lucide-react";
import { useFamilyData } from "@/components/FamilyProvider";
import OutlineTreeView from "@/components/OutlineTreeView";
import PersonModal from "@/components/PersonModal";
import PersonNode from "@/components/PersonNode";
import { buildFamilyTreeGraph, PersonNodeData } from "@/lib/treeLayout";
import { matchesSearch } from "@/lib/vietnamese";
import { Person } from "@/types/family";

const nodeTypes = {
  personNode: PersonNode,
};

type ViewMode = "graph" | "outline";

export default function FamilyTreePage() {
  const { config, people, loading } = useFamilyData();

  const [viewMode, setViewMode] = useState<ViewMode>("graph");
  const [searchQuery, setSearchQuery] = useState("");
  const [sectFilter, setSectFilter] = useState("ALL");
  const [branchFilter, setBranchFilter] = useState("ALL");
  const [genRange, setGenRange] = useState<"ALL" | "1-5" | "6-10" | "11-14">(
    "ALL"
  );
  const [rootPersonId, setRootPersonId] = useState<string | undefined>(
    undefined
  );
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const [highlightedId, setHighlightedId] = useState<string | undefined>(
    undefined
  );
  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null);
  const [exporting, setExporting] = useState(false);

  const flowWrapperRef = useRef<HTMLDivElement>(null);
  const [rfInstance, setRfInstance] =
    useState<ReactFlowInstance<Node<PersonNodeData>, Edge> | null>(null);

  const maxGen = useMemo(
    () => Math.max(14, people.reduce((m, p) => Math.max(m, p.generation), 1)),
    [people]
  );

  const [minGen, maxGenRange] = useMemo(() => {
    if (genRange === "1-5") return [1, 5];
    if (genRange === "6-10") return [6, 10];
    if (genRange === "11-14") return [11, maxGen];
    return [1, maxGen];
  }, [genRange, maxGen]);

  // Lắng nghe sự kiện thu gọn / mở rộng từ PersonNode
  useEffect(() => {
    const handler = (ev: Event) => {
      const custom = ev as CustomEvent<{ id: string }>;
      const id = custom.detail?.id;
      if (!id) return;
      setCollapsedIds((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    };
    window.addEventListener("giapha:toggle-collapse", handler);
    return () => window.removeEventListener("giapha:toggle-collapse", handler);
  }, []);

  const searchMatches = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return people
      .filter(
        (p) =>
          matchesSearch(p.fullName, searchQuery) ||
          matchesSearch(p.otherName, searchQuery) ||
          matchesSearch(p.roleTitle, searchQuery)
      )
      .slice(0, 8);
  }, [people, searchQuery]);

  const sectOptions = useMemo(
    () =>
      Array.from(
        new Set(people.map((p) => p.sect?.trim()).filter(Boolean) as string[])
      ),
    [people]
  );

  const branchOptions = useMemo(
    () =>
      Array.from(
        new Set(
          people
            .filter((p) => sectFilter === "ALL" || p.sect === sectFilter)
            .map((p) => p.branch?.trim())
            .filter(Boolean) as string[]
        )
      ),
    [people, sectFilter]
  );

  const graph = useMemo(() => {
    return buildFamilyTreeGraph(people, {
      minGen,
      maxGen: maxGenRange,
      sect: sectFilter,
      branch: branchFilter,
      rootPersonId,
      collapsedIds,
      highlightedId,
    });
  }, [
    people,
    minGen,
    maxGenRange,
    sectFilter,
    branchFilter,
    rootPersonId,
    collapsedIds,
    highlightedId,
  ]);

  const [nodes, setNodes, onNodesChange] = useNodesState(graph.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(graph.edges);

  const frameTopGenerations = useCallback(
    (inst: ReactFlowInstance<Node<PersonNodeData>, Edge>, targetNodes: Node<PersonNodeData>[]) => {
      if (targetNodes.length === 0) return;
      const minVisibleGen = targetNodes.reduce(
        (m, n) => Math.min(m, n.data.person.generation),
        Infinity
      );
      const focusNodes =
        targetNodes.length <= 6
          ? targetNodes
          : targetNodes.filter((n) => n.data.person.generation <= minVisibleGen + 2);

      requestAnimationFrame(() => {
        inst.fitView({
          nodes: focusNodes.length > 0 ? focusNodes : targetNodes,
          padding: 0.14,
          maxZoom: 0.85,
          duration: 300,
        });
      });
    },
    []
  );

  useEffect(() => {
    setNodes(graph.nodes);
    setEdges(graph.edges);
  }, [graph.nodes, graph.edges, setNodes, setEdges]);

  useEffect(() => {
    if (!rfInstance) return;
    frameTopGenerations(rfInstance, graph.nodes);
    // Re-frame when filters or focused root change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rfInstance, sectFilter, branchFilter, genRange, rootPersonId]);

  const outlinePeople = useMemo(() => {
    return people.filter((p) => {
      if (p.generation < minGen || p.generation > maxGenRange) return false;
      if (sectFilter !== "ALL" && p.generation > 2 && p.sect !== sectFilter)
        return false;
      if (branchFilter !== "ALL" && p.generation > 2 && p.branch !== branchFilter)
        return false;
      return true;
    });
  }, [people, minGen, maxGenRange, sectFilter, branchFilter]);

  const rootPerson = useMemo(
    () => people.find((p) => p.id === rootPersonId),
    [people, rootPersonId]
  );

  function jumpToPerson(person: Person) {
    setHighlightedId(person.id);
    setSearchQuery("");

    // Nếu node đang ẩn do lọc đời hoặc chi thì reset bộ lọc về ALL để nhìn thấy
    if (person.generation < minGen || person.generation > maxGenRange) {
      setGenRange("ALL");
    }
    if (sectFilter !== "ALL" && person.sect !== sectFilter) {
      setSectFilter("ALL");
    }
    if (branchFilter !== "ALL" && person.branch !== branchFilter) {
      setBranchFilter("ALL");
    }

    setTimeout(() => {
      if (rfInstance) {
        const targetNode = rfInstance
          .getNodes()
          .find(
            (n) =>
              n.id === person.id ||
              (n.data as PersonNodeData)?.spouse?.id === person.id
          );
        if (targetNode) {
          rfInstance.setCenter(
            targetNode.position.x + 124,
            targetNode.position.y + 60,
            { zoom: 1, duration: 600 }
          );
        }
      }
    }, 120);
  }

  async function handleExportPng() {
    if (!flowWrapperRef.current) return;
    setExporting(true);
    try {
      const dataUrl = await toPng(flowWrapperRef.current, {
        backgroundColor: "#faf6ee",
        pixelRatio: 2,
      });
      const link = document.createElement("a");
      link.download = "so-do-gia-pha.png";
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Export PNG error:", err);
      alert("Không thể xuất ảnh PNG trên trình duyệt này. Vui lòng thử In PDF.");
    } finally {
      setExporting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-[#6b5b4b]">
        Đang dựng sơ đồ cây gia phả...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Thanh công cụ & Bộ lọc */}
      <div className="no-print rounded-2xl border border-[#e2d5be] bg-[#fffdf8] p-4 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="font-serif-vn text-2xl font-bold text-[#8b1e1e]">
              Sơ Đồ Cây Gia Phả
            </h1>
            <p className="text-xs text-[#6b5b4b]">
              Bấm vào thẻ thành viên để xem tiểu sử, ngày giỗ &amp; con cháu.
              Kéo để di chuyển, lăn chuột để phóng to/thu nhỏ.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Chuyển chế độ xem */}
            <div className="inline-flex rounded-xl border border-[#d8c4a0] bg-[#faf6ee] p-1">
              <button
                onClick={() => setViewMode("graph")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === "graph"
                    ? "bg-[#8b1e1e] text-white"
                    : "text-[#6b5b4b] hover:text-[#2b2118]"
                }`}
              >
                <GitFork className="h-3.5 w-3.5" />
                <span>Sơ đồ Cây</span>
              </button>
              <button
                onClick={() => setViewMode("outline")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === "outline"
                    ? "bg-[#8b1e1e] text-white"
                    : "text-[#6b5b4b] hover:text-[#2b2118]"
                }`}
              >
                <ListTree className="h-3.5 w-3.5" />
                <span>Danh sách các đời</span>
              </button>
            </div>

            {viewMode === "graph" && (
              <button
                onClick={handleExportPng}
                disabled={exporting}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#d8c4a0] bg-white px-3 py-2 text-xs font-semibold text-[#2b2118] hover:bg-[#faf6ee] disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5 text-[#8b1e1e]" />
                <span>{exporting ? "Đang xuất..." : "Xuất ảnh PNG"}</span>
              </button>
            )}

            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#d8c4a0] bg-white px-3 py-2 text-xs font-semibold text-[#2b2118] hover:bg-[#faf6ee]"
            >
              <Printer className="h-3.5 w-3.5 text-[#8b1e1e]" />
              <span>In / PDF</span>
            </button>
          </div>
        </div>

        {/* Hàng tìm kiếm & lọc */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {/* Tìm kiếm không dấu */}
          <div className="relative">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-[#6b5b4b]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên (gõ không dấu cũng được)..."
              className="w-full rounded-xl border border-[#d8c4a0] bg-white py-2 pr-3 pl-9 text-xs text-[#2b2118] focus:border-[#8b1e1e] focus:outline-none"
            />
            {searchMatches.length > 0 && (
              <div className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-[#d4b87a] bg-white shadow-xl">
                {searchMatches.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => jumpToPerson(m)}
                    className="flex w-full items-center justify-between border-b border-[#f3ead8] px-3 py-2 text-left text-xs hover:bg-[#faf6ee]"
                  >
                    <span className="font-semibold text-[#2b2118]">
                      {m.fullName}
                    </span>
                    <span className="rounded bg-[#8b1e1e]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#8b1e1e]">
                      Đời {m.generation}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Lọc theo Phái */}
          <select
            value={sectFilter}
            onChange={(e) => {
              setSectFilter(e.target.value);
              setBranchFilter("ALL");
            }}
            className="rounded-xl border border-[#d8c4a0] bg-white px-3 py-2 text-xs text-[#2b2118] focus:border-[#8b1e1e] focus:outline-none"
          >
            <option value="ALL">Tất cả các Phái</option>
            {sectOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {/* Lọc theo Chi */}
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="rounded-xl border border-[#d8c4a0] bg-white px-3 py-2 text-xs text-[#2b2118] focus:border-[#8b1e1e] focus:outline-none"
          >
            <option value="ALL">Tất cả các Chi</option>
            {branchOptions.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          {/* Lọc khoảng Đời cho cây 14 đời */}
          <select
            value={genRange}
            onChange={(e) =>
              setGenRange(e.target.value as "ALL" | "1-5" | "6-10" | "11-14")
            }
            className="rounded-xl border border-[#d8c4a0] bg-white px-3 py-2 text-xs text-[#2b2118] focus:border-[#8b1e1e] focus:outline-none"
          >
            <option value="ALL">Toàn bộ các đời (Đời 1 – {maxGen})</option>
            <option value="1-5">Đời 1 – Đời 5 (Tổ tiên khai lập)</option>
            <option value="6-10">Đời 6 – Đời 10 (Trung đại)</option>
            <option value="11-14">Đời 11 – Đời {maxGen} (Hiện đại)</option>
          </select>

          {/* Reset bộ lọc */}
          <button
            onClick={() => {
              setSectFilter("ALL");
              setBranchFilter("ALL");
              setGenRange("ALL");
              setRootPersonId(undefined);
              setCollapsedIds(new Set());
              setHighlightedId(undefined);
              setSearchQuery("");
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d8c4a0] bg-[#faf6ee] px-3 py-2 text-xs font-semibold text-[#6b5b4b] hover:bg-[#f3ead8] hover:text-[#2b2118]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Hiển thị toàn cây</span>
          </button>
        </div>

        {/* Breadcrumb Focus Subtree */}
        {rootPerson && (
          <div className="mt-3 flex items-center justify-between rounded-xl border border-[#c59b27]/50 bg-amber-50 px-3.5 py-2 text-xs">
            <span>
              Đang xem riêng nhánh con cháu từ:{" "}
              <strong className="text-[#8b1e1e]">
                {rootPerson.fullName} (Đời {rootPerson.generation})
              </strong>
            </span>
            <button
              onClick={() => setRootPersonId(undefined)}
              className="font-semibold text-[#8b1e1e] underline"
            >
              Quay lại toàn bộ
            </button>
          </div>
        )}
      </div>

      {/* Vùng hiển thị chính */}
      {viewMode === "graph" ? (
        <div
          ref={flowWrapperRef}
          className="relative h-[82vh] min-h-[680px] w-full overflow-hidden rounded-2xl border-2 border-[#c59b27] bg-[#fef7c0] shadow-lg"
        >
          {/* Phông nền Cuốn Thư & Câu Đối truyền thống */}
          <img
            src="/images/tree-bg.jpg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-fill select-none"
          />

          {/* Tên dòng họ đặt chính giữa Cuốn Thư đỏ trên nền */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[10.5%] left-1/2 z-10 w-[24%] -translate-x-1/2 text-center select-none"
          >
            <div className="font-serif-vn text-[10px] font-bold tracking-wider text-[#ffe89e] uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] sm:text-xs md:text-sm lg:text-base">
              {config?.clanName || "Gia Phả Dòng Tộc"}
            </div>
          </div>

          {/* Khung sơ đồ cây nằm gọn trong lòng giấy trống, không đè cuốn thư hay câu đối */}
          <div className="absolute top-[25%] right-[10.5%] bottom-[6.5%] left-[10.5%] z-10 overflow-hidden rounded-lg">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              nodeTypes={nodeTypes}
              onInit={(inst) => {
                setRfInstance(inst);
                frameTopGenerations(inst, graph.nodes);
              }}
              onNodeClick={(_, node) => {
                const p = (node.data as PersonNodeData)?.person;
                if (p) setSelectedPerson(p);
              }}
              style={{ background: "transparent" }}
              minZoom={0.15}
              maxZoom={1.8}
            >
              <Controls className="!border-[#d8c4a0] !bg-[#fffdf8]/95" />
              <MiniMap
                nodeColor={(n) =>
                  (n.data as PersonNodeData)?.person?.isAlive
                    ? "#8b1e1e"
                    : "#6b5b4b"
                }
                maskColor="rgba(250, 246, 238, 0.7)"
                className="hidden !border-[#d8c4a0] !bg-[#fffdf8]/95 sm:block"
              />
            </ReactFlow>
          </div>
        </div>
      ) : (
        <OutlineTreeView
          people={outlinePeople}
          onSelectPerson={(p) => setSelectedPerson(p)}
          onFocusSubtree={(p) => {
            setRootPersonId(p.id);
            setViewMode("graph");
          }}
          highlightedId={highlightedId}
        />
      )}

      {/* Modal hồ sơ chi tiết */}
      <PersonModal
        person={selectedPerson}
        allPeople={people}
        onClose={() => setSelectedPerson(null)}
        onSelectPerson={(p) => setSelectedPerson(p)}
        onFocusSubtree={(p) => {
          setRootPersonId(p.id);
          setViewMode("graph");
        }}
      />
    </div>
  );
}
