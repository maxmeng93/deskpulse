use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter};
use tauri_plugin_updater::UpdaterExt;

pub const PRIMARY_R2_UPDATE_ENDPOINT: &str =
    "https://r2.maxmeng.top/deskpulse/latest.json";
pub const GITHUB_FALLBACK_ENDPOINT: &str =
    "https://github.com/maxmeng93/deskpulse/releases/latest/download/latest.json";

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateCheckInfo {
    pub current_version: String,
    pub update_available: bool,
    pub latest_version: Option<String>,
    pub release_notes: Option<String>,
    pub published_at: Option<String>,
    pub checked_at: String,
    pub error_hint: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateProgressEvent {
    pub phase: String, // "downloading" | "installing" | "ready_to_restart"
    pub downloaded_bytes: u64,
    pub total_bytes: Option<u64>,
    pub percent: Option<u8>,
}

fn build_configured_updater(
    app: &AppHandle,
    mirror_override: Option<String>,
) -> Result<tauri_plugin_updater::Updater, String> {
    let mut builder = app.updater_builder();

    if let Some(mirror) = mirror_override
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
    {
        if let Ok(primary_url) = url::Url::parse(&mirror) {
            let mut endpoints = vec![primary_url];
            for fb in [PRIMARY_R2_UPDATE_ENDPOINT, GITHUB_FALLBACK_ENDPOINT] {
                if let Ok(fallback_url) = url::Url::parse(fb) {
                    if !endpoints.contains(&fallback_url) {
                        endpoints.push(fallback_url);
                    }
                }
            }
            builder = builder.endpoints(endpoints).map_err(|e| e.to_string())?;
        } else {
            return Err("自定义更新镜像 URL 格式不正确，请以 https:// 开头".to_string());
        }
    }

    builder.build().map_err(|e| e.to_string())
}

fn friendly_update_error(raw: &str) -> String {
    let lower = raw.to_lowercase();
    if lower.contains("404") || lower.contains("not found") || lower.contains("release") && lower.contains("valid") {
        "R2 / GitHub 更新源尚未上传首个正式版本的 latest.json（发版执行 pnpm release:r2 后即可在线升级）".to_string()
    } else if lower.contains("timed out") || lower.contains("connect") || lower.contains("dns") {
        "连接更新服务器超时，请检查网络后重试".to_string()
    } else {
        format!("检查更新暂不可用：{raw}")
    }
}

pub async fn check_remote_update(
    app: &AppHandle,
    mirror_override: Option<String>,
) -> UpdateCheckInfo {
    let current_version = app.package_info().version.to_string();
    let checked_at = chrono::Local::now().format("%H:%M:%S").to_string();

    let updater = match build_configured_updater(app, mirror_override) {
        Ok(u) => u,
        Err(err) => {
            return UpdateCheckInfo {
                current_version,
                update_available: false,
                latest_version: None,
                release_notes: None,
                published_at: None,
                checked_at,
                error_hint: Some(err),
            };
        }
    };

    match updater.check().await {
        Ok(Some(update)) => UpdateCheckInfo {
            current_version,
            update_available: true,
            latest_version: Some(update.version.clone()),
            release_notes: update.body.clone(),
            published_at: update.date.map(|d| d.date().to_string()),
            checked_at,
            error_hint: None,
        },
        Ok(None) => UpdateCheckInfo {
            current_version,
            update_available: false,
            latest_version: None,
            release_notes: None,
            published_at: None,
            checked_at,
            error_hint: None,
        },
        Err(err) => UpdateCheckInfo {
            current_version,
            update_available: false,
            latest_version: None,
            release_notes: None,
            published_at: None,
            checked_at,
            error_hint: Some(friendly_update_error(&err.to_string())),
        },
    }
}

pub async fn download_and_install_remote_update(
    app: &AppHandle,
    mirror_override: Option<String>,
) -> Result<String, String> {
    let updater = build_configured_updater(app, mirror_override)?;
    let Some(update) = updater
        .check()
        .await
        .map_err(|e| friendly_update_error(&e.to_string()))?
    else {
        return Err("当前已经是最新版本，无需下载更新".to_string());
    };

    let target_ver = update.version.clone();
    let app_for_chunk = app.clone();
    let app_for_finish = app.clone();
    let mut downloaded: u64 = 0;

    update
        .download_and_install(
            move |chunk_len, total_opt| {
                downloaded += chunk_len as u64;
                let pct = total_opt
                    .filter(|t| *t > 0)
                    .map(|t| ((downloaded as f64 / t as f64) * 100.0).round().min(100.0) as u8);
                let _ = app_for_chunk.emit(
                    "updater-progress",
                    UpdateProgressEvent {
                        phase: "downloading".to_string(),
                        downloaded_bytes: downloaded,
                        total_bytes: total_opt,
                        percent: pct,
                    },
                );
            },
            move || {
                let _ = app_for_finish.emit(
                    "updater-progress",
                    UpdateProgressEvent {
                        phase: "installing".to_string(),
                        downloaded_bytes: downloaded,
                        total_bytes: Some(downloaded),
                        percent: Some(100),
                    },
                );
            },
        )
        .await
        .map_err(|e| format!("下载或验证更新包签名失败：{e}"))?;

    let _ = app.emit(
        "updater-progress",
        UpdateProgressEvent {
            phase: "ready_to_restart".to_string(),
            downloaded_bytes: downloaded,
            total_bytes: Some(downloaded),
            percent: Some(100),
        },
    );

    Ok(target_ver)
}
