# File Explorer
Explorador de archivos para Linux inspirado en Arke, con interfaz glassmórfica.
Hecho con Tauri v2 + React (TypeScript) + Rust.
**Desarrollo principal y original: Samuel Cegovia** · samuel.cegovia@gmail.com · https://github.com/samuelcegovia/
Este crédito debe conservarse en cualquier edición o redistribución (GPLv3 §5).
## Capturas
![Vista de archivos](capturas/captura-1.png)
![Interfaz glassmórfica](capturas/captura-2.png)
## Características
- Vidrio translúcido con aurora animada y panel de apariencia (acento, blur, opacidad, densidad).
- Lista virtualizada (carpetas de 100.000 archivos sin trabarse); operaciones fuera del hilo de UI.
- Selección por recuadro de arrastre, Ctrl+clic y Shift+clic.
- Menú contextual: cortar/copiar/pegar, mover a…, copiar a…, renombrar, comprimir ZIP, extraer (zip/tar/tar.gz), papelera con Deshacer, eliminar definitivo, propiedades, abrir terminal.
- Crear carpetas/archivos desde el espacio vacío; copias sin sobrescribir.
- Vistas Detalles/Iconos/Compacta; orden por nombre/tamaño/fecha/tipo/extensión; filtro instantáneo.
- "Este equipo": barras de uso por unidad, espacio libre/total, sistema de archivos y chip Extraíble.
- Sin telemetría, sin cuentas, sin anuncios.
## Plataformas
Desarrollado y probado únicamente en Ubuntu 24.04 (GNOME). Al ser Tauri v2 (React) + Rust, quien mejore el código puede portarlo a Windows e incluso macOS adaptando las partes Unix del backend (permisos, /media, papelera freedesktop). Los PRs de portabilidad son bienvenidos.
## Compilar y ejecutar
sudo apt install -y libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev pkg-config
# Rust: https://rustup.rs · Node 22 LTS (nvm recomendado)
npm install
npm run tauri dev
npm run tauri build -- --bundles deb
sudo apt install ./src-tauri/target/release/bundle/deb/*.deb
El binario de src-tauri/target/release/file_explorer es autónomo: abre con doble clic, sin servidor ni terminal.
## Atajos
Ctrl+1/2/3 vistas · Ctrl+F filtrar · Ctrl+H ocultos · Ctrl+A todo · Ctrl+C/X/V copiar/cortar/pegar · F2 renombrar · Supr papelera · Shift+Supr definitivo · Ctrl+Shift+N nueva carpeta · Enter abrir · Retroceso subir · Alt+←/→ historial · F5 actualizar
## Licencia y condiciones
GPL-3.0-or-later (ver LICENSE). Uso libre, incluso comercial.
1. Si distribuyes una versión modificada, publica tu código fuente bajo la misma licencia.
2. Conserva siempre el crédito de que el desarrollo principal y original es de Samuel Cegovia (https://github.com/samuelcegovia/), el archivo NOTICE y las cabeceras SPDX de los fuentes.
3. Norma del proyecto: envía tus mejoras al autor original mediante pull request o a samuel.cegovia@gmail.com.
Consulta CONTRIBUTING.md para contribuir.
## Autor
Samuel Cegovia — samuel.cegovia@gmail.com — https://github.com/samuelcegovia/
## Agradecimientos
Inspirado en Arke (Koimsurai) y en la app Files. Construido sobre Tauri, React y Rust.
