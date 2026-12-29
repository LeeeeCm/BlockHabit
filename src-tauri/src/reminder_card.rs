use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindow, WebviewWindowBuilder};

#[tauri::command]
pub fn can_interrupt() -> bool {
    #[cfg(windows)]
    {
        #[link(name = "shell32")]
        extern "system" {
            fn SHQueryUserNotificationState(state: *mut i32) -> i32;
        }
        let mut state = 0;
        // QUNS_ACCEPTS_NOTIFICATIONS only. Unknown, presentation, locked and
        // full-screen states must not fall back to a topmost custom surface.
        unsafe { SHQueryUserNotificationState(&mut state) == 0 && state == 5 }
    }
    #[cfg(not(windows))]
    false
}

#[tauri::command]
pub async fn open_reminder_card(
    app: AppHandle,
    window: WebviewWindow,
    batch: String,
    count: usize,
    later: bool,
) -> Result<bool, String> {
    if window.label() != "main"
        || count == 0
        || batch.len() != 36
        || !batch.bytes().all(|b| b.is_ascii_hexdigit() || b == b'-')
        || !can_interrupt()
    {
        return Ok(false);
    }
    if let Some(old) = app.get_webview_window("reminder-card") {
        old.destroy().map_err(|e| e.to_string())?;
    }
    let url = format!("index.html?batch={batch}&count={count}&later={later}");
    let monitor = window
        .cursor_position()
        .ok()
        .and_then(|p| app.monitor_from_point(p.x, p.y).ok().flatten())
        .or_else(|| window.primary_monitor().ok().flatten())
        .ok_or("monitor unavailable")?;
    let area = monitor.work_area();
    let scale = monitor.scale_factor();
    let width = 320.0;
    let height = 128.0;
    let x =
        area.position.x + (area.size.width as i32 - ((width + 16.0) * scale).round() as i32).max(0);
    let y = area.position.y
        + (area.size.height as i32 - ((height + 16.0) * scale).round() as i32).max(0);
    let card = WebviewWindowBuilder::new(&app, "reminder-card", WebviewUrl::App(url.into()))
        .title("BlockHabit")
        .inner_size(width, height)
        .visible(false)
        .focused(false)
        .resizable(false)
        .decorations(false)
        .skip_taskbar(true)
        .always_on_top(true)
        .transparent(true)
        .shadow(false)
        .build()
        .map_err(|e| e.to_string())?;
    card.set_position(tauri::PhysicalPosition::new(x, y))
        .map_err(|e| e.to_string())?;
    Ok(true)
}

#[tauri::command]
pub async fn dismiss_reminder_card(app: AppHandle, window: WebviewWindow, batch: String) {
    if matches!(window.label(), "main" | "reminder-card") {
        if let Some(card) = app.get_webview_window("reminder-card") {
            if card.url().is_ok_and(|url| {
                url.query_pairs()
                    .any(|(key, value)| key == "batch" && value == batch)
            }) {
                let _ = card.destroy();
            }
        }
    }
}
