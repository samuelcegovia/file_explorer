// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Samuel Cegovia <samuel.cegovia@gmail.com> · https://github.com/samuelcegovia/
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent } from "react";
import {
  Archive, ClipboardPaste, Copy, FilePlus2, FolderInput, FolderOpen, FolderOutput,
  FolderPlus, Info, ListChecks, PackageOpen, Pencil, RotateCw, Scissors, Terminal, Trash, Trash2,
} from "lucide-react";
import Sidebar from "./Sidebar";
import Toolbar from "./Toolbar";
import Titlebar from "./Titlebar";
import FileList from "./FileList";
import type { SortKey, ViewMode } from "./FileList";
import StatusBar from "./StatusBar";
import DrivesView from "./DrivesView";
import ContextMenu from "./ContextMenu";
import type { MenuItem } from "./ContextMenu";
import { ConfirmModal, DestModal, PromptModal, PropsModal } from "./Modals";
import Toasts from "./Toasts";
import type { Toast } from "./Toasts";
import * as api from "./api";
import type { Drive, Entry, Place } from "./api";
import { DEFAULT_APPEARANCE, canExtract } from "./helpers";
import type { Appearance } from "./helpers";

const EQUIPO = "@equipo";

type Modal =
  | { type: "rename"; entry: Entry }
  | { type: "new"; kind: "folder" | "file" }
  | { type: "dest"; mode: "copy" | "move"; paths: string[] }
  | { type: "props"; path: string }
  | { type: "delete"; paths: string[] }
  | null;

function loadAppearance(): Appearance {
  try {
    const raw = localStorage.getItem("fe-appearance");
    if (raw) return { ...DEFAULT_APPEARANCE, ...JSON.parse(raw) };
  } catch { /* ignorar */ }
  return DEFAULT_APPEARANCE;
}

export default function App() {
  const [places, setPlaces] = useState<Place[]>([]);
  const [drives, setDrives] = useState<Drive[]>([]);
  const [drivesLoading, setDrivesLoading] = useState(false);
  const [nav, setNav] = useState<{ stack: string[]; index: number }>({ stack: [], index: -1 });
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [showHidden, setShowHidden] = useState(false);
  const [view, setView] = useState<ViewMode>("details");
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortAsc, setSortAsc] = useState(true);
  const [foldersFirst, setFoldersFirst] = useState(true);
  const [selection, setSelection] = useState<Set<string>>(new Set());
  const [anchor, setAnchor] = useState<number | null>(null);
  const [clipboard, setClipboard] = useState<{ paths: string[]; mode: "copy" | "cut" } | null>(null);
  const [ctx, setCtx] = useState<{ x: number; y: number; target: Entry | null } | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [busy, setBusy] = useState(0);
  const [reloadTick, setReloadTick] = useState(0);
  const [appearance, setAppearance] = useState<Appearance>(loadAppearance);
  const filterRef = useRef<HTMLInputElement>(null);
  const toastId = useRef(0);
  const marqueeBase = useRef<Set<string>>(new Set());

  const path = nav.index >= 0 ? nav.stack[nav.index] : "";
  const isEquipo = path === EQUIPO;

  const pushToast = useCallback((msg: string, kind: Toast["kind"] = "ok", undo?: string[]) => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, msg, kind, undo }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), undo ? 9000 : 5000);
  }, []);

  const runOp = useCallback(async (msg: string, fn: () => Promise<unknown>, undo?: string[]) => {
    setBusy((b) => b + 1);
    try {
      await fn();
      pushToast(msg, "ok", undo);
      setReloadTick((t) => t + 1);
    } catch (e) {
      pushToast(String(e), "err");
    } finally {
      setBusy((b) => b - 1);
    }
  }, [pushToast]);

  const navigate = useCallback((p: string) => {
    setNav((n) => {
      if (n.index >= 0 && n.stack[n.index] === p) return n;
      const stack = [...n.stack.slice(0, n.index + 1), p];
      return { stack, index: stack.length - 1 };
    });
  }, []);
  const back = useCallback(() => setNav((n) => ({ ...n, index: Math.max(0, n.index - 1) })), []);
  const forward = useCallback(() => setNav((n) => ({ ...n, index: Math.min(n.stack.length - 1, n.index + 1) })), []);
  const up = useCallback(() => {
    if (!path || path === "/" || isEquipo) return;
    navigate(path.replace(/\/[^/]+\/?$/, "") || "/");
  }, [path, navigate, isEquipo]);

  useEffect(() => {
    api.getPlaces().then((ps) => {
      setPlaces(ps);
      const home = ps.find((p) => p.kind === "home") ?? ps[0];
      if (home) navigate(home.path); else setLoading(false);
    }).catch((e) => { setError(String(e)); setLoading(false); });
    api.getDrives().then(setDrives).catch(() => {});
  }, [navigate]);

  useEffect(() => {
    if (!isEquipo) return;
    setDrivesLoading(true);
    api.getDrives().then(setDrives).catch((e) => pushToast(String(e), "err"))
      .finally(() => setDrivesLoading(false));
  }, [isEquipo, reloadTick, pushToast]);

  useEffect(() => {
    setSelection(new Set()); setAnchor(null); setFilter(""); setCtx(null);
  }, [path]);

  useEffect(() => {
    if (!path || isEquipo) return;
    let cancelled = false;
    setLoading(true); setError(null);
    api.readDir(path, showHidden)
      .then((es) => { if (!cancelled) { setEntries(es); setLoading(false); } })
      .catch((e) => { if (!cancelled) { setEntries([]); setError(String(e)); setLoading(false); } });
    return () => { cancelled = true; };
  }, [path, showHidden, reloadTick, isEquipo]);

  useEffect(() => {
    document.title = path ? `${isEquipo ? "Este equipo" : path} — File Explorer` : "File Explorer";
  }, [path, isEquipo]);

  useEffect(() => {
    const r = document.documentElement.style;
    r.setProperty("--accent-h", String(appearance.hue));
    r.setProperty("--glass-blur", `${appearance.blur}px`);
    r.setProperty("--frame-a", String(appearance.alpha));
    r.setProperty("--row-h", appearance.density === "cozy" ? "34px" : "26px");
    try { localStorage.setItem("fe-appearance", JSON.stringify(appearance)); } catch { /* ignorar */ }
  }, [appearance]);

  const patchAppearance = useCallback((patch: Partial<Appearance>) => {
    setAppearance((a) => ({ ...a, ...patch }));
  }, []);

  const visible = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const list = q ? entries.filter((e) => e.name.toLowerCase().includes(q)) : entries.slice();
    const dir = sortAsc ? 1 : -1;
    list.sort((a, b) => {
      if (foldersFirst && a.is_dir !== b.is_dir) return a.is_dir ? -1 : 1;
      let r = 0;
      switch (sortKey) {
        case "name": r = a.name.localeCompare(b.name, "es", { sensitivity: "base", numeric: true }); break;
        case "size": r = a.size - b.size; break;
        case "modified": r = (a.modified ?? 0) - (b.modified ?? 0); break;
        case "kind": r = a.kind.localeCompare(b.kind); break;
        case "ext": r = a.ext.localeCompare(b.ext); break;
      }
      if (r === 0) r = a.name.localeCompare(b.name, "es", { numeric: true });
      return r * dir;
    });
    return list;
  }, [entries, filter, sortKey, sortAsc, foldersFirst]);

  const selSize = useMemo(
    () => entries.reduce((acc, e) => (selection.has(e.path) && !e.is_dir ? acc + e.size : acc), 0),
    [entries, selection]
  );
  const cutPaths = useMemo(
    () => new Set(clipboard?.mode === "cut" ? clipboard.paths : []),
    [clipboard]
  );

  const onSort = (k: SortKey) => {
    if (k === sortKey) setSortAsc(!sortAsc);
    else { setSortKey(k); setSortAsc(true); }
  };

  const onSelect = useCallback((e: Entry, index: number, ev: MouseEvent<HTMLDivElement>) => {
    setSelection((prev) => {
      if (ev.shiftKey && anchor != null) {
        const [a, b] = anchor < index ? [anchor, index] : [index, anchor];
        const next = new Set(prev);
        for (let i = a; i <= b; i++) { const it = visible[i]; if (it) next.add(it.path); }
        return next;
      }
      if (ev.ctrlKey || ev.metaKey) {
        const next = new Set(prev);
        if (next.has(e.path)) next.delete(e.path); else next.add(e.path);
        return next;
      }
      return new Set([e.path]);
    });
    if (!ev.shiftKey) setAnchor(index);
  }, [anchor, visible]);

  const onMarqueeStart = useCallback((additive: boolean) => {
    marqueeBase.current = additive ? new Set(selection) : new Set();
    if (!additive) setSelection(new Set());
    setAnchor(null);
  }, [selection]);

  const onMarquee = useCallback((paths: string[]) => {
    const next = new Set(marqueeBase.current);
    for (const pa of paths) next.add(pa);
    setSelection(next);
  }, []);

  const onOpen = useCallback((e: Entry) => {
    if (e.is_dir) navigate(e.path);
    else api.openEntry(e.path).catch((err) => pushToast(String(err), "err"));
  }, [navigate, pushToast]);

  const handleContext = useCallback((target: Entry | null, x: number, y: number) => {
    if (target && !selection.has(target.path)) setSelection(new Set([target.path]));
    setCtx({ x, y, target });
  }, [selection]);

  const setClip = useCallback((paths: string[], mode: "copy" | "cut") => {
    setClipboard({ paths, mode });
    pushToast(`${paths.length} elemento(s) ${mode === "cut" ? "cortados" : "copiados"} al portapapeles`, "info");
  }, [pushToast]);

  const doPaste = useCallback(() => {
    if (!clipboard || !path || isEquipo) return;
    const { paths: src, mode } = clipboard;
    if (mode === "cut") {
      runOp(`${src.length} elemento(s) movidos`, async () => {
        await api.moveEntries(src, path);
        setClipboard(null);
      });
    } else {
      runOp(`${src.length} elemento(s) copiados`, () => api.copyEntries(src, path));
    }
  }, [clipboard, path, isEquipo, runOp]);

  const doTrash = useCallback((paths: string[]) => {
    setSelection(new Set());
    runOp(`${paths.length} elemento(s) enviados a la papelera`, () => api.trashEntries(paths), paths);
  }, [runOp]);

  const doCompress = useCallback((paths: string[]) => {
    setBusy((b) => b + 1);
    api.compressEntries(paths, path)
      .then((z) => { pushToast(`Creado «${z.split("/").pop()}»`); setReloadTick((t) => t + 1); })
      .catch((e) => pushToast(String(e), "err"))
      .finally(() => setBusy((b) => b - 1));
  }, [path, pushToast]);

  const doExtract = useCallback((archivePath: string) => {
    setBusy((b) => b + 1);
    api.extractArchive(archivePath, path)
      .then((out) => { pushToast(`Extraído en «${out.split("/").pop()}»`); setReloadTick((t) => t + 1); })
      .catch((e) => pushToast(String(e), "err"))
      .finally(() => setBusy((b) => b - 1));
  }, [path, pushToast]);

  const buildMenu = (target: Entry | null): MenuItem[] => {
    if (isEquipo) return [{ icon: RotateCw, label: "Actualizar", hint: "F5", onClick: () => setReloadTick((t) => t + 1) }];
    if (target) {
      const sel = selection.has(target.path) ? [...selection] : [target.path];
      const multi = sel.length > 1;
      const items: MenuItem[] = [
        { icon: FolderOpen, label: multi ? `Abrir (${sel.length})` : "Abrir", hint: "Enter", onClick: () => onOpen(target) },
      ];
      if (!multi && !target.is_dir && canExtract(target.ext)) {
        items.push({ icon: PackageOpen, label: "Extraer aquí", onClick: () => doExtract(target.path) });
      }
      items.push(
        { icon: Scissors, label: "Cortar", hint: "Ctrl+X", onClick: () => setClip(sel, "cut") },
        { icon: Copy, label: "Copiar", hint: "Ctrl+C", onClick: () => setClip(sel, "copy") },
        { icon: FolderOutput, label: "Copiar a…", onClick: () => setModal({ type: "dest", mode: "copy", paths: sel }) },
        { icon: FolderInput, label: "Mover a…", onClick: () => setModal({ type: "dest", mode: "move", paths: sel }) },
        { icon: Pencil, label: "Cambiar nombre", hint: "F2", disabled: multi, onClick: () => setModal({ type: "rename", entry: target }) },
        { icon: Archive, label: "Comprimir en ZIP", onClick: () => doCompress(sel) },
        "sep",
        { icon: Trash2, label: "Enviar a la papelera", hint: "Supr", onClick: () => doTrash(sel) },
        { icon: Trash, label: "Eliminar definitivamente", hint: "Shift+Supr", danger: true, onClick: () => setModal({ type: "delete", paths: sel }) },
        "sep",
        { icon: Info, label: "Propiedades", onClick: () => setModal({ type: "props", path: target.path }) },
      );
      return items;
    }
    return [
      { icon: FolderPlus, label: "Nueva carpeta", hint: "Ctrl+Shift+N", onClick: () => setModal({ type: "new", kind: "folder" }) },
      { icon: FilePlus2, label: "Nuevo archivo", onClick: () => setModal({ type: "new", kind: "file" }) },
      { icon: ClipboardPaste, label: "Pegar", hint: "Ctrl+V", disabled: !clipboard, onClick: doPaste },
      "sep",
      { icon: Terminal, label: "Abrir en terminal", onClick: () => api.openTerminal(path).catch((e) => pushToast(String(e), "err")) },
      { icon: ListChecks, label: "Seleccionar todo", hint: "Ctrl+A", onClick: () => setSelection(new Set(visible.map((e) => e.path))) },
      { icon: RotateCw, label: "Actualizar", hint: "F5", onClick: () => setReloadTick((t) => t + 1) },
      "sep",
      { icon: Info, label: "Propiedades de la carpeta", onClick: () => setModal({ type: "props", path }) },
    ];
  };

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const inInput = ev.target instanceof HTMLInputElement;
      if (ev.key === "Escape") {
        setCtx(null); setModal(null);
        if (inInput) { setFilter(""); ev.target.blur(); }
        else setSelection(new Set());
        return;
      }
      if (inInput || modal) return;
      const k = ev.key.toLowerCase();
      const sel = [...selection];
      if (ev.ctrlKey && ev.shiftKey && k === "n") { ev.preventDefault(); if (!isEquipo) setModal({ type: "new", kind: "folder" }); }
      else if (ev.ctrlKey && k === "h") { ev.preventDefault(); setShowHidden((v) => !v); }
      else if (ev.ctrlKey && k === "f") { ev.preventDefault(); filterRef.current?.focus(); }
      else if (ev.ctrlKey && k === "a") { ev.preventDefault(); setSelection(new Set(visible.map((e) => e.path))); }
      else if (ev.ctrlKey && k === "c") { if (sel.length) { ev.preventDefault(); setClip(sel, "copy"); } }
      else if (ev.ctrlKey && k === "x") { if (sel.length) { ev.preventDefault(); setClip(sel, "cut"); } }
      else if (ev.ctrlKey && k === "v") { ev.preventDefault(); doPaste(); }
      else if (ev.ctrlKey && k === "1") { ev.preventDefault(); setView("details"); }
      else if (ev.ctrlKey && k === "2") { ev.preventDefault(); setView("grid"); }
      else if (ev.ctrlKey && k === "3") { ev.preventDefault(); setView("compact"); }
      else if (ev.key === "F2" && sel.length === 1) {
        ev.preventDefault();
        const e = entries.find((x) => x.path === sel[0]);
        if (e) setModal({ type: "rename", entry: e });
      }
      else if (ev.key === "Backspace" || (ev.altKey && ev.key === "ArrowUp")) { ev.preventDefault(); up(); }
      else if (ev.altKey && ev.key === "ArrowLeft") { ev.preventDefault(); back(); }
      else if (ev.altKey && ev.key === "ArrowRight") { ev.preventDefault(); forward(); }
      else if (ev.key === "Delete" && sel.length) {
        ev.preventDefault();
        if (ev.shiftKey) setModal({ type: "delete", paths: sel });
        else doTrash(sel);
      }
      else if (ev.key === "F5") { ev.preventDefault(); setReloadTick((t) => t + 1); }
      else if (ev.key === "Enter" && sel.length) {
        const first = visible.find((e) => selection.has(e.path));
        if (first) onOpen(first);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, selection, entries, modal, isEquipo, up, back, forward, setClip, doPaste, doTrash, onOpen]);

  const rowH = view === "compact" ? 24 : appearance.density === "cozy" ? 34 : 26;

  return (
    <div className="app">
      <div className={`bg${appearance.aurora ? "" : " static"}`}>
        <i className="blob b1" /><i className="blob b2" /><i className="blob b3" />
      </div>
      <div className="frame">
        <Titlebar subtitle={isEquipo ? "Este equipo" : path} />
        <Toolbar
          path={path}
          canBack={nav.index > 0}
          canForward={nav.index < nav.stack.length - 1}
          canUp={path !== "" && path !== "/" && !isEquipo}
          filter={filter} showHidden={showHidden} view={view}
          sortKey={sortKey} sortAsc={sortAsc} foldersFirst={foldersFirst}
          appearance={appearance} filterRef={filterRef}
          onBack={back} onForward={forward} onUp={up}
          onRefresh={() => setReloadTick((t) => t + 1)}
          onNavigate={navigate} onFilter={setFilter}
          onToggleHidden={() => setShowHidden((v) => !v)}
          onView={setView}
          onSortKey={(k) => { setSortKey(k); }}
          onToggleAsc={() => setSortAsc((v) => !v)}
          onToggleFoldersFirst={() => setFoldersFirst((v) => !v)}
          onAppearance={patchAppearance}
        />
        <div className="body">
          <Sidebar places={places} drives={drives} current={path} onNavigate={navigate} />
          <main className="content">
            {isEquipo ? (
              <DrivesView drives={drives} loading={drivesLoading} onOpen={navigate} onRefresh={() => setReloadTick((t) => t + 1)} />
            ) : (
              <FileList
                path={path} entries={visible} loading={loading} error={error}
                selection={selection} cutPaths={cutPaths} view={view} rowH={rowH}
                sortKey={sortKey} sortAsc={sortAsc} onSort={onSort}
                onSelect={onSelect} onOpen={onOpen} onContext={handleContext}
                onNew={(kind) => setModal({ type: "new", kind })}
                onMarqueeStart={onMarqueeStart} onMarquee={onMarquee}
              />
            )}
            <StatusBar
              total={entries.length} shown={visible.length}
              selCount={selection.size} selSize={selSize} busy={busy}
              clipboard={clipboard ? { mode: clipboard.mode, count: clipboard.paths.length } : null}
            />
          </main>
        </div>
      </div>

      {ctx && <ContextMenu x={ctx.x} y={ctx.y} items={buildMenu(ctx.target)} onClose={() => setCtx(null)} />}

      {modal?.type === "rename" && (
        <PromptModal title="Cambiar nombre" label="Nuevo nombre" initial={modal.entry.name} confirm="Renombrar"
          onClose={() => setModal(null)}
          onSubmit={(name) => {
            const old = modal.entry.path;
            setModal(null);
            runOp("Nombre cambiado", async () => {
              const np = await api.renameEntry(old, name);
              setSelection(new Set([np]));
            });
          }} />
      )}
      {modal?.type === "new" && (
        <PromptModal
          title={modal.kind === "folder" ? "Nueva carpeta" : "Nuevo archivo"}
          label="Nombre" initial={modal.kind === "folder" ? "Nueva carpeta" : "nuevo.txt"}
          confirm="Crear" onClose={() => setModal(null)}
          onSubmit={(name) => {
            const kind = modal.kind;
            setModal(null);
            runOp(`«${name}» creado`, async () => {
              const np = await api.createEntry(path, name, kind === "folder");
              setSelection(new Set([np]));
            });
          }} />
      )}
      {modal?.type === "dest" && (
        <DestModal mode={modal.mode} count={modal.paths.length} start={path}
          onClose={() => setModal(null)}
          onPick={(dest) => {
            const { mode, paths: src } = modal;
            setModal(null);
            runOp(`${src.length} elemento(s) ${mode === "copy" ? "copiados" : "movidos"}`,
              () => mode === "copy" ? api.copyEntries(src, dest) : api.moveEntries(src, dest));
          }} />
      )}
      {modal?.type === "delete" && (
        <ConfirmModal title="Eliminar definitivamente"
          message={`Se eliminarán ${modal.paths.length} elemento(s) de forma permanente. Esta acción no se puede deshacer.`}
          confirm="Eliminar" onClose={() => setModal(null)}
          onConfirm={() => {
            const paths = modal.paths;
            setModal(null);
            setSelection(new Set());
            runOp(`${paths.length} elemento(s) eliminados`, () => api.deleteEntries(paths));
          }} />
      )}
      {modal?.type === "props" && <PropsModal path={modal.path} onClose={() => setModal(null)} />}

      <Toasts toasts={toasts}
        onDismiss={(id) => setToasts((t) => t.filter((x) => x.id !== id))}
        onUndo={(t) => {
          setToasts((x) => x.filter((y) => y.id !== t.id));
          if (t.undo) runOp("Restaurado desde la papelera", () => api.restoreTrashed(t.undo!));
        }} />
    </div>
  );
}
