// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Samuel Cegovia <samuel.cegovia@gmail.com> · https://github.com/samuelcegovia/
import { useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { FolderTree, Info, Minus, Square, X } from "lucide-react";
import { openEntry } from "./api";
import { AboutModal } from "./Modals";
export default function Titlebar({ subtitle }: { subtitle: string }) {
const [max, setMax] = useState(false);
const [about, setAbout] = useState(false);
useEffect(() => {
const w = getCurrentWindow();
let un: (() => void) | undefined;
w.isMaximized().then(setMax).catch(() => {});
w.onResized(() => { w.isMaximized().then(setMax).catch(() => {}); })
.then((f) => { un = f; });
return () => { if (un) un(); };
}, []);
const w = getCurrentWindow();
return (
<div className="titlebar">
<span className="tb-logo"><FolderTree size={15} /></span>
<div className="tb-drag" data-tauri-drag-region>
<span className="tb-app">File Explorer</span>
<span className="tb-sub">{subtitle}</span>
</div>
<button className="win-btn" title="Acerca de / Créditos" onClick={() => setAbout(true)}><Info size={14} /></button>
<button className="win-btn" title="Minimizar" onClick={() => w.minimize()}><Minus size={14} /></button>
<button className="win-btn" title={max ? "Restaurar" : "Maximizar"} onClick={() => w.toggleMaximize()}><Square size={11} /></button>
<button className="win-btn close" title="Cerrar" onClick={() => w.close()}><X size={14} /></button>
{about && <AboutModal onClose={() => setAbout(false)} onLink={(u) => openEntry(u).catch(() => {})} />}
</div>
);
}
