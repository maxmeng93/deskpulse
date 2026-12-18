use crate::models::{MediaAsset, MediaKind, MediaSource, ReminderTask};
use crate::storage::StoragePaths;
use sha2::{Digest, Sha256};
use std::collections::HashSet;
use std::fs::{self, File};
use std::io::{Read, Seek, SeekFrom};
use std::path::{Component, Path, PathBuf};
use std::time::{Duration, SystemTime};
use tauri::http::{header, Method, Request, Response, StatusCode};

pub const MAX_USER_IMAGE_BYTES: u64 = 15 * 1024 * 1024; // 15 MB
pub const MAX_USER_VIDEO_BYTES: u64 = 50 * 1024 * 1024; // 50 MB

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DetectedMediaFormat {
    pub kind: MediaKind,
    pub mime: &'static str,
    pub ext: &'static str,
}

fn contains_subslice(haystack: &[u8], needle: &[u8]) -> bool {
    if needle.is_empty() || haystack.len() < needle.len() {
        return false;
    }
    haystack.windows(needle.len()).any(|w| w == needle)
}

/// Inspects file magic bytes (never trusting file extensions alone) to classify supported
/// images, animated images, SVGs, and short videos.
pub fn detect_media_format(header_bytes: &[u8], filename_hint: Option<&str>) -> Option<DetectedMediaFormat> {
    // 1. PNG / APNG: 89 50 4E 47 0D 0A 1A 0A
    if header_bytes.len() >= 8 && &header_bytes[0..8] == b"\x89PNG\r\n\x1a\n" {
        let probe = &header_bytes[..header_bytes.len().min(4096)];
        let idat_pos = probe.windows(4).position(|w| w == b"IDAT").unwrap_or(probe.len());
        let is_apng = contains_subslice(&probe[..idat_pos], b"acTL");
        return Some(if is_apng {
            DetectedMediaFormat {
                kind: MediaKind::AnimatedImage,
                mime: "image/apng",
                ext: "png",
            }
        } else {
            DetectedMediaFormat {
                kind: MediaKind::Image,
                mime: "image/png",
                ext: "png",
            }
        });
    }

    // 2. JPEG: FF D8 FF
    if header_bytes.len() >= 3 && &header_bytes[0..3] == b"\xFF\xD8\xFF" {
        return Some(DetectedMediaFormat {
            kind: MediaKind::Image,
            mime: "image/jpeg",
            ext: "jpg",
        });
    }

    // 3. GIF: GIF87a / GIF89a
    if header_bytes.len() >= 6
        && (&header_bytes[0..6] == b"GIF87a" || &header_bytes[0..6] == b"GIF89a")
    {
        return Some(DetectedMediaFormat {
            kind: MediaKind::AnimatedImage,
            mime: "image/gif",
            ext: "gif",
        });
    }

    // 4. WebP (static or animated): RIFF....WEBP
    if header_bytes.len() >= 12
        && &header_bytes[0..4] == b"RIFF"
        && &header_bytes[8..12] == b"WEBP"
    {
        let is_anim = (header_bytes.len() >= 21
            && &header_bytes[12..16] == b"VP8X"
            && (header_bytes[20] & 0x02) != 0)
            || contains_subslice(&header_bytes[..header_bytes.len().min(256)], b"ANIM");
        return Some(DetectedMediaFormat {
            kind: if is_anim {
                MediaKind::AnimatedImage
            } else {
                MediaKind::Image
            },
            mime: "image/webp",
            ext: "webp",
        });
    }

    // 5. WebM (Matroska EBML): 1A 45 DF A3
    if header_bytes.len() >= 4 && &header_bytes[0..4] == b"\x1A\x45\xDF\xA3" {
        return Some(DetectedMediaFormat {
            kind: MediaKind::Video,
            mime: "video/webm",
            ext: "webm",
        });
    }

    // 6. ISO Base Media File Format (MP4 / QuickTime MOV): [size:4][ftyp:4][major_brand:4]
    if header_bytes.len() >= 12 && &header_bytes[4..8] == b"ftyp" {
        let brand = &header_bytes[8..12];
        let hint_is_mov = filename_hint
            .map(|n| n.to_ascii_lowercase().ends_with(".mov"))
            .unwrap_or(false);
        if brand == b"qt  " || (hint_is_mov && brand == b"MSNV") {
            return Some(DetectedMediaFormat {
                kind: MediaKind::Video,
                mime: "video/quicktime",
                ext: "mov",
            });
        }
        return Some(DetectedMediaFormat {
            kind: MediaKind::Video,
            mime: "video/mp4",
            ext: "mp4",
        });
    }

    // 7. SVG (UTF-8 XML/SVG header, rendered exclusively via sandboxed <img>)
    let prefix = &header_bytes[..header_bytes.len().min(2048)];
    if let Ok(text) = std::str::from_utf8(prefix) {
        let trimmed = text.trim_start_matches('\u{feff}').trim_start();
        let lower = trimmed.to_ascii_lowercase();
        if lower.starts_with("<svg")
            || ((lower.starts_with("<?xml") || lower.starts_with("<!doctype svg"))
                && lower.contains("<svg"))
        {
            return Some(DetectedMediaFormat {
                kind: MediaKind::Image,
                mime: "image/svg+xml",
                ext: "svg",
            });
        }
    }

    None
}

fn max_bytes_for_kind(kind: &MediaKind) -> u64 {
    match kind {
        MediaKind::Video => MAX_USER_VIDEO_BYTES,
        _ => MAX_USER_IMAGE_BYTES,
    }
}

fn unsupported_format_err(lang: &str) -> String {
    match crate::models::normalize_lang(lang) {
        "zh-TW" => {
            "不支援的檔案格式，請上傳 PNG/JPG/WebP/SVG 圖片、GIF 動圖或 MP4/WebM/MOV 影片。"
        }
        "en" => {
            "Unsupported file format. Please upload PNG, JPG, WebP, SVG, GIF, MP4, WebM, or MOV."
        }
        "ja" => {
            "未対応のファイル形式です。PNG / JPG / WebP / SVG / GIF / MP4 / WebM / MOV を選択してください。"
        }
        "ko" => {
            "지원하지 않는 파일 형식입니다. PNG, JPG, WebP, SVG, GIF, MP4, WebM, MOV 파일을 업로드해 주세요."
        }
        "ru" => {
            "Неподдерживаемый формат файла. Загрузите PNG, JPG, WebP, SVG, GIF, MP4, WebM или MOV."
        }
        _ => "不支持的文件格式，请上传 PNG/JPG/WebP/SVG 图片、GIF 动图或 MP4/WebM/MOV 视频。",
    }
    .to_string()
}

fn size_limit_err(kind: &MediaKind, lang: &str) -> String {
    let limit_mb = max_bytes_for_kind(kind) / (1024 * 1024);
    match crate::models::normalize_lang(lang) {
        "zh-TW" => format!("檔案大小超出 {limit_mb} MB 上限，請壓縮後上傳。"),
        "en" => format!("File exceeds the {limit_mb} MB size limit."),
        "ja" => format!("ファイルサイズが上限（{limit_mb} MB）を超えています。"),
        "ko" => format!("파일 크기가 {limit_mb} MB 제한을 초과했습니다."),
        "ru" => format!("Размер файла превышает лимит {limit_mb} МБ."),
        _ => format!("文件体积超出 {limit_mb} MB 上限，请压缩后上传。"),
    }
}

pub fn import_user_media_from_bytes(
    storage: &StoragePaths,
    bytes: &[u8],
    filename_hint: Option<&str>,
    lang: &str,
) -> Result<MediaAsset, String> {
    if bytes.is_empty() {
        return Err(unsupported_format_err(lang));
    }
    let detected = detect_media_format(bytes, filename_hint)
        .ok_or_else(|| unsupported_format_err(lang))?;

    let size = bytes.len() as u64;
    if size > max_bytes_for_kind(&detected.kind) {
        return Err(size_limit_err(&detected.kind, lang));
    }

    let digest_hex = hex::encode(Sha256::digest(bytes));
    let short_hash = &digest_hex[..20];
    let filename = format!("{short_hash}.{}", detected.ext);
    let user_dir = storage.user_media_dir();
    let final_path = user_dir.join(&filename);

    if !final_path.exists() {
        let tmp_path = user_dir.join(format!(
            "{short_hash}.{}.tmp",
            uuid::Uuid::new_v4().simple()
        ));
        fs::write(&tmp_path, bytes).map_err(|e| e.to_string())?;
        fs::rename(&tmp_path, &final_path).map_err(|e| {
            let _ = fs::remove_file(&tmp_path);
            e.to_string()
        })?;
    }

    Ok(MediaAsset {
        id: format!("usr_{}", &digest_hex[..12]),
        kind: detected.kind,
        source: MediaSource::UserUpload,
        mime: Some(detected.mime.to_string()),
        local_rel_path: Some(format!("user/{filename}")),
        builtin_ref: None,
        poster_rel_path: None,
        sha256: Some(digest_hex),
        size_bytes: Some(size),
        width: None,
        height: None,
        loop_playback: true,
        muted: true,
    })
}

pub fn import_user_media_from_path(
    storage: &StoragePaths,
    source_path: &Path,
    lang: &str,
) -> Result<MediaAsset, String> {
    let meta = fs::metadata(source_path).map_err(|_| {
        match crate::models::normalize_lang(lang) {
            "zh-TW" => "無法讀取所選檔案。",
            "en" => "Cannot read selected file.",
            "ja" => "選択したファイルを読み込めません。",
            "ko" => "선택한 파일을 읽을 수 없습니다.",
            "ru" => "Не удалось прочитать выбранный файл.",
            _ => "无法读取所选文件。",
        }
        .to_string()
    })?;
    if !meta.is_file() {
        return Err(unsupported_format_err(lang));
    }
    // Fast pre-check against absolute ceiling (50 MB) before reading file contents
    if meta.len() == 0 || meta.len() > MAX_USER_VIDEO_BYTES {
        if meta.len() > MAX_USER_VIDEO_BYTES {
            return Err(size_limit_err(&MediaKind::Video, lang));
        }
        return Err(unsupported_format_err(lang));
    }

    let filename_hint = source_path.file_name().and_then(|n| n.to_str());
    let mut file = File::open(source_path).map_err(|e| e.to_string())?;
    let mut header_buf = vec![0u8; (meta.len() as usize).min(4096)];
    let n_head = file.read(&mut header_buf).map_err(|e| e.to_string())?;
    header_buf.truncate(n_head);

    let detected = detect_media_format(&header_buf, filename_hint)
        .ok_or_else(|| unsupported_format_err(lang))?;
    if meta.len() > max_bytes_for_kind(&detected.kind) {
        return Err(size_limit_err(&detected.kind, lang));
    }

    // Stream copy to a temp file in user_media_dir while computing SHA-256
    file.seek(SeekFrom::Start(0)).map_err(|e| e.to_string())?;
    let user_dir = storage.user_media_dir();
    let tmp_path = user_dir.join(format!("import-{}.tmp", uuid::Uuid::new_v4().simple()));
    let mut out = File::create(&tmp_path).map_err(|e| e.to_string())?;
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 64 * 1024];
    let mut total_written: u64 = 0;

    loop {
        let n = file.read(&mut buf).map_err(|e| {
            let _ = fs::remove_file(&tmp_path);
            e.to_string()
        })?;
        if n == 0 {
            break;
        }
        total_written += n as u64;
        if total_written > max_bytes_for_kind(&detected.kind) {
            let _ = fs::remove_file(&tmp_path);
            return Err(size_limit_err(&detected.kind, lang));
        }
        hasher.update(&buf[..n]);
        use std::io::Write;
        out.write_all(&buf[..n]).map_err(|e| {
            let _ = fs::remove_file(&tmp_path);
            e.to_string()
        })?;
    }
    drop(out);

    let digest_hex = hex::encode(hasher.finalize());
    let short_hash = &digest_hex[..20];
    let filename = format!("{short_hash}.{}", detected.ext);
    let final_path = user_dir.join(&filename);

    if final_path.exists() {
        let _ = fs::remove_file(&tmp_path);
    } else {
        fs::rename(&tmp_path, &final_path).map_err(|e| {
            let _ = fs::remove_file(&tmp_path);
            e.to_string()
        })?;
    }

    Ok(MediaAsset {
        id: format!("usr_{}", &digest_hex[..12]),
        kind: detected.kind,
        source: MediaSource::UserUpload,
        mime: Some(detected.mime.to_string()),
        local_rel_path: Some(format!("user/{filename}")),
        builtin_ref: None,
        poster_rel_path: None,
        sha256: Some(digest_hex),
        size_bytes: Some(total_written),
        width: None,
        height: None,
        loop_playback: true,
        muted: true,
    })
}

/// Removes unreferenced files in `media/user/` older than `min_age_secs`.
pub fn gc_orphan_user_media(storage: &StoragePaths, tasks: &[ReminderTask], min_age_secs: u64) {
    let mut referenced: HashSet<String> = HashSet::new();
    for task in tasks {
        if let Some(ref ct) = task.custom_training {
            for asset in &ct.media_assets {
                if let Some(ref rel) = asset.local_rel_path {
                    referenced.insert(rel.trim_start_matches('/').to_string());
                }
                if let Some(ref poster) = asset.poster_rel_path {
                    referenced.insert(poster.trim_start_matches('/').to_string());
                }
            }
        }
    }

    let user_dir = storage.user_media_dir();
    let Ok(entries) = fs::read_dir(&user_dir) else {
        return;
    };
    let now = SystemTime::now();

    for entry in entries.flatten() {
        let path = entry.path();
        let Some(fname) = path.file_name().and_then(|s| s.to_str()) else {
            continue;
        };
        let rel_key = format!("user/{fname}");
        if referenced.contains(&rel_key) {
            continue;
        }
        let is_old_enough = if min_age_secs == 0 && !fname.ends_with(".tmp") {
            true
        } else {
            entry
                .metadata()
                .ok()
                .and_then(|m| m.modified().ok())
                .and_then(|mtime| now.duration_since(mtime).ok())
                .map(|age| age >= Duration::from_secs(min_age_secs.max(60)))
                .unwrap_or(false)
        };
        if is_old_enough {
            let _ = fs::remove_file(path);
        }
    }
}

fn percent_decode_path(raw: &str) -> Option<String> {
    let bytes = raw.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' {
            if i + 2 >= bytes.len() {
                return None;
            }
            let hex_pair = std::str::from_utf8(&bytes[i + 1..i + 3]).ok()?;
            let val = u8::from_str_radix(hex_pair, 16).ok()?;
            out.push(val);
            i += 3;
        } else {
            out.push(bytes[i]);
            i += 1;
        }
    }
    String::from_utf8(out).ok()
}

/// Strictly resolves `user/<filename>` inside `media_root`.
/// Rejects path traversal (`..`), backslashes, null bytes, subdirectories, or symlinks escaping `media_root`.
pub fn resolve_safe_media_path(media_root: &Path, raw_uri_path: &str) -> Option<PathBuf> {
    let decoded = percent_decode_path(raw_uri_path)?;
    if decoded.contains('\\') || decoded.contains('\0') {
        return None;
    }
    let trimmed = decoded.trim_start_matches('/');
    let rel = Path::new(trimmed);
    let mut comps = rel.components();

    let bucket = match comps.next()? {
        Component::Normal(s) => s.to_str()?,
        _ => return None,
    };
    if bucket != "user" {
        return None;
    }

    let filename = match comps.next()? {
        Component::Normal(s) => s.to_str()?,
        _ => return None,
    };
    if comps.next().is_some() {
        return None;
    }
    if filename.is_empty()
        || filename.starts_with('.')
        || filename.ends_with(".tmp")
        || filename.ends_with(".part")
        || !filename
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '.' || c == '_' || c == '-')
    {
        return None;
    }

    let candidate = media_root.join(bucket).join(filename);
    let symlink_meta = fs::symlink_metadata(&candidate).ok()?;
    if symlink_meta.file_type().is_symlink() || !symlink_meta.is_file() {
        return None;
    }
    Some(candidate)
}

pub fn mime_from_extension(path: &Path) -> &'static str {
    match path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_ascii_lowercase()
        .as_str()
    {
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        "gif" => "image/gif",
        "svg" => "image/svg+xml",
        "mp4" | "m4v" => "video/mp4",
        "webm" => "video/webm",
        "mov" => "video/quicktime",
        _ => "application/octet-stream",
    }
}

/// Parses a single HTTP `Range: bytes=start-end` header against `total_len`.
/// Returns `Ok((start, end_inclusive))` or `Err(())` for unsatisfiable ranges.
fn parse_byte_range(range_hdr: &str, total_len: u64) -> Result<(u64, u64), ()> {
    if total_len == 0 {
        return Err(());
    }
    let spec = range_hdr.trim().strip_prefix("bytes=").ok_or(())?;
    // Handle first range if multi-range is sent
    let first = spec.split(',').next().ok_or(())?.trim();
    let (start_str, end_str) = first.split_once('-').ok_or(())?;

    if start_str.is_empty() {
        // Suffix range: bytes=-500
        let suffix_len: u64 = end_str.parse().map_err(|_| ())?;
        if suffix_len == 0 {
            return Err(());
        }
        let start = total_len.saturating_sub(suffix_len);
        Ok((start, total_len - 1))
    } else {
        let start: u64 = start_str.parse().map_err(|_| ())?;
        if start >= total_len {
            return Err(());
        }
        let end = if end_str.is_empty() {
            total_len - 1
        } else {
            let parsed_end: u64 = end_str.parse().map_err(|_| ())?;
            if parsed_end < start {
                return Err(());
            }
            parsed_end.min(total_len - 1)
        };
        Ok((start, end))
    }
}

fn empty_response(status: StatusCode) -> Response<Vec<u8>> {
    Response::builder()
        .status(status)
        .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
        .body(Vec::new())
        .unwrap_or_else(|_| Response::new(Vec::new()))
}

/// Serves sandboxed media files over the `dpmedia://` custom URI scheme with full HTTP `206 Partial Content`
/// support so macOS `WKWebView` and Windows `WebView2` can stream and loop `<video>` smoothly.
pub fn serve_dpmedia_http_request(
    media_root: &Path,
    req: &Request<Vec<u8>>,
) -> Response<Vec<u8>> {
    if req.method() == Method::OPTIONS {
        return Response::builder()
            .status(StatusCode::NO_CONTENT)
            .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
            .header(header::ACCESS_CONTROL_ALLOW_METHODS, "GET, HEAD, OPTIONS")
            .header(header::ACCESS_CONTROL_ALLOW_HEADERS, "Range, Content-Type")
            .body(Vec::new())
            .unwrap_or_else(|_| Response::new(Vec::new()));
    }

    if req.method() != Method::GET && req.method() != Method::HEAD {
        return empty_response(StatusCode::METHOD_NOT_ALLOWED);
    }

    let Some(file_path) = resolve_safe_media_path(media_root, req.uri().path()) else {
        return empty_response(StatusCode::NOT_FOUND);
    };

    let Ok(mut file) = File::open(&file_path) else {
        return empty_response(StatusCode::NOT_FOUND);
    };
    let Ok(meta) = file.metadata() else {
        return empty_response(StatusCode::INTERNAL_SERVER_ERROR);
    };
    let total_len = meta.len();
    let mime = mime_from_extension(&file_path);

    if let Some(range_val) = req.headers().get(header::RANGE).and_then(|v| v.to_str().ok()) {
        match parse_byte_range(range_val, total_len) {
            Ok((start, end)) => {
                let chunk_len = (end - start + 1) as usize;
                let mut body = Vec::new();
                if req.method() == Method::GET {
                    if file.seek(SeekFrom::Start(start)).is_err() {
                        return empty_response(StatusCode::INTERNAL_SERVER_ERROR);
                    }
                    body.resize(chunk_len, 0);
                    if file.read_exact(&mut body).is_err() {
                        return empty_response(StatusCode::INTERNAL_SERVER_ERROR);
                    }
                }
                return Response::builder()
                    .status(StatusCode::PARTIAL_CONTENT)
                    .header(header::CONTENT_TYPE, mime)
                    .header(header::ACCEPT_RANGES, "bytes")
                    .header(
                        header::CONTENT_RANGE,
                        format!("bytes {start}-{end}/{total_len}"),
                    )
                    .header(header::CONTENT_LENGTH, chunk_len.to_string())
                    .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
                    .header(header::CACHE_CONTROL, "public, max-age=31536000, immutable")
                    .body(body)
                    .unwrap_or_else(|_| empty_response(StatusCode::INTERNAL_SERVER_ERROR));
            }
            Err(()) => {
                return Response::builder()
                    .status(StatusCode::RANGE_NOT_SATISFIABLE)
                    .header(header::CONTENT_RANGE, format!("bytes */{total_len}"))
                    .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
                    .body(Vec::new())
                    .unwrap_or_else(|_| empty_response(StatusCode::RANGE_NOT_SATISFIABLE));
            }
        }
    }

    let mut body = Vec::new();
    if req.method() == Method::GET && file.read_to_end(&mut body).is_err() {
        return empty_response(StatusCode::INTERNAL_SERVER_ERROR);
    }

    Response::builder()
        .status(StatusCode::OK)
        .header(header::CONTENT_TYPE, mime)
        .header(header::ACCEPT_RANGES, "bytes")
        .header(header::CONTENT_LENGTH, total_len.to_string())
        .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
        .header(header::CACHE_CONTROL, "public, max-age=31536000, immutable")
        .body(body)
        .unwrap_or_else(|_| empty_response(StatusCode::INTERNAL_SERVER_ERROR))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::{CustomTrainingMode, CustomTrainingSpec, TaskKind, TriggerConfig};

    #[test]
    fn magic_bytes_accurately_classify_images_animations_videos_and_reject_spoofed_binaries() {
        // Static PNG vs Animated APNG
        let png = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01IDAT";
        let apng = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDRacTL\x00\x00IDAT";
        assert_eq!(detect_media_format(png, None).unwrap().kind, MediaKind::Image);
        assert_eq!(
            detect_media_format(apng, None).unwrap().kind,
            MediaKind::AnimatedImage
        );

        // GIF
        assert_eq!(
            detect_media_format(b"GIF89a\x01\x00", None).unwrap().kind,
            MediaKind::AnimatedImage
        );

        // Static WebP vs Animated WebP (VP8X animation bit 0x02 at byte 20)
        let static_webp = b"RIFF\x24\x00\x00\x00WEBPVP8X\x0a\x00\x00\x00\x00\x00\x00\x00";
        let anim_webp = b"RIFF\x24\x00\x00\x00WEBPVP8X\x0a\x00\x00\x00\x02\x00\x00\x00";
        assert_eq!(
            detect_media_format(static_webp, None).unwrap().kind,
            MediaKind::Image
        );
        assert_eq!(
            detect_media_format(anim_webp, None).unwrap().kind,
            MediaKind::AnimatedImage
        );

        // MP4, MOV, WebM
        let mp4 = b"\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00";
        let mov = b"\x00\x00\x00\x14ftypqt  \x20\x05\x03\x00";
        let webm = b"\x1A\x45\xDF\xA3\x9F\x42\x86\x81";
        assert_eq!(detect_media_format(mp4, None).unwrap().ext, "mp4");
        assert_eq!(detect_media_format(mov, None).unwrap().ext, "mov");
        assert_eq!(detect_media_format(webm, None).unwrap().ext, "webm");

        // SVG
        let svg = br#"<?xml version="1.0"?><svg viewBox="0 0 10 10"></svg>"#;
        assert_eq!(detect_media_format(svg, Some("icon.svg")).unwrap().ext, "svg");

        // Spoofed executable disguised as .png -> rejected!
        let fake_exe = b"MZ\x90\x00\x03\x00\x00\x00";
        assert!(detect_media_format(fake_exe, Some("demo.png")).is_none());
    }

    #[test]
    fn dpmedia_protocol_blocks_traversal_and_serves_206_byte_ranges() {
        let dir = std::env::temp_dir().join(format!("dp-media-test-{}", uuid::Uuid::new_v4()));
        let storage = StoragePaths::new(dir.clone());
        // Create file outside media/ to attempt traversal
        fs::write(storage.settings_file(), b"SENSITIVE_SETTINGS").unwrap();

        let fake_mp4 = b"\x00\x00\x00\x18ftypisom0123456789ABCDEF";
        let asset =
            import_user_media_from_bytes(&storage, fake_mp4, Some("clip.mp4"), "zh-CN").unwrap();
        let rel = asset.local_rel_path.clone().unwrap();

        let media_root = storage.media_dir();

        // Traversal attempts must all return None
        assert!(resolve_safe_media_path(&media_root, "/../settings.json").is_none());
        assert!(resolve_safe_media_path(&media_root, "/user%2F..%2F..%2Fsettings.json").is_none());
        assert!(resolve_safe_media_path(&media_root, "/other/file.mp4").is_none());

        // Percent-encoded convertFileSrc path ("/user%2F<hash>.mp4") resolves cleanly
        let encoded_uri = format!("dpmedia://localhost/{}", rel.replace('/', "%2F"));
        let full_req = Request::builder()
            .method(Method::GET)
            .uri(&encoded_uri)
            .body(Vec::new())
            .unwrap();
        let full_res = serve_dpmedia_http_request(&media_root, &full_req);
        assert_eq!(full_res.status(), StatusCode::OK);
        assert_eq!(full_res.body().as_slice(), fake_mp4);

        // Partial Content Range request (e.g. WebKit <video> probing bytes 4..11)
        let range_req = Request::builder()
            .method(Method::GET)
            .uri(&encoded_uri)
            .header(header::RANGE, "bytes=4-11")
            .body(Vec::new())
            .unwrap();
        let range_res = serve_dpmedia_http_request(&media_root, &range_req);
        assert_eq!(range_res.status(), StatusCode::PARTIAL_CONTENT);
        assert_eq!(range_res.body().as_slice(), b"ftypisom");
        assert_eq!(
            range_res
                .headers()
                .get(header::CONTENT_RANGE)
                .unwrap()
                .to_str()
                .unwrap(),
            format!("bytes 4-11/{}", fake_mp4.len())
        );

        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn orphan_gc_preserves_referenced_media_and_prunes_unreferenced() {
        let dir = std::env::temp_dir().join(format!("dp-gc-test-{}", uuid::Uuid::new_v4()));
        let storage = StoragePaths::new(dir.clone());

        let kept = import_user_media_from_bytes(&storage, b"GIF89a_KEPT", None, "en").unwrap();
        let orphan = import_user_media_from_bytes(&storage, b"GIF89a_DROP", None, "en").unwrap();

        let task = ReminderTask {
            id: "custom-1".to_string(),
            builtin: false,
            kind: TaskKind::Custom,
            title: "Stretch".to_string(),
            subtitle: String::new(),
            icon: "bell".to_string(),
            enabled: true,
            trigger: TriggerConfig::Interval {
                every_minutes: 30,
                reset_on_idle: true,
            },
            popup_intensity: "hud".to_string(),
            sound: "drop".to_string(),
            selected_mode_id: None,
            custom_workout: None,
            water_ml_step: None,
            custom_training: Some(CustomTrainingSpec {
                mode: CustomTrainingMode::DisplayOnly,
                media_assets: vec![kept.clone()],
                cycles: 1,
                phases: vec![],
            }),
            daily_goal: None,
        };

        gc_orphan_user_media(&storage, &[task], 0);

        let media_root = storage.media_dir();
        assert!(resolve_safe_media_path(&media_root, kept.local_rel_path.as_ref().unwrap()).is_some());
        assert!(resolve_safe_media_path(&media_root, orphan.local_rel_path.as_ref().unwrap()).is_none());

        let _ = fs::remove_dir_all(dir);
    }
}
