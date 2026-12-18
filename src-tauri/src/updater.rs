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
    lang: &str,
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
            return Err(match crate::models::normalize_lang(lang) {
                "zh-TW" => "更新鏡像位址格式無效（需以 https:// 開頭）。",
                "en" => "Invalid mirror URL (must start with https://).",
                "ja" => "ミラーURLの形式が無効です（https:// で始まる必要があります）。",
                "ko" => "유효하지 않은 미러 URL입니다(https://로 시작해야 합니다).",
                "ru" => "Некорректный URL зеркала (должен начинаться с https://).",
                _ => "更新镜像地址格式无效（需以 https:// 开头）。",
            }
            .to_string());
        }
    }

    builder.build().map_err(|e| e.to_string())
}

fn friendly_update_error(raw: &str, lang: &str) -> String {
    let lower = raw.to_lowercase();
    let norm = crate::models::normalize_lang(lang);
    if lower.contains("404") || lower.contains("not found") || lower.contains("release") && lower.contains("valid") {
        match norm {
            "zh-TW" => "暫未取得遠端更新清單。".to_string(),
            "en" => "Update manifest unavailable.".to_string(),
            "ja" => "更新マニフェストを取得できません。".to_string(),
            "ko" => "업데이트 매니페스트를 가져올 수 없습니다.".to_string(),
            "ru" => "Манифест обновлений недоступен.".to_string(),
            _ => "暂未获取到远端更新清单。".to_string(),
        }
    } else if lower.contains("timed out") || lower.contains("connect") || lower.contains("dns") {
        match norm {
            "zh-TW" => "連線更新來源逾時。".to_string(),
            "en" => "Update server timed out.".to_string(),
            "ja" => "更新サーバーへの接続がタイムアウトしました。".to_string(),
            "ko" => "업데이트 서버 연결 시간이 초과되었습니다.".to_string(),
            "ru" => "Превышено время ожидания сервера обновлений.".to_string(),
            _ => "连接更新源超时。".to_string(),
        }
    } else {
        match norm {
            "zh-TW" => format!("檢查更新失敗：{raw}"),
            "en" => format!("Update check failed: {raw}"),
            "ja" => format!("更新の確認に失敗しました: {raw}"),
            "ko" => format!("업데이트 확인 실패: {raw}"),
            "ru" => format!("Ошибка проверки обновлений: {raw}"),
            _ => format!("检查更新失败：{raw}"),
        }
    }
}

pub async fn check_remote_update(
    app: &AppHandle,
    mirror_override: Option<String>,
    lang: &str,
) -> UpdateCheckInfo {
    let current_version = app.package_info().version.to_string();
    let checked_at = chrono::Local::now().format("%H:%M:%S").to_string();

    let updater = match build_configured_updater(app, mirror_override, lang) {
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
            error_hint: Some(friendly_update_error(&err.to_string(), lang)),
        },
    }
}

pub async fn download_and_install_remote_update(
    app: &AppHandle,
    mirror_override: Option<String>,
    lang: &str,
) -> Result<String, String> {
    let updater = build_configured_updater(app, mirror_override, lang)?;
    let Some(update) = updater
        .check()
        .await
        .map_err(|e| friendly_update_error(&e.to_string(), lang))?
    else {
        return Err(match crate::models::normalize_lang(lang) {
            "zh-TW" => "目前已是最新版本。",
            "en" => "Already up to date.",
            "ja" => "すでに最新のバージョンです。",
            "ko" => "이미 최신 버전입니다.",
            "ru" => "Установлена актуальная версия.",
            _ => "当前已是最新版本。",
        }
        .to_string());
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
        .map_err(|e| match crate::models::normalize_lang(lang) {
            "zh-TW" => format!("更新套件驗證失敗：{e}"),
            "en" => format!("Package verification failed: {e}"),
            "ja" => format!("更新パッケージの検証に失敗しました: {e}"),
            "ko" => format!("업데이트 패키지 검증 실패: {e}"),
            "ru" => format!("Ошибка проверки пакета обновления: {e}"),
            _ => format!("更新包校验失败：{e}"),
        })?;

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
