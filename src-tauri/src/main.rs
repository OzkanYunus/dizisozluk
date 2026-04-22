#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::sync::Mutex;
use tauri::{
    AppHandle, CustomMenuItem, GlobalShortcutManager, Manager,
    SystemTray, SystemTrayEvent, SystemTrayMenu, SystemTrayMenuItem,
};

/// Marks the window as a tool window (WS_EX_TOOLWINDOW) so Windows does not
/// show it in the taskbar or trigger the auto-hide taskbar on focus.
#[cfg(target_os = "windows")]
fn apply_tool_window_style(window: &tauri::Window) {
    use raw_window_handle::{HasRawWindowHandle, RawWindowHandle};
    if let RawWindowHandle::Win32(handle) = window.raw_window_handle() {
        unsafe {
            let hwnd = handle.hwnd as winapi::shared::windef::HWND;
            let ex_style = winapi::um::winuser::GetWindowLongPtrW(
                hwnd,
                winapi::um::winuser::GWL_EXSTYLE,
            );
            winapi::um::winuser::SetWindowLongPtrW(
                hwnd,
                winapi::um::winuser::GWL_EXSTYLE,
                (ex_style | winapi::um::winuser::WS_EX_TOOLWINDOW as isize)
                    & !(winapi::um::winuser::WS_EX_APPWINDOW as isize),
            );
        }
    }
}

struct AppState {
    current_shortcut: Mutex<String>,
}

fn toggle_window(app: &AppHandle) {
    if let Some(window) = app.get_window("main") {
        #[cfg(target_os = "windows")]
        {
            use raw_window_handle::{HasRawWindowHandle, RawWindowHandle};
            if let RawWindowHandle::Win32(handle) = window.raw_window_handle() {
                unsafe {
                    let hwnd = handle.hwnd as winapi::shared::windef::HWND;
                    if winapi::um::winuser::IsWindowVisible(hwnd) != 0 {
                        winapi::um::winuser::ShowWindow(hwnd, winapi::um::winuser::SW_HIDE);
                    } else {
                        // WS_EX_TOOLWINDOW prevents taskbar from appearing,
                        // so we can activate normally — keyboard focus works.
                        winapi::um::winuser::ShowWindow(hwnd, winapi::um::winuser::SW_SHOW);
                        winapi::um::winuser::SetForegroundWindow(hwnd);
                    }
                }
                return;
            }
        }
        // Non-Windows fallback
        if window.is_visible().unwrap_or(false) {
            let _ = window.hide();
        } else {
            let _ = window.show();
            let _ = window.set_focus();
        }
    }
}

#[tauri::command]
fn get_autostart() -> bool {
    #[cfg(target_os = "windows")]
    {
        use winreg::enums::HKEY_CURRENT_USER;
        use winreg::RegKey;
        let hkcu = RegKey::predef(HKEY_CURRENT_USER);
        if let Ok(run_key) = hkcu
            .open_subkey("Software\\Microsoft\\Windows\\CurrentVersion\\Run")
        {
            return run_key.get_value::<String, _>("DiziSozluk").is_ok();
        }
    }
    false
}

#[tauri::command]
fn set_autostart(enable: bool) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        use winreg::enums::{HKEY_CURRENT_USER, KEY_WRITE};
        use winreg::RegKey;
        let hkcu = RegKey::predef(HKEY_CURRENT_USER);
        let run_key = hkcu
            .open_subkey_with_flags(
                "Software\\Microsoft\\Windows\\CurrentVersion\\Run",
                KEY_WRITE,
            )
            .map_err(|e| e.to_string())?;
        if enable {
            let exe_path = std::env::current_exe().map_err(|e| e.to_string())?;
            run_key
                .set_value("DiziSozluk", &exe_path.to_string_lossy().as_ref())
                .map_err(|e| e.to_string())?;
        } else {
            let _ = run_key.delete_value("DiziSozluk");
        }
    }
    Ok(())
}

#[tauri::command]
fn hide_window(app_handle: AppHandle) {
    if let Some(window) = app_handle.get_window("main") {
        #[cfg(target_os = "windows")]
        {
            use raw_window_handle::{HasRawWindowHandle, RawWindowHandle};
            if let RawWindowHandle::Win32(handle) = window.raw_window_handle() {
                unsafe {
                    let hwnd = handle.hwnd as winapi::shared::windef::HWND;
                    winapi::um::winuser::ShowWindow(hwnd, winapi::um::winuser::SW_HIDE);
                }
                return;
            }
        }
        let _ = window.hide();
    }
}

#[tauri::command]
fn set_shortcut(
    state: tauri::State<AppState>,
    app_handle: AppHandle,
    old_shortcut: String,
    new_shortcut: String,
) -> Result<(), String> {
    let mut current = state.current_shortcut.lock().unwrap();
    let mut mgr = app_handle.global_shortcut_manager();

    // Unregister the old shortcut
    let _ = mgr.unregister(&old_shortcut);

    // Register the new one
    let handle = app_handle.clone();
    mgr.register(&new_shortcut, move || toggle_window(&handle))
        .map_err(|e| e.to_string())?;

    *current = new_shortcut;
    Ok(())
}

fn build_tray() -> SystemTray {
    let open = CustomMenuItem::new("open".to_string(), "Aç");
    let settings = CustomMenuItem::new("settings".to_string(), "Ayarlar");
    let quit = CustomMenuItem::new("quit".to_string(), "Çıkış");
    let menu = SystemTrayMenu::new()
        .add_item(open)
        .add_native_item(SystemTrayMenuItem::Separator)
        .add_item(settings)
        .add_native_item(SystemTrayMenuItem::Separator)
        .add_item(quit);
    SystemTray::new().with_menu(menu)
}

fn main() {
    let state = AppState {
        current_shortcut: Mutex::new("Ctrl+D".to_string()),
    };

    tauri::Builder::default()
        .manage(state)
        .system_tray(build_tray())
        .on_system_tray_event(|app, event| match event {
            // Left-click: toggle window visibility
            SystemTrayEvent::LeftClick { .. } => toggle_window(app),
            SystemTrayEvent::MenuItemClick { id, .. } => match id.as_str() {
                "open" => {
                    if let Some(window) = app.get_window("main") {
                        let _ = window.show();
                        let _ = window.set_focus();
                    }
                }
                "settings" => {
                    if let Some(window) = app.get_window("main") {
                        let _ = window.show();
                        let _ = window.set_focus();
                        let _ = window.emit("show-settings", ());
                    }
                }
                "quit" => {
                    std::process::exit(0);
                }
                _ => {}
            },
            _ => {}
        })
        .on_window_event(|event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event.event() {
                event.window().hide().unwrap();
                api.prevent_close();
            }
        })
        .invoke_handler(tauri::generate_handler![set_shortcut, hide_window, get_autostart, set_autostart])
        .setup(|app| {
            let app_handle = app.handle();
            app.global_shortcut_manager()
                .register("Ctrl+D", move || toggle_window(&app_handle))
                .expect("failed to register global shortcut");

            #[cfg(target_os = "windows")]
            if let Some(window) = app.get_window("main") {
                apply_tool_window_style(&window);
            }

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
