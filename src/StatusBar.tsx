// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Samuel Cegovia <samuel.cegovia@gmail.com> · https://github.com/samuelcegovia/
import { Copy, Loader2, Scissors } from "lucide-react";
import { formatSize } from "./helpers";

interface Props {
  total: number; shown: number; selCount: number; selSize: number;
  busy: number; clipboard: { mode: "copy" | "cut"; count: number } | null;
}

export default function StatusBar(p: Props) {
  return (
    <footer className="statusbar">
      <span>
        {p.shown === p.total ? `${p.total} elementos` : `${p.shown} de ${p.total} elementos`}
        {p.selCount > 0 && ` · ${p.selCount} seleccionados`}
        {p.selSize > 0 && ` (${formatSize(p.selSize)})`}
      </span>
      {p.clipboard && (
        <span className="clip-chip">
          {p.clipboard.mode === "cut" ? <Scissors size={12} /> : <Copy size={12} />}
          {p.clipboard.count} listo(s) para pegar
        </span>
      )}
      {p.busy > 0 ? (
        <span className="busy"><Loader2 size={13} className="spin" />Trabajando…</span>
      ) : (
        <span className="hints">Arrastra un recuadro para seleccionar · Ctrl+clic suma · F2 renombrar · Supr papelera</span>
      )}
    </footer>
  );
}
