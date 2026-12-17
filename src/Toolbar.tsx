// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Samuel Cegovia <samuel.cegovia@gmail.com> · https://github.com/samuelcegovia/
import { useState } from "react";
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpDown, Check, ChevronRight,
  Eye, EyeOff, LayoutGrid, List, Palette, RotateCcw, RotateCw, Rows3, Search, Sparkles,
} from "lucide-react";
import type { RefObject } from "react";
import type { SortKey, ViewMode } from "./FileList";
import { ACCENT_HUES, DEFAULT_APPEARANCE } from "./helpers";
import type { Appearance } from "./helpers";

const SORT_LABEL: Record<SortKey, string> = {
  name: "Nombre", size: "Tamaño", modified: "Fecha", kind: "Tipo", ext: "Extensión",
};

interface Props {
  path: string; canBack: boolean; canForward: boolean; canUp: boolean;
  filter: string; showHidden: boolean; view: ViewMode;
  sortKey: SortKey; sortAsc: boolean; foldersFirst: boolean;
  appearance: Appearance; filterRef: RefObject<HTMLInputElement | null>;
  onBack(): void; onForward(): void; onUp(): void; onRefresh(): void;
  onNavigate(p: string): void; onFilter(v: string): void; onToggleHidden(): void;
  onView(v: ViewMode): void; onSortKey(k: SortKey): void;
  onToggleAsc(): void; onToggleFoldersFirst(): void;
  onAppearance(patch: Partial<Appearance>): void;
}

export default function Toolbar(p: Props) {
  const [sortOpen, setSortOpen] = useState(false);
  const [lookOpen, setLookOpen] = useState(false);
  const parts = p.path === "@equipo" ? [] : p.path.split("/").filter(Boolean);
  let acc = "";
  const crumbs = parts.map((label) => { acc += `/${label}`; return { label, path: acc }; });
  const a = p.appearance;

  return (
    <header className="toolbar">
      <button className="tb-btn" disabled={!p.canBack} onClick={p.onBack} title="Atrás (Alt+←)"><ArrowLeft size={16} /></button>
      <button className="tb-btn" disabled={!p.canForward} onClick={p.onForward} title="Adelante (Alt+→)"><ArrowRight size={16} /></button>
      <button className="tb-btn" disabled={!p.canUp} onClick={p.onUp} title="Subir (Retroceso)"><ArrowUp size={16} /></button>
      <button className="tb-btn" onClick={p.onRefresh} title="Actualizar (F5)"><RotateCw size={15} /></button>

      <nav className="crumbs">
        {p.path === "@equipo" ? (
          <span className="crumb current">Este equipo</span>
        ) : (
          <>
            <button className={`crumb${p.path === "/" ? " current" : ""}`} onClick={() => p.onNavigate("/")}>/</button>
            {crumbs.map((c, i) => (
              <span key={c.path} style={{ display: "contents" }}>
                <ChevronRight size={12} className="crumb-sep" />
                <button className={`crumb${i === crumbs.length - 1 ? " current" : ""}`} onClick={() => p.onNavigate(c.path)}>{c.label}</button>
              </span>
            ))}
          </>
        )}
      </nav>

      <label className="filter">
        <Search size={14} />
        <input ref={p.filterRef} value={p.filter} onChange={(e) => p.onFilter(e.target.value)} placeholder="Filtrar… (Ctrl+F)" />
      </label>

      <div className="seg">
        <button className={p.view === "details" ? "on" : ""} title="Detalles (Ctrl+1)" onClick={() => p.onView("details")}><List size={15} /></button>
        <button className={p.view === "grid" ? "on" : ""} title="Iconos (Ctrl+2)" onClick={() => p.onView("grid")}><LayoutGrid size={15} /></button>
        <button className={p.view === "compact" ? "on" : ""} title="Compacta (Ctrl+3)" onClick={() => p.onView("compact")}><Rows3 size={15} /></button>
      </div>

      <div className="pop-wrap">
        <button className={`tb-btn wide${sortOpen ? " on" : ""}`} title="Ordenar" onClick={() => { setSortOpen(!sortOpen); setLookOpen(false); }}>
          <ArrowUpDown size={14} /><span>{SORT_LABEL[p.sortKey]}</span>
        </button>
        {sortOpen && (
          <>
            <div className="click-catcher" onClick={() => setSortOpen(false)} />
            <div className="menu pop">
              {(Object.keys(SORT_LABEL) as SortKey[]).map((k) => (
                <button key={k} className="menu-item" onClick={() => { p.onSortKey(k); setSortOpen(false); }}>
                  <span className="mi-check">{p.sortKey === k && <Check size={14} />}</span>{SORT_LABEL[k]}
                </button>
              ))}
              <div className="menu-sep" />
              <button className="menu-item" onClick={p.onToggleAsc}>
                <span className="mi-check">{p.sortAsc ? <ArrowUp size={14} /> : <ArrowDown size={14} />}</span>
                {p.sortAsc ? "Ascendente" : "Descendente"}
              </button>
              <button className="menu-item" onClick={p.onToggleFoldersFirst}>
                <span className="mi-check">{p.foldersFirst && <Check size={14} />}</span>Carpetas primero
              </button>
            </div>
          </>
        )}
      </div>

      <div className="pop-wrap">
        <button className={`tb-btn${lookOpen ? " on" : ""}`} title="Apariencia" onClick={() => { setLookOpen(!lookOpen); setSortOpen(false); }}><Palette size={16} /></button>
        {lookOpen && (
          <>
            <div className="click-catcher" onClick={() => setLookOpen(false)} />
            <div className="menu pop look">
              <div className="look-title">Apariencia</div>
              <div className="look-row">
                <span>Color de acento</span>
                <div className="swatches">
                  {ACCENT_HUES.map((h) => (
                    <button key={h.h} title={h.name} className={`swatch${a.hue === h.h ? " on" : ""}`}
                      style={{ background: `hsl(${h.h} 90% 60%)` }} onClick={() => p.onAppearance({ hue: h.h })} />
                  ))}
                </div>
              </div>
              <div className="look-row">
                <span>Desenfoque del vidrio <b>{a.blur}px</b></span>
                <input type="range" min={0} max={40} value={a.blur} onChange={(e) => p.onAppearance({ blur: Number(e.target.value) })} />
              </div>
              <div className="look-row">
                <span>Opacidad del panel <b>{Math.round(a.alpha * 100)}%</b></span>
                <input type="range" min={40} max={95} value={Math.round(a.alpha * 100)} onChange={(e) => p.onAppearance({ alpha: Number(e.target.value) / 100 })} />
              </div>
              <div className="look-row">
                <span>Densidad</span>
                <div className="seg">
                  <button className={a.density === "cozy" ? "on" : ""} onClick={() => p.onAppearance({ density: "cozy" })}>Cómoda</button>
                  <button className={a.density === "compact" ? "on" : ""} onClick={() => p.onAppearance({ density: "compact" })}>Compacta</button>
                </div>
              </div>
              <div className="look-row">
                <span><Sparkles size={13} /> Aurora animada</span>
                <button className={`switch${a.aurora ? " on" : ""}`} onClick={() => p.onAppearance({ aurora: !a.aurora })}><i /></button>
              </div>
              <div className="menu-sep" />
              <button className="menu-item" onClick={() => p.onAppearance({ ...DEFAULT_APPEARANCE })}>
                <span className="mi-check"><RotateCcw size={14} /></span>Restablecer apariencia
              </button>
            </div>
          </>
        )}
      </div>

      <button className={`tb-btn${p.showHidden ? " on" : ""}`} onClick={p.onToggleHidden} title="Archivos ocultos (Ctrl+H)">
        {p.showHidden ? <Eye size={16} /> : <EyeOff size={16} />}
      </button>
    </header>
  );
}
