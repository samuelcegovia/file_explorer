// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Samuel Cegovia <samuel.cegovia@gmail.com> · https://github.com/samuelcegovia/
import { useEffect, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { ChevronDown, ChevronUp, File, FilePlus2, FolderOpen, FolderPlus } from "lucide-react";
import type { Entry } from "./api";
import { KIND_COLOR, KIND_ICON, KIND_LABEL, formatDate, formatSize } from "./helpers";

export type SortKey = "name" | "size" | "modified" | "kind" | "ext";
export type ViewMode = "details" | "grid" | "compact";

interface Props {
  path: string; entries: Entry[]; loading: boolean; error: string | null;
  selection: Set<string>; cutPaths: Set<string>; view: ViewMode; rowH: number;
  sortKey: SortKey; sortAsc: boolean;
  onSort(k: SortKey): void;
  onSelect(e: Entry, i: number, ev: ReactMouseEvent<HTMLDivElement>): void;
  onOpen(e: Entry): void;
  onContext(e: Entry | null, x: number, y: number): void;
  onNew(kind: "folder" | "file"): void;
  onMarqueeStart(additive: boolean): void;
  onMarquee(paths: string[]): void;
}

const TILE_W = 132, TILE_GAP = 10, GRID_RH = 128, TILE_H = 118;

export default function FileList(p: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(900);
  const [marquee, setMarquee] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);

  const cols = p.view === "grid" ? Math.max(1, Math.floor((width - 24 + TILE_GAP) / (TILE_W + TILE_GAP))) : 1;
  const rowH = p.view === "grid" ? GRID_RH : p.rowH;
  const count = p.view === "grid" ? Math.ceil(p.entries.length / cols) : p.entries.length;

  const live = useRef({ entries: p.entries, cols, rowH, view: p.view, onMarquee: p.onMarquee });
  live.current = { entries: p.entries, cols, rowH, view: p.view, onMarquee: p.onMarquee };

  const virtualizer = useVirtualizer({
    count, getScrollElement: () => scrollRef.current,
    estimateSize: () => rowH, overscan: 12,
  });

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver((es) => { for (const en of es) setWidth(en.contentRect.width); });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => { virtualizer.measure(); }, [p.view, rowH, cols]);
  useEffect(() => {
    virtualizer.scrollToOffset(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.path, p.view]);

  const killNativeSelect = (ev: ReactMouseEvent) => {
    ev.preventDefault();
    const ae = document.activeElement;
    if (ae instanceof HTMLInputElement) ae.blur();
  };

  const startMarquee = (ev: ReactMouseEvent<HTMLDivElement>) => {
    if (ev.button !== 0) return;
    const t = ev.target as HTMLElement;
    if (t.closest(".row") || t.closest(".tile")) return;
    const content = contentRef.current;
    const sc = scrollRef.current;
    if (!content || !sc) return;
    killNativeSelect(ev);
    const r = content.getBoundingClientRect();
    const sx = ev.clientX - r.left, sy = ev.clientY - r.top;
    const additive = ev.ctrlKey || ev.metaKey || ev.shiftKey;
    p.onMarqueeStart(additive);
    setMarquee({ x1: sx, y1: sy, x2: sx, y2: sy });

    const compute = (rect: { l: number; t: number; r: number; b: number }) => {
      const s = live.current;
      const out: string[] = [];
      if (s.view === "grid") {
        const r0 = Math.max(0, Math.floor(rect.t / GRID_RH));
        const r1 = Math.floor(rect.b / GRID_RH);
        for (let rr = r0; rr <= r1; rr++) {
          const top = rr * GRID_RH;
          if (top + TILE_H < rect.t || top > rect.b) continue;
          const c0 = Math.max(0, Math.floor(rect.l / (TILE_W + TILE_GAP)));
          const c1 = Math.min(s.cols - 1, Math.floor(rect.r / (TILE_W + TILE_GAP)));
          for (let cc = c0; cc <= c1; cc++) {
            const left = cc * (TILE_W + TILE_GAP);
            if (left + TILE_W < rect.l || left > rect.r) continue;
            const i = rr * s.cols + cc;
            const e = s.entries[i];
            if (e) out.push(e.path);
          }
        }
      } else {
        const i0 = Math.max(0, Math.floor(rect.t / s.rowH));
        const i1 = Math.min(s.entries.length - 1, Math.floor(rect.b / s.rowH));
        for (let i = i0; i <= i1; i++) { const e = s.entries[i]; if (e) out.push(e.path); }
      }
      return out;
    };

    const move = (e: MouseEvent) => {
      const sr = sc.getBoundingClientRect();
      if (e.clientY < sr.top + 26) sc.scrollTop -= 14;
      else if (e.clientY > sr.bottom - 26) sc.scrollTop += 14;
      const cr = content.getBoundingClientRect();
      const x = e.clientX - cr.left, y = e.clientY - cr.top;
      setMarquee({ x1: sx, y1: sy, x2: x, y2: y });
      live.current.onMarquee(compute({
        l: Math.min(sx, x), t: Math.min(sy, y), r: Math.max(sx, x), b: Math.max(sy, y),
      }));
    };
    const up = () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      setMarquee(null);
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
  };

  const sortIcon = (k: SortKey) =>
    p.sortKey === k ? (p.sortAsc ? <ChevronUp size={12} /> : <ChevronDown size={12} />) : null;

  const tile = (e: Entry, i: number) => {
    const Icon = KIND_ICON[e.kind] ?? File;
    return (
      <div key={e.path}
        className={`tile${p.selection.has(e.path) ? " selected" : ""}${p.cutPaths.has(e.path) ? " cut" : ""}${e.hidden ? " dim" : ""}`}
        onMouseDown={killNativeSelect}
        onClick={(ev) => p.onSelect(e, i, ev)}
        onDoubleClick={() => p.onOpen(e)}
        onContextMenu={(ev) => { ev.preventDefault(); ev.stopPropagation(); p.onContext(e, ev.clientX, ev.clientY); }}>
        <Icon size={42} color={KIND_COLOR[e.kind] ?? "#8a93a6"} strokeWidth={1.4} />
        <span className="tile-name">{e.name}</span>
        <span className="tile-meta">{e.is_dir ? "Carpeta" : formatSize(e.size)}</span>
      </div>
    );
  };

  const row = (e: Entry, i: number, top: number, h: number) => {
    const Icon = KIND_ICON[e.kind] ?? File;
    return (
      <div key={e.path}
        className={`row row-grid${p.view === "compact" ? " compact" : ""}${p.selection.has(e.path) ? " selected" : ""}${p.cutPaths.has(e.path) ? " cut" : ""}${e.hidden ? " dim" : ""}`}
        style={{ position: "absolute", top: 0, left: 0, width: "100%", height: h, transform: `translateY(${top}px)` }}
        onMouseDown={killNativeSelect}
        onClick={(ev) => p.onSelect(e, i, ev)}
        onDoubleClick={() => p.onOpen(e)}
        onContextMenu={(ev) => { ev.preventDefault(); ev.stopPropagation(); p.onContext(e, ev.clientX, ev.clientY); }}>
        <span className="cell name"><Icon size={16} color={KIND_COLOR[e.kind] ?? "#8a93a6"} /><span className="truncate">{e.name}</span></span>
        <span className="cell muted c-mod">{formatDate(e.modified)}</span>
        <span className="cell muted c-kind">{KIND_LABEL[e.kind] ?? "Archivo"}</span>
        <span className="cell muted right">{e.is_dir ? "—" : formatSize(e.size)}</span>
      </div>
    );
  };

  return (
    <>
      {p.view !== "grid" && (
        <div className={`row-grid list-head${p.view === "compact" ? " compact" : ""}`}>
          <button className="col" onClick={() => p.onSort("name")}>Nombre {sortIcon("name")}</button>
          <button className="col c-mod" onClick={() => p.onSort("modified")}>Modificado {sortIcon("modified")}</button>
          <button className="col c-kind" onClick={() => p.onSort("kind")}>Tipo {sortIcon("kind")}</button>
          <button className="col right" onClick={() => p.onSort("size")}>Tamaño {sortIcon("size")}</button>
        </div>
      )}
      <div ref={scrollRef} className={`list-scroll${p.view === "grid" ? " grid-pad" : ""}`}
        onMouseDown={startMarquee}
        onContextMenu={(ev) => { ev.preventDefault(); p.onContext(null, ev.clientX, ev.clientY); }}>
        {p.loading ? (
          <div className="skel-wrap">{Array.from({ length: 12 }, (_, i) => <div key={i} className="skel" />)}</div>
        ) : p.error ? (
          <div className="state error">{p.error}</div>
        ) : p.entries.length === 0 ? (
          <div className="state">
            <FolderOpen size={42} strokeWidth={1.2} />
            <span>Carpeta vacía</span>
            <div className="state-actions">
              <button className="btn ghost" onClick={() => p.onNew("folder")}><FolderPlus size={15} />Nueva carpeta</button>
              <button className="btn ghost" onClick={() => p.onNew("file")}><FilePlus2 size={15} />Nuevo archivo</button>
            </div>
          </div>
        ) : (
          <div ref={contentRef} style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
            {virtualizer.getVirtualItems().map((v) => {
              if (p.view === "grid") {
                const start = v.index * cols;
                const slice = p.entries.slice(start, start + cols);
                return (
                  <div key={v.index} className="grid-row"
                    style={{ position: "absolute", top: 0, left: 0, width: "100%", height: v.size, transform: `translateY(${v.start}px)` }}>
                    {slice.map((e, j) => tile(e, start + j))}
                  </div>
                );
              }
              const e = p.entries[v.index];
              return row(e, v.index, v.start, v.size);
            })}
            {marquee && (
              <div className="marquee" style={{
                left: Math.min(marquee.x1, marquee.x2),
                top: Math.min(marquee.y1, marquee.y2),
                width: Math.abs(marquee.x2 - marquee.x1),
                height: Math.abs(marquee.y2 - marquee.y1),
              }} />
            )}
          </div>
        )}
      </div>
    </>
  );
}
