// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Samuel Cegovia <samuel.cegovia@gmail.com> · https://github.com/samuelcegovia/
import { useEffect, useState } from "react";
import { HardDrive, Monitor, RotateCw, Usb } from "lucide-react";
import type { Drive } from "./api";
import { formatSize } from "./helpers";

interface Props { drives: Drive[]; loading: boolean; onOpen(mount: string): void; onRefresh(): void }

export default function DrivesView({ drives, loading, onOpen, onRefresh }: Props) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const r = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(r);
  }, []);
  const totalCap = drives.reduce((a, d) => a + d.total, 0);
  const totalFree = drives.reduce((a, d) => a + d.available, 0);
  return (
    <div className="drives">
      <div className="drives-head">
        <span className="drives-ico"><Monitor size={20} /></span>
        <div>
          <div className="drives-title">Este equipo</div>
          <div className="muted">{drives.length} unidad(es) · {formatSize(totalFree)} libres de {formatSize(totalCap)}</div>
        </div>
        <button className="tb-btn" onClick={onRefresh} title="Actualizar"><RotateCw size={15} /></button>
      </div>
      {loading && drives.length === 0 ? (
        <div className="state">Detectando unidades…</div>
      ) : (
        <div className="drive-grid">
          {drives.map((d) => {
            const used = d.total - d.available;
            const pct = d.total > 0 ? (used / d.total) * 100 : 0;
            const cls = pct > 90 ? "crit" : pct > 75 ? "warn" : "";
            return (
              <button key={d.mount} className="drive-card" onClick={() => onOpen(d.mount)} title={`Abrir ${d.mount}`}>
                <div className="dc-top">
                  <span className="dc-ico"><HardDrive size={22} /></span>
                  <div className="dc-names">
                    <span className="dc-name">{d.name}</span>
                    <span className="dc-mount mono">{d.mount}</span>
                  </div>
                  <span className="dc-pct">{Math.round(pct)}%</span>
                </div>
                <div className="dc-bar"><i className={cls} style={{ width: ready ? `${pct}%` : "0%" }} /></div>
                <div className="dc-foot">
                  <span>{formatSize(d.available)} libres de {formatSize(d.total)}</span>
                  <span className="dc-chips">
                    {d.removable && <span className="chip usb"><Usb size={11} />Extraíble</span>}
                    <span className="chip">{d.fs}</span>
                    <span className="chip">{d.device}</span>
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
