# Ticky

Aplicación de escritorio para organizar proyectos, tickets y horas trabajadas. Permite consultar totales, exportar reportes a Excel y crear o importar copias de seguridad.

Ticky funciona localmente: no necesita una cuenta ni un servidor. Los datos se guardan en el equipo donde se usa.

## Usar Ticky en Windows

### Ejecutar el `.exe` incluido

1. Cloná el repositorio o descargalo como ZIP desde GitHub y descomprimilo.
2. Abrí PowerShell en la carpeta del proyecto.
3. Ejecutá:

```powershell
& ".\dist-exe\Ticky.exe"
```

También podés abrir `dist-exe\Ticky.exe` desde el Explorador de archivos. No hace falta instalar Node.js ni Rust para usar este ejecutable.

Para clonar el repositorio desde PowerShell:

```powershell
git clone https://github.com/ValentinBaldini/APP_CONTROL_HORAS.git
Set-Location APP_CONTROL_HORAS
& ".\dist-exe\Ticky.exe"
```

El ejecutable está compilado para Windows. Usa Microsoft Edge WebView2; normalmente ya está disponible en Windows 10 y 11. Si la aplicación no abre y Windows indica que falta WebView2, instalá el [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/).

### Datos y copias de seguridad

Cada persona y cada PC mantienen sus propios datos localmente; clonar o copiar el `.exe` no comparte ni sincroniza la información. Para trasladar datos a otro equipo, en Ticky abrí **Configuración**, exportá un backup JSON y luego importalo desde **Configuración** en el otro equipo.

## Ejecutar desde el código fuente

Para desarrollo o para generar un ejecutable actualizado, necesitás Node.js LTS, Rust con el toolchain MSVC, Microsoft C++ Build Tools y WebView2. Consultá los [requisitos oficiales de Tauri para Windows](https://v2.tauri.app/start/prerequisites/).

Desde PowerShell, en la carpeta del proyecto:

```powershell
npm ci
npm run desktop:dev
```

Para compilar Ticky y actualizar el `.exe` incluido:

```powershell
npm run desktop:build
Copy-Item .\src-tauri\target\release\control-horas.exe .\dist-exe\Ticky.exe -Force
& ".\dist-exe\Ticky.exe"
```

La compilación genera el ejecutable en `src-tauri\target\release\control-horas.exe`; el comando de compilación no crea un instalador. El nombre interno del binario fuente se conserva por compatibilidad con el proyecto.
