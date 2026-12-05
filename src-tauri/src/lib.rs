//! Parte nativa de Escaneator: guarda los trabajos en Documentos\Escaneator
//! y maneja el escáner de Windows (WIA) a través de PowerShell.

#[cfg(windows)]
mod perfil;

use std::fs;
use std::path::PathBuf;
use std::process::Command;

use tauri::Manager;
use base64::Engine;

const GUION_ESCANER: &str = include_str!("escaner.ps1");

fn carpeta(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let base = app
        .path()
        .document_dir()
        .map_err(|e| format!("no se encuentra la carpeta Documentos: {e}"))?;
    let dir = base.join("Escaneator");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir)
}

/// Solo se aceptan nombres sencillos: nada de rutas ni caracteres prohibidos en Windows.
fn ruta_trabajo(app: &tauri::AppHandle, nombre: &str) -> Result<PathBuf, String> {
    let n = nombre.trim();
    let prohibido = |c: char| matches!(c, '\\' | '/' | ':' | '*' | '?' | '"' | '<' | '>' | '|') || c.is_control();
    if n.is_empty() || n.len() > 120 || n.starts_with('.') || n.chars().any(prohibido) {
        return Err("nombre no válido".into());
    }
    Ok(carpeta(app)?.join(format!("{n}.json")))
}

#[tauri::command]
fn listar_trabajos(app: tauri::AppHandle) -> Result<Vec<String>, String> {
    let mut lista = Vec::new();
    for entrada in fs::read_dir(carpeta(&app)?).map_err(|e| e.to_string())? {
        let ruta = entrada.map_err(|e| e.to_string())?.path();
        if ruta.extension().and_then(|x| x.to_str()) == Some("json") {
            if let Some(n) = ruta.file_stem().and_then(|x| x.to_str()) {
                lista.push(n.to_string());
            }
        }
    }
    lista.sort_by_key(|a| a.to_lowercase());
    Ok(lista)
}

#[tauri::command]
fn guardar_trabajo(app: tauri::AppHandle, nombre: String, contenido: String) -> Result<(), String> {
    fs::write(ruta_trabajo(&app, &nombre)?, contenido).map_err(|e| e.to_string())
}

#[tauri::command]
fn leer_trabajo(app: tauri::AppHandle, nombre: String) -> Result<String, String> {
    fs::read_to_string(ruta_trabajo(&app, &nombre)?).map_err(|e| e.to_string())
}

#[tauri::command]
fn borrar_trabajo(app: tauri::AppHandle, nombre: String) -> Result<(), String> {
    fs::remove_file(ruta_trabajo(&app, &nombre)?).map_err(|e| e.to_string())
}

/// Ejecuta el guion de escáner y devuelve lo que escribe por la salida.
fn powershell(argumentos: Vec<String>) -> Result<String, String> {
    let guion = std::env::temp_dir().join("escaneator_escaner.ps1");
    // Con BOM para que Windows PowerShell lea bien los acentos.
    let mut bytes = vec![0xEF, 0xBB, 0xBF];
    bytes.extend_from_slice(GUION_ESCANER.as_bytes());
    fs::write(&guion, bytes).map_err(|e| e.to_string())?;

    let mut orden = Command::new("powershell.exe");
    orden
        .args(["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File"])
        .arg(&guion)
        .args(&argumentos);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        orden.creation_flags(0x0800_0000); // CREATE_NO_WINDOW: sin ventana negra
    }
    let salida = orden.output().map_err(|e| format!("no se pudo iniciar PowerShell: {e}"))?;
    let texto = String::from_utf8_lossy(&salida.stdout).trim().to_string();
    if !salida.status.success() {
        let error = String::from_utf8_lossy(&salida.stderr).trim().to_string();
        return Err(if !texto.is_empty() { texto } else if !error.is_empty() { error } else { "error desconocido del escáner".into() });
    }
    Ok(texto)
}

/// Devuelve un JSON con los escáneres conectados: [{ "id": "...", "nombre": "..." }]
#[tauri::command]
async fn listar_escaneres() -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(|| powershell(vec!["-Accion".into(), "listar".into()]))
        .await
        .map_err(|e| e.to_string())?
}

/// Escanea una hoja y la devuelve como JPEG en base64.
#[tauri::command]
async fn escanear(id: String, ppp: u32, color: bool) -> Result<String, String> {
    let ppp = ppp.clamp(75, 600);
    tauri::async_runtime::spawn_blocking(move || {
        powershell(vec![
            "-Accion".into(),
            "escanear".into(),
            "-Id".into(),
            id,
            "-Ppp".into(),
            ppp.to_string(),
            "-Color".into(),
            if color { "1".into() } else { "0".into() },
        ])
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Carpeta donde se empaqueta el motor de super-resolución Real-ESRGAN (si se incluyó al compilar).
fn carpeta_ia(app: &tauri::AppHandle) -> Option<PathBuf> {
    let dir = app.path().resource_dir().ok()?.join("realesrgan");
    let exe = dir.join("realesrgan-ncnn-vulkan.exe");
    if exe.exists() {
        Some(dir)
    } else {
        None
    }
}

/// Dice si la mejora con IA local (Real-ESRGAN) está disponible en esta instalación.
#[tauri::command]
fn ia_local_disponible(app: tauri::AppHandle) -> bool {
    carpeta_ia(&app).is_some()
}

/// Mejora/agranda una foto con Real-ESRGAN (local, sin conexión). Entra y sale en base64 (JPEG/PNG).
#[tauri::command]
async fn mejorar_ia_local(app: tauri::AppHandle, entrada: String, escala: u32) -> Result<String, String> {
    let dir = carpeta_ia(&app).ok_or_else(|| "La mejora con IA local no está incluida en esta versión.".to_string())?;
    // Tauri devuelve la ruta con el prefijo extendido \\?\, que Real-ESRGAN no entiende al abrir el modelo.
    let dir = {
        let s = dir.to_string_lossy();
        PathBuf::from(s.strip_prefix(r"\\?\").map(|x| x.to_string()).unwrap_or_else(|| s.into_owned()))
    };
    let escala = if escala == 2 || escala == 3 || escala == 4 { escala } else { 4 };
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(entrada.trim())
        .map_err(|e| format!("imagen no válida: {e}"))?;
    tauri::async_runtime::spawn_blocking(move || {
        let tmp = std::env::temp_dir();
        let id = format!("escaneator_ia_{}", std::process::id());
        let ent = tmp.join(format!("{id}_in.png"));
        let sal = tmp.join(format!("{id}_out.png"));
        fs::write(&ent, &bytes).map_err(|e| e.to_string())?;
        let exe = dir.join("realesrgan-ncnn-vulkan.exe");
        let modelos = dir.join("models");
        let mut orden = Command::new(&exe);
        orden
            .arg("-i").arg(&ent)
            .arg("-o").arg(&sal)
            .arg("-n").arg("realesrgan-x4plus")
            .arg("-s").arg(escala.to_string())
            .arg("-f").arg("png");
        if modelos.exists() {
            orden.arg("-m").arg(&modelos);
        }
        if let Some(p) = exe.parent() {
            orden.current_dir(p);
        }
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            orden.creation_flags(0x0800_0000); // sin ventana negra
        }
        let salida = orden.output().map_err(|e| format!("no se pudo ejecutar el motor de IA: {e}"))?;
        let _ = fs::remove_file(&ent);
        if !salida.status.success() {
            let err = String::from_utf8_lossy(&salida.stderr);
            let _ = fs::remove_file(&sal);
            return Err(if err.trim().is_empty() {
                "el motor de IA no pudo procesar la foto (¿tarjeta gráfica sin Vulkan?)".into()
            } else {
                err.trim().to_string()
            });
        }
        let out = fs::read(&sal).map_err(|e| e.to_string())?;
        let _ = fs::remove_file(&sal);
        Ok(base64::engine::general_purpose::STANDARD.encode(out))
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Mejora una foto con la IA de Google (Gemini). Necesita la clave del usuario y conexión. Devuelve base64.
#[tauri::command]
async fn mejorar_ia_gemini(entrada: String, clave: String, modelo: String, instruccion: String) -> Result<String, String> {
    let clave = clave.trim().to_string();
    if clave.is_empty() {
        return Err("Falta la clave de API de Gemini (ponla en Ajustes de IA).".into());
    }
    let modelo = if modelo.trim().is_empty() { "gemini-2.5-flash-image".to_string() } else { modelo.trim().to_string() };
    let entrada = entrada.trim().to_string();
    tauri::async_runtime::spawn_blocking(move || {
        let url = format!(
            "https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent"
        );
        let cuerpo = serde_json::json!({
            "contents": [{
                "parts": [
                    { "text": instruccion },
                    { "inline_data": { "mime_type": "image/jpeg", "data": entrada } }
                ]
            }]
        });
        let cli = reqwest::blocking::Client::builder()
            .timeout(std::time::Duration::from_secs(120))
            .build()
            .map_err(|e| e.to_string())?;
        let resp = cli
            .post(&url)
            .header("x-goog-api-key", &clave)
            .header("Content-Type", "application/json")
            .json(&cuerpo)
            .send()
            .map_err(|e| format!("no se pudo conectar con Gemini: {e}"))?;
        let estado = resp.status();
        let txt = resp.text().map_err(|e| e.to_string())?;
        let v: serde_json::Value = serde_json::from_str(&txt).map_err(|_| {
            format!("respuesta no válida de Gemini (código {estado})")
        })?;
        if let Some(msg) = v.get("error").and_then(|e| e.get("message")).and_then(|m| m.as_str()) {
            return Err(format!("Gemini: {msg}"));
        }
        let parts = v
            .get("candidates").and_then(|c| c.get(0))
            .and_then(|c| c.get("content")).and_then(|c| c.get("parts"))
            .and_then(|p| p.as_array())
            .ok_or_else(|| "Gemini no devolvió ninguna imagen.".to_string())?;
        for parte in parts {
            if let Some(d) = parte.get("inline_data").or_else(|| parte.get("inlineData"))
                .and_then(|i| i.get("data")).and_then(|d| d.as_str())
            {
                return Ok(d.to_string());
            }
        }
        Err("Gemini no devolvió ninguna imagen (puede haber rechazado la foto).".into())
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Carpeta del motor de impresión silenciosa (SumatraPDF), si se incluyó al compilar.
fn carpeta_sumatra(app: &tauri::AppHandle) -> Option<PathBuf> {
    let dir = app.path().resource_dir().ok()?.join("sumatra");
    let limpio = { let s = dir.to_string_lossy(); PathBuf::from(s.strip_prefix(r"\\?\").map(|x| x.to_string()).unwrap_or_else(|| s.into_owned())) };
    let exe = limpio.join("SumatraPDF.exe");
    if exe.exists() { Some(exe) } else { None }
}

/// Dice si se puede imprimir sin diálogo (hay SumatraPDF incluido).
#[tauri::command]
fn imprimir_disponible(app: tauri::AppHandle) -> bool {
    carpeta_sumatra(&app).is_some()
}

/// Lista las impresoras instaladas en Windows.
#[tauri::command]
async fn listar_impresoras() -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(|| {
        let mut orden = Command::new("powershell.exe");
        orden.args(["-NoProfile", "-NonInteractive", "-Command", "[Console]::OutputEncoding=[Text.Encoding]::UTF8; Get-CimInstance Win32_Printer | Sort-Object @{e={-not $_.Default}} | Select-Object -ExpandProperty Name"]);
        #[cfg(windows)]
        { use std::os::windows::process::CommandExt; orden.creation_flags(0x0800_0000); }
        let salida = orden.output().map_err(|e| e.to_string())?;
        let txt = String::from_utf8_lossy(&salida.stdout);
        let lista: Vec<&str> = txt.lines().map(|l| l.trim()).filter(|l| !l.is_empty()).collect();
        Ok(serde_json::to_string(&lista).unwrap_or_else(|_| "[]".into()))
    }).await.map_err(|e| e.to_string())?
}

/// Abre las preferencias del controlador de la impresora y devuelve en base64 los ajustes
/// elegidos ("" si se cancela). No cambia los ajustes predeterminados de Windows.
#[tauri::command]
async fn configurar_impresora(window: tauri::WebviewWindow, impresora: String, base: String) -> Result<String, String> {
    #[cfg(windows)]
    {
        let hwnd = window.hwnd().map(|h| h.0 as isize).unwrap_or(0);
        let nombre = if impresora.trim().is_empty() { impresora_predeterminada()? } else { impresora.trim().to_string() };
        let base = if base.trim().is_empty() { None } else { base64::engine::general_purpose::STANDARD.decode(base.trim()).ok() };
        tauri::async_runtime::spawn_blocking(move || {
            match perfil::elegir(hwnd, &nombre, base)? {
                Some(dm) => Ok(base64::engine::general_purpose::STANDARD.encode(dm)),
                None => Ok(String::new()),
            }
        }).await.map_err(|e| e.to_string())?
    }
    #[cfg(not(windows))]
    { let _ = (window, impresora, base); Err("solo disponible en Windows".into()) }
}

#[cfg(windows)]
fn impresora_predeterminada() -> Result<String, String> {
    let mut ps = Command::new("powershell.exe");
    ps.args(["-NoProfile", "-NonInteractive", "-Command", "[Console]::OutputEncoding=[Text.Encoding]::UTF8; (Get-CimInstance Win32_Printer | Where-Object Default).Name"]);
    { use std::os::windows::process::CommandExt; ps.creation_flags(0x0800_0000); }
    let salida = ps.output().map_err(|e| e.to_string())?;
    let n = String::from_utf8_lossy(&salida.stdout).trim().to_string();
    if n.is_empty() { Err("no hay ninguna impresora predeterminada".into()) } else { Ok(n) }
}

/// Imprime un PDF (en base64) sin diálogo con el tamaño ya puesto; si no hay motor, lo abre en el visor.
#[tauri::command]
async fn imprimir_pdf(app: tauri::AppHandle, datos: String, impresora: String, ajustes: String, perfil: String) -> Result<String, String> {
    let bytes = base64::engine::general_purpose::STANDARD.decode(datos.trim()).map_err(|e| format!("PDF no válido: {e}"))?;
    let sumatra = carpeta_sumatra(&app);
    tauri::async_runtime::spawn_blocking(move || {
        let archivo = std::env::temp_dir().join(format!("escaneator_{}.pdf", std::process::id()));
        fs::write(&archivo, &bytes).map_err(|e| e.to_string())?;
        if let Some(exe) = sumatra {
            // Ajustes guardados de la impresora (sin bordes, papel, calidad), solo durante esta impresión.
            #[cfg(windows)]
            let _temporal = if perfil.trim().is_empty() { None } else {
                let dm = base64::engine::general_purpose::STANDARD.decode(perfil.trim()).map_err(|e| format!("ajustes guardados no válidos: {e}"))?;
                let nombre = if impresora.trim().is_empty() { impresora_predeterminada()? } else { impresora.trim().to_string() };
                Some(perfil::aplicar(&nombre, &dm)?)
            };
            #[cfg(not(windows))]
            let _ = &perfil;
            let mut orden = Command::new(&exe);
            #[cfg(windows)]
            { use std::os::windows::process::CommandExt; orden.creation_flags(0x0800_0000); }
            orden.arg("-silent").arg("-exit-when-done");
            if impresora.trim().is_empty() { orden.arg("-print-to-default"); } else { orden.arg("-print-to").arg(impresora.trim()); }
            if !ajustes.trim().is_empty() { orden.arg("-print-settings").arg(ajustes.trim()); }
            orden.arg(&archivo);
            let salida = orden.output().map_err(|e| format!("no se pudo imprimir: {e}"))?;
            let _ = fs::remove_file(&archivo);
            if !salida.status.success() {
                let err = String::from_utf8_lossy(&salida.stderr).trim().to_string();
                return Err(if err.is_empty() { "la impresora rechazó el trabajo".into() } else { err });
            }
            Ok("impreso".to_string())
        } else {
            // Sin motor silencioso: abrir el PDF en el visor por defecto para imprimir desde ahí.
            let mut orden = Command::new("cmd");
            orden.args(["/C", "start", ""]).arg(&archivo);
            #[cfg(windows)]
            { use std::os::windows::process::CommandExt; orden.creation_flags(0x0800_0000); }
            orden.spawn().map_err(|e| e.to_string())?;
            Ok("abierto".to_string())
        }
    }).await.map_err(|e| e.to_string())?
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            listar_trabajos,
            guardar_trabajo,
            leer_trabajo,
            borrar_trabajo,
            listar_escaneres,
            escanear,
            ia_local_disponible,
            mejorar_ia_local,
            mejorar_ia_gemini,
            imprimir_disponible,
            listar_impresoras,
            configurar_impresora,
            imprimir_pdf
        ])
        .run(tauri::generate_context!())
        .expect("error al iniciar Escaneator");
}
