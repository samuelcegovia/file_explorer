// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Samuel Cegovia <samuel.cegovia@gmail.com> · https://github.com/samuelcegovia/
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { ArrowUp, ChevronRight, File, Folder, HardDrive, Loader2 } from "lucide-react";
import { getProperties, readDir } from "./api";
import type { Entry, Props } from "./api";
import { KIND_COLOR, KIND_ICON, KIND_LABEL, formatDate, formatSize } from "./helpers";

function Modal({ title, children, onClose, wide }: { title: string; children: ReactNode; onClose(): void; wide?: boolean }) {
  return (
    <div className="scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`modal${wide ? " wide" : ""}`}>
        <div className="modal-title">{title}</div>
        {children}
      </div>
    </div>
  );
}

export function PromptModal({ title, label, initial, confirm, onSubmit, onClose }: {
  title: string; label: string; initial: string; confirm: string;
  onSubmit(v: string): void; onClose(): void;
}) {
  const [value, setValue] = useState(initial);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.focus(); ref.current?.select(); }, []);
  const ok = value.trim().length > 0 && !value.includes("/");
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (ok) onSubmit(value.trim()); }}>
        <label className="field-label">{label}</label>
        <input ref={ref} className="field" value={value} onChange={(e) => setValue(e.target.value)} />
        <div className="modal-foot">
          <button type="button" className="btn ghost" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn primary" disabled={!ok}>{confirm}</button>
        </div>
      </form>
    </Modal>
  );
}

export function ConfirmModal({ title, message, confirm, onConfirm, onClose }: {
  title: string; message: string; confirm: string; onConfirm(): void; onClose(): void;
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <p className="modal-msg">{message}</p>
      <div className="modal-foot">
        <button className="btn ghost" onClick={onClose}>Cancelar</button>
        <button className="btn danger" onClick={onConfirm}>{confirm}</button>
      </div>
    </Modal>
  );
}

export function DestModal({ mode, count, start, onPick, onClose }: {
  mode: "copy" | "move"; count: number; start: string;
  onPick(dest: string): void; onClose(): void;
}) {
  const [dir, setDir] = useState(start);
  const [dirs, setDirs] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let cancel = false;
    setLoading(true);
    readDir(dir, false)
      .then((es) => { if (!cancel) { setDirs(es.filter((e) => e.is_dir)); setLoading(false); } })
      .catch(() => { if (!cancel) { setDirs([]); setLoading(false); } });
    return () => { cancel = true; };
  }, [dir]);
  const up = () => setDir(dir.replace(/\/[^/]+\/?$/, "") || "/");
  return (
    <Modal title={mode === "copy" ? "Copiar a…" : "Mover a…"} onClose={onClose} wide>
      <div className="dest-bar">
        <button className="tb-btn" onClick={up} disabled={dir === "/"} title="Subir"><ArrowUp size={15} /></button>
        <HardDrive size={14} />
        <span className="dest-path">{dir}</span>
      </div>
      <div className="dest-list">
        {loading ? (
          <div className="state"><Loader2 size={20} className="spin" /></div>
        ) : dirs.length === 0 ? (
          <div className="state">Sin subcarpetas</div>
        ) : (
          dirs.map((d) => (
            <button key={d.path} className="dest-item" onClick={() => setDir(d.path)}>
              <Folder size={16} color="#5b9dff" /><span className="truncate">{d.name}</span><ChevronRight size={14} />
            </button>
          ))
        )}
      </div>
      <div className="modal-foot">
        <button className="btn ghost" onClick={onClose}>Cancelar</button>
        <button className="btn primary" onClick={() => onPick(dir)}>
          {mode === "copy" ? "Copiar" : "Mover"} aquí ({count})
        </button>
      </div>
    </Modal>
  );
}

export function PropsModal({ path, onClose }: { path: string; onClose(): void }) {
  const [props, setProps] = useState<Props | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let cancel = false;
    getProperties(path)
      .then((r) => { if (!cancel) setProps(r); })
      .catch((e) => { if (!cancel) setError(String(e)); });
    return () => { cancel = true; };
  }, [path]);
  const Icon = props ? KIND_ICON[props.kind] ?? File : File;
  return (
    <Modal title="Propiedades" onClose={onClose}>
      {error ? (
        <p className="modal-msg error">{error}</p>
      ) : !props ? (
        <div className="state"><Loader2 size={22} className="spin" />Calculando…</div>
      ) : (
        <>
          <div className="props-head">
            <Icon size={40} color={KIND_COLOR[props.kind] ?? "#8a93a6"} strokeWidth={1.3} />
            <div>
              <div className="props-name">{props.name}</div>
              <div className="muted">{KIND_LABEL[props.kind] ?? "Archivo"}</div>
            </div>
          </div>
          <div className="props-grid">
            <span>Ruta</span><span className="mono wrap">{props.path}</span>
            <span>Tamaño</span><span>{formatSize(props.size)} <i className="muted">({props.size.toLocaleString("es")} bytes)</i></span>
            {props.is_dir && (<><span>Contenido</span><span>{props.files.toLocaleString("es")} archivos · {props.dirs.toLocaleString("es")} carpetas</span></>)}
            <span>Modificado</span><span>{formatDate(props.modified)}</span>
            <span>Permisos</span><span className="mono">{props.permissions}</span>
          </div>
        </>
      )}
      <div className="modal-foot">
        <button className="btn ghost" onClick={onClose}>Cerrar</button>
      </div>
    </Modal>
  );
}
export function AboutModal({ onClose, onLink }: { onClose(): void; onLink(url: string): void }) {
const link = (url: string, text: string) => (
<a href={url} onClick={(e) => { e.preventDefault(); onLink(url); }}>{text}</a>
);
return (
<Modal title="Acerca de File Explorer" onClose={onClose}>
<div className="about">
<p className="about-name">File Explorer <span className="muted">v0.2.0</span></p>
<p className="modal-msg">Explorador de archivos estilo Arke para Linux, con interfaz glassmórfica. Hecho con Tauri v2, React + TypeScript y Rust.</p>
<div className="about-credit">
<strong>Desarrollo principal y original:</strong>

Samuel Cegovia · {link("mailto:samuel.cegovia@gmail.com", "samuel.cegovia@gmail.com")}

{link("https://github.com/samuelcegovia/", "https://github.com/samuelcegovia/")}
</div>
<p className="modal-msg">Licencia <strong>GPL-3.0-or-later</strong>: uso libre, incluso comercial. Si modificas o mejoras este programa y lo distribuyes, debes publicar tu código bajo la misma licencia y <strong>conservar este crédito de autoría original</strong>. Se pide enviar las mejoras al autor (pull request o correo).</p>
<p className="modal-msg muted">Desarrollado y probado en Ubuntu 24.04. Sin telemetría.</p>
</div>
<div className="modal-foot">
<button className="btn ghost" onClick={onClose}>Cerrar</button>
<button className="btn primary" onClick={() => onLink("https://github.com/samuelcegovia/file_explorer")}>Ver en GitHub</button>
</div>
</Modal>
);
}
