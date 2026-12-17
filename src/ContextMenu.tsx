// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Samuel Cegovia <samuel.cegovia@gmail.com> · https://github.com/samuelcegovia/
import { useLayoutEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";

export type MenuItem =
  | "sep"
  | { icon: LucideIcon; label: string; hint?: string; danger?: boolean; disabled?: boolean; onClick(): void };

interface Props { x: number; y: number; items: MenuItem[]; onClose(): void }

export default function ContextMenu({ x, y, items, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x, y });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setPos({
      x: Math.min(x, window.innerWidth - r.width - 10),
      y: Math.min(y, window.innerHeight - r.height - 10),
    });
  }, [x, y, items]);

  return (
    <>
      <div className="ctx-catcher" onMouseDown={onClose} onContextMenu={(e) => { e.preventDefault(); onClose(); }} />
      <div ref={ref} className="menu ctx" style={{ left: pos.x, top: pos.y }}>
        {items.map((it, i) =>
          it === "sep" ? (
            <div key={i} className="menu-sep" />
          ) : (
            <button key={i} className={`menu-item${it.danger ? " danger" : ""}`} disabled={it.disabled}
              onClick={() => { it.onClick(); onClose(); }}>
              <span className="mi-check"><it.icon size={15} /></span>
              <span className="mi-label">{it.label}</span>
              {it.hint && <kbd>{it.hint}</kbd>}
            </button>
          )
        )}
      </div>
    </>
  );
}
