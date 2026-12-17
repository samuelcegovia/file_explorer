// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Samuel Cegovia <samuel.cegovia@gmail.com> · https://github.com/samuelcegovia/
use serde::Serialize;
use std::fs;
use std::io;
use std::os::unix::fs::PermissionsExt;
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;
use sysinfo::Disks;

#[derive(Serialize)]
struct Entry {
    name: String, path: String, is_dir: bool, is_symlink: bool,
    size: u64, modified: Option<u64>, ext: String, kind: String, hidden: bool,
}

#[derive(Serialize)]
struct Place { name: String, path: String, kind: String }

#[derive(Serialize)]
struct Drive {
    name: String, device: String, mount: String, fs: String,
    total: u64, available: u64, removable: bool,
}

#[derive(Serialize)]
struct Props {
    path: String, name: String, is_dir: bool, kind: String, ext: String,
    size: u64, files: u64, dirs: u64, modified: Option<u64>, permissions: String,
}

fn kind_of(ext: &str, is_dir: bool, executable: bool) -> &'static str {
    if is_dir { return "folder"; }
    match ext {
        "jpg"|"jpeg"|"png"|"gif"|"bmp"|"webp"|"svg"|"ico"|"tif"|"tiff"|"heic"|"avif"|"raw"|"cr2"|"nef"|"arw" => "image",
        "mp4"|"mkv"|"avi"|"mov"|"webm"|"wmv"|"flv"|"m4v"|"mpg"|"mpeg" => "video",
        "mp3"|"flac"|"wav"|"ogg"|"m4a"|"aac"|"opus"|"wma" => "audio",
        "pdf"|"doc"|"docx"|"xls"|"xlsx"|"ppt"|"pptx"|"odt"|"ods"|"odp"|"txt"|"md"|"rtf"|"epub"|"csv" => "document",
        "rs"|"ts"|"tsx"|"js"|"jsx"|"py"|"c"|"h"|"cpp"|"hpp"|"go"|"java"|"rb"|"php"|"sh"|"json"|"toml"|"yaml"|"yml"|"html"|"css"|"sql"|"xml" => "code",
        "zip"|"7z"|"tar"|"gz"|"bz2"|"xz"|"rar"|"tgz"|"deb"|"rpm"|"appimage" => "archive",
        _ => if executable { "executable" } else { "other" },
    }
}

fn unique_path(base: &Path) -> PathBuf {
    if !base.exists() { return base.to_path_buf(); }
    let parent = base.parent().unwrap_or(Path::new("/"));
    let stem = base.file_stem().map(|s| s.to_string_lossy().into_owned()).unwrap_or_else(|| "archivo".into());
    let ext = base.extension().map(|s| format!(".{}", s.to_string_lossy())).unwrap_or_default();
    for n in 2..10000 {
        let c = parent.join(format!("{stem} ({n}){ext}"));
        if !c.exists() { return c; }
    }
    base.to_path_buf()
}

fn copy_recursive(src: &Path, dst: &Path) -> io::Result<u64> {
    let mut n = 0;
    if src.is_dir() {
        fs::create_dir_all(dst)?;
        for e in fs::read_dir(src)? {
            let e = e?;
            n += copy_recursive(&e.path(), &dst.join(e.file_name()))?;
        }
    } else {
        fs::copy(src, dst)?;
        n = 1;
    }
    Ok(n)
}

fn perm_string(mode: u32) -> String {
    let mut s = String::new();
    for (i, c) in ['r', 'w', 'x'].iter().cycle().take(9).enumerate() {
        s.push(if mode & (0o400 >> i) != 0 { *c } else { '-' });
    }
    s
}

#[tauri::command]
async fn read_dir(path: String, show_hidden: bool) -> Result<Vec<Entry>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let mut out: Vec<Entry> = Vec::new();
        let rd = fs::read_dir(&path).map_err(|e| format!("No se pudo abrir «{path}»: {e}"))?;
        for item in rd.flatten() {
            let name = item.file_name().to_string_lossy().into_owned();
            let hidden = name.starts_with('.');
            if hidden && !show_hidden { continue; }
            let p = item.path();
            let link_meta = fs::symlink_metadata(&p).ok();
            let is_symlink = link_meta.as_ref().map(|m| m.file_type().is_symlink()).unwrap_or(false);
            let meta = if is_symlink { fs::metadata(&p).ok() } else { link_meta };
            let is_dir = meta.as_ref().map(|m| m.is_dir()).unwrap_or(false);
            let size = if is_dir { 0 } else { meta.as_ref().map(|m| m.len()).unwrap_or(0) };
            let modified = meta.as_ref().and_then(|m| m.modified().ok())
                .and_then(|t| t.duration_since(UNIX_EPOCH).ok()).map(|d| d.as_secs());
            let executable = meta.as_ref().map(|m| m.permissions().mode() & 0o111 != 0).unwrap_or(false);
            let ext = p.extension().and_then(|s| s.to_str()).unwrap_or("").to_lowercase();
            let kind = kind_of(&ext, is_dir, executable).to_string();
            out.push(Entry { name, path: p.to_string_lossy().into_owned(), is_dir, is_symlink, size, modified, ext, kind, hidden });
        }
        out.sort_by(|a, b| b.is_dir.cmp(&a.is_dir).then_with(|| a.name.to_lowercase().cmp(&b.name.to_lowercase())));
        Ok(out)
    }).await.map_err(|e| e.to_string())?
}

fn add_place(list: &mut Vec<Place>, kind: &str, name: &str, path: Option<PathBuf>) {
    if let Some(p) = path {
        if p.is_dir() {
            list.push(Place { name: name.to_string(), path: p.to_string_lossy().into_owned(), kind: kind.to_string() });
        }
    }
}

#[tauri::command]
async fn get_places() -> Result<Vec<Place>, String> {
    tauri::async_runtime::spawn_blocking(|| {
        let mut v = Vec::new();
        add_place(&mut v, "home", "Inicio", dirs::home_dir());
        add_place(&mut v, "desktop", "Escritorio", dirs::desktop_dir());
        add_place(&mut v, "documents", "Documentos", dirs::document_dir());
        add_place(&mut v, "downloads", "Descargas", dirs::download_dir());
        add_place(&mut v, "pictures", "Imágenes", dirs::picture_dir());
        add_place(&mut v, "music", "Música", dirs::audio_dir());
        add_place(&mut v, "videos", "Vídeos", dirs::video_dir());
        Ok(v)
    }).await.map_err(|e| e.to_string())?
}

#[tauri::command]
async fn get_drives() -> Result<Vec<Drive>, String> {
    tauri::async_runtime::spawn_blocking(|| {
        let disks = Disks::new_with_refreshed_list();
        let ok_fs = ["ext4","ext3","ext2","btrfs","xfs","zfs","f2fs","ntfs","ntfs3","exfat","vfat","fat32","fuseblk","apfs"];
        let mut out: Vec<Drive> = Vec::new();
        for d in disks.iter() {
            let mount = d.mount_point().to_string_lossy().into_owned();
            let fsy = d.file_system().to_string_lossy().to_lowercase();
            let total = d.total_space();
            if total == 0 { continue; }
            if mount != "/" && !ok_fs.contains(&fsy.as_str()) { continue; }
            if out.iter().any(|x| x.mount == mount) { continue; }
            let name = if mount == "/" { "Sistema".to_string() } else {
                Path::new(&mount).file_name().map(|s| s.to_string_lossy().into_owned()).unwrap_or_else(|| mount.clone())
            };
            out.push(Drive {
                name, device: d.name().to_string_lossy().into_owned(), mount, fs: fsy,
                total, available: d.available_space(), removable: d.is_removable(),
            });
        }
        out.sort_by(|a, b| (a.mount != "/").cmp(&(b.mount != "/")).then(a.mount.cmp(&b.mount)));
        Ok(out)
    }).await.map_err(|e| e.to_string())?
}

#[tauri::command]
async fn open_entry(path: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || open::that_detached(path).map_err(|e| e.to_string()))
        .await.map_err(|e| e.to_string())?
}

#[tauri::command]
async fn open_terminal(path: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || {
        let candidates: [(&str, Vec<&str>); 4] = [
            ("gnome-terminal", vec!["--working-directory", &path]),
            ("konsole", vec!["--workdir", &path]),
            ("xfce4-terminal", vec!["--working-directory", &path]),
            ("xterm", vec![]),
        ];
        for (bin, args) in candidates {
            if std::process::Command::new(bin).args(&args).current_dir(&path).spawn().is_ok() {
                return Ok(());
            }
        }
        Err("No se encontró un emulador de terminal compatible".to_string())
    }).await.map_err(|e| e.to_string())?
}

#[tauri::command]
async fn create_entry(parent: String, name: String, is_dir: bool) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let n = name.trim();
        if n.is_empty() || n.contains('/') { return Err("Nombre no válido".to_string()); }
        let target = Path::new(&parent).join(n);
        if target.exists() { return Err(format!("«{n}» ya existe en esta carpeta")); }
        if is_dir { fs::create_dir_all(&target).map_err(|e| e.to_string())?; }
        else { fs::write(&target, b"").map_err(|e| e.to_string())?; }
        Ok(target.to_string_lossy().into_owned())
    }).await.map_err(|e| e.to_string())?
}

#[tauri::command]
async fn rename_entry(path: String, new_name: String) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let n = new_name.trim();
        if n.is_empty() || n.contains('/') { return Err("Nombre no válido".to_string()); }
        let p = PathBuf::from(&path);
        let parent = p.parent().ok_or("Ruta sin carpeta padre")?;
        let target = parent.join(n);
        if target.exists() { return Err(format!("«{n}» ya existe en esta carpeta")); }
        fs::rename(&p, &target).map_err(|e| e.to_string())?;
        Ok(target.to_string_lossy().into_owned())
    }).await.map_err(|e| e.to_string())?
}

#[tauri::command]
async fn copy_entries(paths: Vec<String>, dest: String) -> Result<u64, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let mut n = 0;
        for s in &paths {
            let src = Path::new(s);
            let name = src.file_name().ok_or("Ruta sin nombre")?;
            if src.is_dir() && Path::new(&dest).starts_with(src) {
                return Err("No se puede copiar una carpeta dentro de sí misma".to_string());
            }
            let target = unique_path(&Path::new(&dest).join(name));
            n += copy_recursive(src, &target).map_err(|e| format!("Copiando «{}»: {e}", src.display()))?;
        }
        Ok(n)
    }).await.map_err(|e| e.to_string())?
}

#[tauri::command]
async fn move_entries(paths: Vec<String>, dest: String) -> Result<u64, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let mut n = 0;
        for s in &paths {
            let src = Path::new(s);
            let name = src.file_name().ok_or("Ruta sin nombre")?;
            if src.is_dir() && Path::new(&dest).starts_with(src) {
                return Err("No se puede mover una carpeta dentro de sí misma".to_string());
            }
            let target = unique_path(&Path::new(&dest).join(name));
            if fs::rename(src, &target).is_ok() {
                n += 1;
            } else {
                n += copy_recursive(src, &target).map_err(|e| format!("Moviendo «{}»: {e}", src.display()))?;
                if src.is_dir() { fs::remove_dir_all(src).map_err(|e| e.to_string())?; }
                else { fs::remove_file(src).map_err(|e| e.to_string())?; }
            }
        }
        Ok(n)
    }).await.map_err(|e| e.to_string())?
}

#[tauri::command]
async fn trash_entries(paths: Vec<String>) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || trash::delete_all(paths).map_err(|e| e.to_string()))
        .await.map_err(|e| e.to_string())?
}

#[tauri::command]
async fn restore_trashed(originals: Vec<String>) -> Result<usize, String> {
    tauri::async_runtime::spawn_blocking(move || {
        use trash::os_limited::{list, restore_all};
        let items = list().map_err(|e| e.to_string())?;
        let mut matched = Vec::new();
        for orig in &originals {
            let p = Path::new(orig);
            let parent = p.parent().unwrap_or(Path::new("/"));
            let name = p.file_name().map(|s| s.to_string_lossy().into_owned()).unwrap_or_default();
            for it in &items {
                if it.original_parent == parent && it.name.to_string_lossy() == name {
                    matched.push(it.clone());
                }
            }
        }
        if matched.is_empty() { return Err("No se encontraron los elementos en la papelera".to_string()); }
        let n = matched.len();
        restore_all(matched).map_err(|e| e.to_string())?;
        Ok(n)
    }).await.map_err(|e| e.to_string())?
}

#[tauri::command]
async fn delete_entries(paths: Vec<String>) -> Result<u64, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let mut n = 0;
        for s in &paths {
            let p = Path::new(s);
            if p.is_dir() { fs::remove_dir_all(p).map_err(|e| e.to_string())?; }
            else { fs::remove_file(p).map_err(|e| e.to_string())?; }
            n += 1;
        }
        Ok(n)
    }).await.map_err(|e| e.to_string())?
}

#[tauri::command]
async fn compress_entries(paths: Vec<String>, dest_dir: String) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let base = if paths.len() == 1 {
            Path::new(&paths[0]).file_stem().map(|s| s.to_string_lossy().into_owned()).unwrap_or_else(|| "archivo".into())
        } else { "archivo".to_string() };
        let zip_path = unique_path(&Path::new(&dest_dir).join(format!("{base}.zip")));
        let file = fs::File::create(&zip_path).map_err(|e| e.to_string())?;
        let mut writer = zip::ZipWriter::new(file);
        let opts = zip::write::SimpleFileOptions::default().compression_method(zip::CompressionMethod::Deflated);
        let mut stack: Vec<(PathBuf, String)> = paths.iter().map(|s| {
            let p = PathBuf::from(s);
            let n = p.file_name().map(|x| x.to_string_lossy().into_owned()).unwrap_or_else(|| "elemento".into());
            (p, n)
        }).collect();
        while let Some((p, prefix)) = stack.pop() {
            if p.is_dir() {
                let rd = fs::read_dir(&p).map_err(|e| e.to_string())?;
                for e in rd.flatten() {
                    let cp = e.path();
                    let cn = e.file_name().to_string_lossy().into_owned();
                    stack.push((cp, format!("{prefix}/{cn}")));
                }
            } else {
                writer.start_file(prefix, opts).map_err(|e| e.to_string())?;
                let mut f = fs::File::open(&p).map_err(|e| e.to_string())?;
                io::copy(&mut f, &mut writer).map_err(|e| e.to_string())?;
            }
        }
        writer.finish().map_err(|e| e.to_string())?;
        Ok(zip_path.to_string_lossy().into_owned())
    }).await.map_err(|e| e.to_string())?
}

#[tauri::command]
async fn extract_archive(path: String, dest_dir: String) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let p = PathBuf::from(&path);
        let ext = p.extension().and_then(|s| s.to_str()).unwrap_or("").to_lowercase();
        let mut stem = p.file_stem().map(|s| s.to_string_lossy().into_owned()).unwrap_or_else(|| "extraido".into());
        if stem.to_lowercase().ends_with(".tar") { stem = stem[..stem.len() - 4].to_string(); }
        let out = unique_path(&Path::new(&dest_dir).join(&stem));
        fs::create_dir_all(&out).map_err(|e| e.to_string())?;
        match ext.as_str() {
            "zip" => {
                let f = fs::File::open(&p).map_err(|e| e.to_string())?;
                let mut ar = zip::ZipArchive::new(f).map_err(|e| e.to_string())?;
                for i in 0..ar.len() {
                    let mut entry = ar.by_index(i).map_err(|e| e.to_string())?;
                    let Some(rel) = entry.enclosed_name() else { continue };
                    let target = out.join(&rel);
                    if entry.is_dir() {
                        fs::create_dir_all(&target).map_err(|e| e.to_string())?;
                    } else {
                        if let Some(par) = target.parent() { fs::create_dir_all(par).map_err(|e| e.to_string())?; }
                        let mut of = fs::File::create(&target).map_err(|e| e.to_string())?;
                        io::copy(&mut entry, &mut of).map_err(|e| e.to_string())?;
                    }
                }
            }
            "tar" => {
                let f = fs::File::open(&p).map_err(|e| e.to_string())?;
                tar::Archive::new(f).unpack(&out).map_err(|e| e.to_string())?;
            }
            "gz" | "tgz" => {
                let f = fs::File::open(&p).map_err(|e| e.to_string())?;
                let dec = flate2::read::GzDecoder::new(f);
                tar::Archive::new(dec).unpack(&out).map_err(|e| e.to_string())?;
            }
            _ => return Err(format!("Formato «{ext}» no compatible (usa zip, tar, tar.gz)")),
        }
        Ok(out.to_string_lossy().into_owned())
    }).await.map_err(|e| e.to_string())?
}

#[tauri::command]
async fn get_properties(path: String) -> Result<Props, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let p = PathBuf::from(&path);
        let meta = fs::metadata(&p).map_err(|e| e.to_string())?;
        let is_dir = meta.is_dir();
        let (mut size, mut files, mut dirs) = (0u64, 0u64, 0u64);
        if is_dir {
            let mut stack = vec![p.clone()];
            while let Some(d) = stack.pop() {
                if let Ok(rd) = fs::read_dir(&d) {
                    for e in rd.flatten() {
                        let ep = e.path();
                        if let Ok(m) = ep.symlink_metadata() {
                            if m.is_dir() { dirs += 1; stack.push(ep); }
                            else { files += 1; size += m.len(); }
                        }
                    }
                }
            }
        } else { size = meta.len(); }
        let modified = meta.modified().ok().and_then(|t| t.duration_since(UNIX_EPOCH).ok()).map(|d| d.as_secs());
        let ext = p.extension().and_then(|s| s.to_str()).unwrap_or("").to_lowercase();
        let executable = meta.permissions().mode() & 0o111 != 0;
        Ok(Props {
            name: p.file_name().map(|s| s.to_string_lossy().into_owned()).unwrap_or_else(|| path.clone()),
            path: path.clone(), is_dir, kind: kind_of(&ext, is_dir, executable).to_string(), ext,
            size, files, dirs, modified, permissions: perm_string(meta.permissions().mode()),
        })
    }).await.map_err(|e| e.to_string())?
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            read_dir, get_places, get_drives, open_entry, open_terminal,
            create_entry, rename_entry, copy_entries, move_entries,
            trash_entries, restore_trashed, delete_entries,
            compress_entries, extract_archive, get_properties
        ])
        .run(tauri::generate_context!())
        .expect("error al iniciar la aplicación");
}
