// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Samuel Cegovia <samuel.cegovia@gmail.com> · https://github.com/samuelcegovia/
import { Folder, HardDrive, Monitor } from "lucide-react";
import type { Drive, Place } from "./api";
import { PLACE_ICON, formatSize } from "./helpers";

interface Props {
  places: Place[]; drives: Drive[]; current: string;
  onNavigate(path: string): void;
}

export default function Sidebar({ places, drives, current, onNavigate }: Props) {
  return (
    <aside className="sidebar">
      <div className="side-title">Favoritos</div>
      {places.map((p) => {
        const Icon = PLACE_ICON[p.kind] ?? Folder;
        return (
          <button key={p.path} className={`side-item${current === p.path ? " active" : ""}`}
            onClick={() => onNavigate(p.path)} title={p.path}>
            <Icon size={16} /><span>{p.name}</span>
          </button>
        );
      })}
      <div className="side-title">Dispositivos</div>
      <button className={`side-item${current === "@equipo" ? " active" : ""}`} onClick={() => onNavigate("@equipo")}>
        <Monitor size={16} /><span>Este equipo</span>
      </button>
      {drives.map((d) => {
        const pct = d.total > 0 ? Math.round(((d.total - d.available) / d.total) * 100) : 0;
        return (
          <button key={d.mount} className={`side-drive${current === d.mount ? " active" : ""}`}
            onClick={() => onNavigate(d.mount)} title={`${d.mount} · ${formatSize(d.available)} libres`}>
            <HardDrive size={15} />
            <span className="sd-body">
              <span className="sd-name">{d.name}</span>
              <span className="sd-bar"><i style={{ width: `${pct}%` }} className={pct > 90 ? "crit" : pct > 75 ? "warn" : ""} /></span>
            </span>
          </button>
        );
      })}
    </aside>
  );
}
