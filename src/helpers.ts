// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Samuel Cegovia <samuel.cegovia@gmail.com> · https://github.com/samuelcegovia/
import {
  Download, File, FileArchive, FileCode, FileText, Film, Folder,
  Home, Image, Monitor, Music, Terminal, Video,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export const KIND_ICON: Record<string, LucideIcon> = {
  folder: Folder, image: Image, video: Film, audio: Music, document: FileText,
  code: FileCode, archive: FileArchive, executable: Terminal, other: File,
};
export const KIND_COLOR: Record<string, string> = {
  folder: "#5b9dff", image: "#c792ea", video: "#ff7eb6", audio: "#ffb86c",
  document: "#7fdbca", code: "#a6e22e", archive: "#ffd866", executable: "#8be9fd",
  other: "#8a93a6",
};
export const KIND_LABEL: Record<string, string> = {
  folder: "Carpeta", image: "Imagen", video: "Vídeo", audio: "Audio",
  document: "Documento", code: "Código", archive: "Comprimido",
  executable: "Ejecutable", other: "Archivo",
};
export const PLACE_ICON: Record<string, LucideIcon> = {
  home: Home, desktop: Monitor, documents: FileText, downloads: Download,
  pictures: Image, music: Music, videos: Video,
};

export const canExtract = (ext: string) => ["zip", "tar", "gz", "tgz"].includes(ext);

export function formatSize(bytes: number): string {
  if (bytes <= 0) return "—";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let n = bytes; let i = 0;
  while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
  return `${n >= 100 || i === 0 ? Math.round(n) : n.toFixed(1)} ${units[i]}`;
}

const dateFmt = new Intl.DateTimeFormat("es", {
  day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
});
export function formatDate(secs: number | null): string {
  return secs == null ? "—" : dateFmt.format(new Date(secs * 1000));
}

export interface Appearance {
  hue: number; blur: number; alpha: number;
  density: "cozy" | "compact"; aurora: boolean;
}
export const DEFAULT_APPEARANCE: Appearance = {
  hue: 217, blur: 22, alpha: 0.78, density: "cozy", aurora: true,
};
export const ACCENT_HUES = [
  { h: 217, name: "Azul" }, { h: 265, name: "Violeta" }, { h: 152, name: "Esmeralda" },
  { h: 38, name: "Ámbar" }, { h: 330, name: "Rosa" }, { h: 190, name: "Cian" },
];
