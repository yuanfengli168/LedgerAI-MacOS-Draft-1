use std::fs;
use std::io::Write;
use std::path::Path;

fn ensure_icon() -> std::io::Result<()> {
    // 1x1 transparent PNG
    const ICON_B64: &str = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Yl9bAcAAAAASUVORK5CYII=";
    let manifest_dir = std::env::var("CARGO_MANIFEST_DIR").unwrap_or_else(|_| ".".into());
    let icons_dir = Path::new(&manifest_dir).join("icons");
    let icon_path = icons_dir.join("icon.png");
    if !icons_dir.exists() {
        fs::create_dir_all(&icons_dir)?;
    }
    if !icon_path.exists() {
        let bytes = base64::decode(ICON_B64).expect("decode icon base64");
        let mut f = fs::File::create(&icon_path)?;
        f.write_all(&bytes)?;
    }
    Ok(())
}

fn main() {
    // Make sure an icon exists to satisfy Tauri context generation
    let _ = ensure_icon();
    tauri_build::build();
}
