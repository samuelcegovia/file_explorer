# Contribuir a File Explorer
Lo mantiene Samuel Cegovia (samuel.cegovia@gmail.com, https://github.com/samuelcegovia/).
## Cómo enviar mejoras
1. Fork y rama: git checkout -b mi-mejora
2. Desarrolla con npm run tauri dev y verifica con npx tsc --noEmit
3. Pull request a main, o parche por correo a samuel.cegovia@gmail.com
## Condiciones (GPLv3)
- Tu contribución se publica bajo GPL-3.0-or-later.
- Al distribuir versiones modificadas (incluso comerciales) publica su código bajo la misma licencia.
- Conserva el crédito de autoría original, NOTICE, cabeceras SPDX y el diálogo "Acerca de".
- Comparte tus mejoras con el autor aunque la GPL solo obligue al distribuirlas.
## Se busca
Portar a Windows/macOS; pestañas, vista dividida, índice global, miniaturas, Quick Look.
Solo probado en Ubuntu 24.04: indica tu distro y pasos al reportar errores.
## Estilo
TypeScript estricto sin imports sin usar; Rust con cargo fmt; nada de telemetría.
