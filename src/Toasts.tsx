// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Samuel Cegovia <samuel.cegovia@gmail.com> · https://github.com/samuelcegovia/
import { AlertTriangle, CheckCircle2, Info, Undo2 } from "lucide-react";

export interface Toast { id: number; msg: string; kind: "ok" | "err" | "info"; undo?: string[] }

interface Props {
  toasts: Toast[];
  onDismiss(id: number): void;
  onUndo(t: Toast): void;
}

export default function Toasts({ toasts, onDismiss, onUndo }: Props) {
  return (
    <div className="toasts">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.kind}`}>
          {t.kind === "ok" ? <CheckCircle2 size={16} /> : t.kind === "err" ? <AlertTriangle size={16} /> : <Info size={16} />}
          <span className="toast-msg">{t.msg}</span>
          {t.undo && <button className="toast-undo" onClick={() => onUndo(t)}><Undo2 size={13} />Deshacer</button>}
          <button className="toast-x" onClick={() => onDismiss(t.id)}>×</button>
        </div>
      ))}
    </div>
  );
}
