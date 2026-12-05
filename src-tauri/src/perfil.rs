//! Ajustes guardados de la impresora (DEVMODE completo, con la parte privada del
//! controlador: "impresión sin bordes", tipo de papel, calidad...).
//! - `elegir` abre la ventana de preferencias del controlador y devuelve lo elegido,
//!   sin tocar los ajustes predeterminados de Windows.
//! - `aplicar` pone esos ajustes como predeterminados del usuario solo mientras se
//!   imprime; al soltar el guardián se dejan como estaban.
use std::ffi::c_void;

type Handle = *mut c_void;

#[link(name = "winspool")]
extern "system" {
    fn OpenPrinterW(name: *const u16, h: *mut Handle, def: *const c_void) -> i32;
    fn ClosePrinter(h: Handle) -> i32;
    fn DocumentPropertiesW(hwnd: *mut c_void, h: Handle, name: *const u16, out: *mut u8, inp: *const u8, mode: u32) -> i32;
    fn GetPrinterW(h: Handle, level: u32, buf: *mut u8, cb: u32, needed: *mut u32) -> i32;
    fn SetPrinterW(h: Handle, level: u32, buf: *const u8, cmd: u32) -> i32;
}
#[link(name = "ole32")]
extern "system" {
    fn CoInitializeEx(res: *const c_void, coinit: u32) -> i32;
    fn CoUninitialize();
}

const DM_OUT_BUFFER: u32 = 2;
const DM_IN_PROMPT: u32 = 4;
const DM_IN_BUFFER: u32 = 8;
const IDOK: i32 = 1;

#[repr(C)]
struct PrinterInfo9 { dev: *const u8 }

fn ancho(s: &str) -> Vec<u16> { s.encode_utf16().chain(std::iter::once(0)).collect() }

/// Tamaño real de un DEVMODEW: dmSize (offset 68) + dmDriverExtra (offset 70).
fn tam_devmode(b: &[u8]) -> usize {
    if b.len() < 72 { return b.len(); }
    let s = u16::from_le_bytes([b[68], b[69]]) as usize;
    let e = u16::from_le_bytes([b[70], b[71]]) as usize;
    (s + e).min(b.len())
}

struct Impresora(Handle);
impl Drop for Impresora { fn drop(&mut self) { unsafe { ClosePrinter(self.0); } } }
fn abrir(nombre: &[u16]) -> Result<Impresora, String> {
    let mut h: Handle = std::ptr::null_mut();
    if unsafe { OpenPrinterW(nombre.as_ptr(), &mut h, std::ptr::null()) } == 0 || h.is_null() {
        return Err("no se pudo abrir la impresora".into());
    }
    Ok(Impresora(h))
}

struct Com;
impl Com { fn iniciar() -> Com { unsafe { CoInitializeEx(std::ptr::null(), 0x2); } Com } }
impl Drop for Com { fn drop(&mut self) { unsafe { CoUninitialize(); } } }

/// Abre las preferencias del controlador partiendo de `base` (o de los ajustes actuales).
/// Devuelve el DEVMODE elegido, o None si el usuario cancela.
pub fn elegir(hwnd: isize, nombre: &str, base: Option<Vec<u8>>) -> Result<Option<Vec<u8>>, String> {
    let _com = Com::iniciar();
    let n = ancho(nombre);
    let imp = abrir(&n)?;
    let tam = unsafe { DocumentPropertiesW(std::ptr::null_mut(), imp.0, n.as_ptr(), std::ptr::null_mut(), std::ptr::null(), 0) };
    if tam <= 0 { return Err("el controlador de la impresora no respondió".into()); }
    let tam = tam as usize;
    let mut actual = vec![0u8; tam];
    if unsafe { DocumentPropertiesW(std::ptr::null_mut(), imp.0, n.as_ptr(), actual.as_mut_ptr(), std::ptr::null(), DM_OUT_BUFFER) } < 0 {
        return Err("no se pudieron leer los ajustes de la impresora".into());
    }
    let mut entrada = match base { Some(b) if b.len() >= 72 => b, _ => actual };
    if entrada.len() < tam { entrada.resize(tam, 0); }
    let mut salida = vec![0u8; tam.max(entrada.len())];
    let r = unsafe {
        DocumentPropertiesW(hwnd as *mut c_void, imp.0, n.as_ptr(), salida.as_mut_ptr(), entrada.as_ptr(), DM_IN_BUFFER | DM_IN_PROMPT | DM_OUT_BUFFER)
    };
    if r == IDOK {
        let t = tam_devmode(&salida);
        salida.truncate(t);
        Ok(Some(salida))
    } else if r < 0 {
        Err("la ventana de la impresora no se pudo abrir".into())
    } else {
        Ok(None)
    }
}

/// Mientras exista, la impresora usa los ajustes guardados; al soltarse vuelve a los de antes.
pub struct Temporal { nombre: Vec<u16>, previo: Option<Vec<u8>> }
impl Drop for Temporal {
    fn drop(&mut self) {
        if let Ok(imp) = abrir(&self.nombre) {
            let info = PrinterInfo9 { dev: self.previo.as_ref().map_or(std::ptr::null(), |v| v.as_ptr()) };
            unsafe { SetPrinterW(imp.0, 9, &info as *const PrinterInfo9 as *const u8, 0); }
        }
    }
}

pub fn aplicar(nombre: &str, dm: &[u8]) -> Result<Temporal, String> {
    let n = ancho(nombre);
    let imp = abrir(&n)?;
    // Ajustes por usuario que hubiera antes (pueden no existir).
    let mut necesita = 0u32;
    unsafe { GetPrinterW(imp.0, 9, std::ptr::null_mut(), 0, &mut necesita); }
    let mut previo = None;
    if necesita as usize >= std::mem::size_of::<PrinterInfo9>() {
        let mut buf = vec![0u8; necesita as usize];
        if unsafe { GetPrinterW(imp.0, 9, buf.as_mut_ptr(), necesita, &mut necesita) } != 0 {
            let p = unsafe { (*(buf.as_ptr() as *const PrinterInfo9)).dev };
            if !p.is_null() {
                let cab = unsafe { std::slice::from_raw_parts(p, 72) };
                let t = tam_devmode(cab).max(72);
                previo = Some(unsafe { std::slice::from_raw_parts(p, t) }.to_vec());
            }
        }
    }
    // Validar con el controlador antes de usarlo (por si cambió de versión).
    let mut dm = dm.to_vec();
    let tam = unsafe { DocumentPropertiesW(std::ptr::null_mut(), imp.0, n.as_ptr(), std::ptr::null_mut(), std::ptr::null(), 0) };
    if tam > 0 {
        if dm.len() < tam as usize { dm.resize(tam as usize, 0); }
        let mut ok = vec![0u8; (tam as usize).max(dm.len())];
        if unsafe { DocumentPropertiesW(std::ptr::null_mut(), imp.0, n.as_ptr(), ok.as_mut_ptr(), dm.as_ptr(), DM_IN_BUFFER | DM_OUT_BUFFER) } >= 0 {
            let t = tam_devmode(&ok); ok.truncate(t); dm = ok;
        }
    }
    let info = PrinterInfo9 { dev: dm.as_ptr() };
    if unsafe { SetPrinterW(imp.0, 9, &info as *const PrinterInfo9 as *const u8, 0) } == 0 {
        return Err("Windows no dejó aplicar los ajustes guardados de la impresora".into());
    }
    Ok(Temporal { nombre: n, previo })
}
