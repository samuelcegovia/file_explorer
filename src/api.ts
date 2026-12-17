// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Samuel Cegovia <samuel.cegovia@gmail.com> · https://github.com/samuelcegovia/
import { invoke } from "@tauri-apps/api/core";

export interface Entry {
  name: string; path: string; is_dir: boolean; is_symlink: boolean;
  size: number; modified: number | null; ext: string; kind: string; hidden: boolean;
}
export interface Place { name: string; path: string; kind: string }
export interface Drive {
  name: string; device: string; mount: string; fs: string;
  total: number; available: number; removable: boolean;
}
export interface Props {
  path: string; name: string; is_dir: boolean; kind: string; ext: string;
  size: number; files: number; dirs: number; modified: number | null; permissions: string;
}

export const readDir = (path: string, showHidden: boolean) =>
  invoke<Entry[]>("read_dir", { path, showHidden });
export const getPlaces = () => invoke<Place[]>("get_places");
export const getDrives = () => invoke<Drive[]>("get_drives");
export const openEntry = (path: string) => invoke<void>("open_entry", { path });
export const openTerminal = (path: string) => invoke<void>("open_terminal", { path });
export const createEntry = (parent: string, name: string, isDir: boolean) =>
  invoke<string>("create_entry", { parent, name, isDir });
export const renameEntry = (path: string, newName: string) =>
  invoke<string>("rename_entry", { path, newName });
export const copyEntries = (paths: string[], dest: string) =>
  invoke<number>("copy_entries", { paths, dest });
export const moveEntries = (paths: string[], dest: string) =>
  invoke<number>("move_entries", { paths, dest });
export const trashEntries = (paths: string[]) => invoke<void>("trash_entries", { paths });
export const restoreTrashed = (originals: string[]) =>
  invoke<number>("restore_trashed", { originals });
export const deleteEntries = (paths: string[]) => invoke<number>("delete_entries", { paths });
export const compressEntries = (paths: string[], destDir: string) =>
  invoke<string>("compress_entries", { paths, destDir });
export const extractArchive = (path: string, destDir: string) =>
  invoke<string>("extract_archive", { path, destDir });
export const getProperties = (path: string) => invoke<Props>("get_properties", { path });
