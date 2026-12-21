// 贴顶时角色在窗口内上移，下方空出的透明条也要让出鼠标点击。
#[tauri::command]
pub fn set_pet_hit_top(window: tauri::WebviewWindow, top: u32, bottom: u32) -> Result<(), String> {
    if window.label() != "pet" {
        return Err("Expected pet window".into());
    }
    #[cfg(windows)]
    {
        let size = window.outer_size().map_err(|e| e.to_string())?;
        let hwnd = window.hwnd().map_err(|e| e.to_string())?;
        apply(hwnd.0, size, top, bottom)
    }
    #[cfg(not(windows))]
    {
        let _ = (top, bottom);
        Ok(())
    }
}

#[cfg(windows)]
fn physical_top(top: u32, height: u32) -> i32 {
    // 与 PET_SIZE.h 对齐。按当前外框换算，向下取整以保留亚像素描边。
    const LOGICAL_HEIGHT: u32 = 128;
    (top.min(LOGICAL_HEIGHT / 2) * height / LOGICAL_HEIGHT) as i32
}

#[cfg(windows)]
fn apply(
    hwnd: windows_sys::Win32::Foundation::HWND,
    size: tauri::PhysicalSize<u32>,
    top: u32,
    bottom: u32,
) -> Result<(), String> {
    use windows_sys::Win32::Graphics::Gdi::{CreateRectRgn, DeleteObject, SetWindowRgn};
    // SAFETY: HWND 来自本次命令绑定的桌宠窗口。成功时区域归系统所有，失败时自行释放。
    unsafe {
        let region = CreateRectRgn(
            0,
            physical_top(top, size.height),
            size.width as i32,
            size.height as i32 - physical_top(bottom, size.height),
        );
        if region.is_null() {
            return Err("CreateRectRgn failed".into());
        }
        if SetWindowRgn(hwnd, region, 1) == 0 {
            DeleteObject(region);
            return Err("SetWindowRgn failed".into());
        }
    }
    Ok(())
}

#[cfg(all(windows, test))]
#[test]
fn top_inset_tracks_display_scale_and_preserves_lower_half() {
    assert_eq!(physical_top(55, 128), 55);
    assert_eq!(physical_top(55, 160), 68);
    assert_eq!(physical_top(55, 192), 82);
    assert_eq!(physical_top(0, 256), 0);
    assert_eq!(physical_top(u32::MAX, 192), 96);
}
