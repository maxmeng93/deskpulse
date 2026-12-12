use crate::models::{default_license_api_url, AppSettings, LicenseView, PersistedLicense};
use hmac::{Hmac, Mac};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
#[cfg(target_os = "macos")]
use std::process::Command;
use std::sync::OnceLock;

type HmacSha256 = Hmac<Sha256>;

const APP_LICENSE_SALT: &str = "DeskPulse::ProLicense::v1::ed94a7c2";
const DEVICE_FP_SALT: &str = "DeskPulse::DeviceFp::v1::8c41b9e0";
pub const DESKPULSE_PROJECT_CODE: &str = "deskpulse";
pub const FREE_PRO_TRIAL_LIMIT: u32 = 3;
pub const MAX_LICENSE_DEVICES: u32 = 3;
pub const ALLOW_DEV_SANDBOX: bool = cfg!(any(debug_assertions, test));

static HARDWARE_FINGERPRINT: OnceLock<String> = OnceLock::new();
static DEVICE_DISPLAY_NAME: OnceLock<String> = OnceLock::new();

pub fn get_device_name() -> String {
    DEVICE_DISPLAY_NAME
        .get_or_init(|| {
            #[cfg(target_os = "macos")]
            {
                if let Ok(out) = Command::new("scutil").arg("--get").arg("ComputerName").output() {
                    let s = String::from_utf8_lossy(&out.stdout).trim().to_string();
                    if !s.is_empty() {
                        return s;
                    }
                }
            }
            std::env::var("COMPUTERNAME")
                .or_else(|_| std::env::var("HOSTNAME"))
                .unwrap_or_else(|_| "DeskPulse Desktop".to_string())
        })
        .clone()
}

pub fn get_hardware_fingerprint() -> String {
    HARDWARE_FINGERPRINT
        .get_or_init(|| {
            #[cfg(target_os = "macos")]
            {
                if let Ok(out) = Command::new("ioreg")
                    .args(["-rd1", "-c", "IOPlatformExpertDevice"])
                    .output()
                {
                    let text = String::from_utf8_lossy(&out.stdout);
                    for line in text.lines() {
                        if line.contains("IOPlatformUUID") {
                            if let Some(uuid_part) = line.split('"').nth(3) {
                                if !uuid_part.is_empty() {
                                    return uuid_part.trim().to_string();
                                }
                            }
                        }
                    }
                }
            }

            #[cfg(target_os = "windows")]
            {
                if let Some(guid) = read_windows_machine_guid() {
                    return guid;
                }
            }

            format!("fallback-host-{}", get_device_name())
        })
        .clone()
}

#[cfg(target_os = "windows")]
fn read_windows_machine_guid() -> Option<String> {
    use windows_sys::Win32::Foundation::ERROR_SUCCESS;
    use windows_sys::Win32::System::Registry::{
        RegGetValueW, HKEY_LOCAL_MACHINE, RRF_RT_REG_SZ, RRF_SUBKEY_WOW6464KEY,
    };

    let subkey: Vec<u16> = "SOFTWARE\\Microsoft\\Cryptography\0".encode_utf16().collect();
    let value: Vec<u16> = "MachineGuid\0".encode_utf16().collect();
    let mut buf = [0u16; 128];
    let mut byte_len = (buf.len() * std::mem::size_of::<u16>()) as u32;

    let status = unsafe {
        RegGetValueW(
            HKEY_LOCAL_MACHINE,
            subkey.as_ptr(),
            value.as_ptr(),
            RRF_RT_REG_SZ | RRF_SUBKEY_WOW6464KEY,
            std::ptr::null_mut(),
            buf.as_mut_ptr() as *mut core::ffi::c_void,
            &mut byte_len,
        )
    };
    if status != ERROR_SUCCESS || byte_len < 2 {
        return None;
    }
    let u16_len = (byte_len as usize / 2).min(buf.len());
    let raw = String::from_utf16_lossy(&buf[..u16_len]);
    let cleaned = raw.trim_end_matches('\0').trim().to_string();
    if cleaned.is_empty() {
        None
    } else {
        Some(cleaned)
    }
}

pub fn compute_signature_mac(
    hw_fp: &str,
    license_key: &str,
    instance_id: &str,
    email: &str,
    activated_at: &str,
) -> String {
    let secret = format!("{APP_LICENSE_SALT}:{hw_fp}");
    let mut mac = HmacSha256::new_from_slice(secret.as_bytes()).expect("HMAC accepts any key size");
    let payload = format!("{license_key}|{instance_id}|{email}|{activated_at}");
    mac.update(payload.as_bytes());
    hex::encode(mac.finalize().into_bytes())
}

pub fn is_sandbox_instance(instance_id: &str) -> bool {
    instance_id.starts_with("lki_sandbox_")
}

pub fn verify_persisted_license(lic: &PersistedLicense, hw_fp: &str) -> bool {
    verify_persisted_license_with_policy(lic, hw_fp, ALLOW_DEV_SANDBOX)
}

pub fn verify_persisted_license_with_policy(
    lic: &PersistedLicense,
    hw_fp: &str,
    allow_dev_sandbox: bool,
) -> bool {
    if !lic.is_pro {
        return false;
    }
    let (Some(key), Some(inst), Some(at), Some(sig)) = (
        lic.license_key.as_deref(),
        lic.instance_id.as_deref(),
        lic.activated_at.as_deref(),
        lic.signature_mac.as_deref(),
    ) else {
        return false;
    };
    if is_sandbox_instance(inst) && !allow_dev_sandbox {
        return false;
    }
    let email = lic.customer_email.as_deref().unwrap_or("");
    let expected = compute_signature_mac(hw_fp, key, inst, email, at);
    expected == sig
}

pub fn mask_license_key(raw: &str) -> String {
    let trimmed = raw.trim();
    if trimmed.len() <= 8 {
        return "****-****".to_string();
    }
    let prefix = &trimmed[..4];
    let suffix = &trimmed[trimmed.len() - 4..];
    format!("{prefix}••••••{suffix}")
}

pub fn to_license_view(lic: &PersistedLicense) -> LicenseView {
    let hw = get_hardware_fingerprint();
    let valid_pro = verify_persisted_license(lic, &hw);
    let remaining = FREE_PRO_TRIAL_LIMIT.saturating_sub(lic.free_pro_trials_used);
    LicenseView {
        is_pro: valid_pro,
        license_key_masked: if valid_pro {
            lic.license_key.as_deref().map(mask_license_key)
        } else {
            None
        },
        instance_id: if valid_pro {
            lic.instance_id.clone()
        } else {
            None
        },
        customer_email: if valid_pro {
            lic.customer_email.clone()
        } else {
            None
        },
        device_name: get_device_name(),
        activated_at: if valid_pro {
            lic.activated_at.clone()
        } else {
            None
        },
        last_validated_at: if valid_pro {
            lic.last_validated_at.clone()
        } else {
            None
        },
        free_pro_trials_remaining: remaining,
        max_devices: MAX_LICENSE_DEVICES,
    }
}

pub fn compute_device_fingerprint_digest(hw_fp: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(format!("{DEVICE_FP_SALT}:{hw_fp}").as_bytes());
    hex::encode(hasher.finalize())
}

pub fn resolve_license_api_base(configured: &str) -> String {
    #[cfg(not(any(debug_assertions, test)))]
    {
        let _ = configured;
        default_license_api_url()
    }
    #[cfg(any(debug_assertions, test))]
    {
        let trimmed = configured.trim().trim_end_matches('/');
        if trimmed.is_empty() || trimmed.contains("dodopayments.com") {
            default_license_api_url()
        } else {
            trimmed.to_string()
        }
    }
}

#[derive(Debug, Serialize)]
struct LicenseActivateReq<'a> {
    project_code: &'a str,
    license_key: &'a str,
    name: &'a str,
    device_fingerprint: &'a str,
}

#[derive(Debug, Deserialize)]
struct LicenseCustomer {
    email: Option<String>,
}

#[derive(Debug, Deserialize)]
struct LicenseActivateResp {
    id: String,
    project_code: Option<String>,
    customer: Option<LicenseCustomer>,
}

#[derive(Debug, Serialize)]
struct LicenseInstanceReq<'a> {
    project_code: &'a str,
    license_key: &'a str,
    license_key_instance_id: &'a str,
}

#[derive(Debug, Deserialize)]
struct LicenseValidateResp {
    valid: bool,
    project_code: Option<String>,
}

/// Activates a license key on this machine (supports sandbox `TEST-PRO-*` keys in debug/test builds
/// and DeskPulse self-hosted `/api/licenses/activate` endpoint with 3-device enforcement in production).
pub async fn activate_license_remote(
    raw_key: &str,
    email_hint: Option<String>,
    settings: &AppSettings,
    existing_trials_used: u32,
) -> Result<PersistedLicense, String> {
    let en = settings.language == "en";
    let key = raw_key.trim();
    if key.len() < 8 {
        return Err(if en {
            "Invalid license key.".to_string()
        } else {
            "激活码无效。".to_string()
        });
    }

    let device_name = get_device_name();
    let now_iso = chrono::Local::now().to_rfc3339();
    let hw_fp = get_hardware_fingerprint();

    // Developer/test sandbox keys are strictly compiled out of production release binaries.
    #[cfg(any(debug_assertions, test))]
    {
        let upper = key.to_uppercase();
        if upper.starts_with("TEST-PRO-") || upper == "DP-PRO-2026-VIP" {
            let inst_id = format!("lki_sandbox_{}", &uuid::Uuid::new_v4().to_string()[..8]);
            let email = email_hint
                .clone()
                .filter(|s| !s.trim().is_empty())
                .unwrap_or_else(|| "sandbox@deskpulse.local".to_string());
            let sig = compute_signature_mac(&hw_fp, key, &inst_id, &email, &now_iso);
            return Ok(PersistedLicense {
                is_pro: true,
                license_key: Some(key.to_string()),
                instance_id: Some(inst_id),
                customer_email: Some(email),
                device_name,
                activated_at: Some(now_iso.clone()),
                last_validated_at: Some(now_iso),
                signature_mac: Some(sig),
                free_pro_trials_used: existing_trials_used,
            });
        }
    }

    let base_url = resolve_license_api_base(&settings.license_api_url);
    let url = format!("{base_url}/api/licenses/activate");
    let fp_digest = compute_device_fingerprint_digest(&hw_fp);
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(12))
        .build()
        .map_err(|e| {
            if en {
                format!("Network client error: {e}")
            } else {
                format!("网络初始化失败：{e}")
            }
        })?;

    let resp = client
        .post(&url)
        .json(&LicenseActivateReq {
            project_code: DESKPULSE_PROJECT_CODE,
            license_key: key,
            name: &device_name,
            device_fingerprint: &fp_digest,
        })
        .send()
        .await
        .map_err(|e| {
            if en {
                format!("License service unreachable: {e}")
            } else {
                format!("授权服务连接失败：{e}")
            }
        })?;

    let status = resp.status();
    if !status.is_success() {
        let detail = resp.text().await.unwrap_or_default();
        if status.as_u16() == 400 || status.as_u16() == 422 {
            return Err(if en {
                "Invalid key or 3-device limit reached.".to_string()
            } else {
                "激活码无效或已达 3 台设备上限。".to_string()
            });
        }
        return Err(if en {
            format!("Activation failed ({status}): {detail}")
        } else {
            format!("激活未通过 ({status})：{detail}")
        });
    }

    let body: LicenseActivateResp = resp.json().await.map_err(|e| {
        if en {
            format!("Invalid license response: {e}")
        } else {
            format!("授权响应异常：{e}")
        }
    })?;

    if let Some(returned_proj) = body.project_code.as_deref() {
        if !returned_proj.eq_ignore_ascii_case(DESKPULSE_PROJECT_CODE) {
            return Err(if en {
                "License key does not match DeskPulse.".to_string()
            } else {
                "激活码与当前应用不匹配。".to_string()
            });
        }
    }

    let email = body
        .customer
        .and_then(|c| c.email)
        .or(email_hint)
        .unwrap_or_default();

    let sig = compute_signature_mac(&hw_fp, key, &body.id, &email, &now_iso);

    Ok(PersistedLicense {
        is_pro: true,
        license_key: Some(key.to_string()),
        instance_id: Some(body.id),
        customer_email: if email.is_empty() { None } else { Some(email) },
        device_name,
        activated_at: Some(now_iso.clone()),
        last_validated_at: Some(now_iso),
        signature_mac: Some(sig),
        free_pro_trials_used: existing_trials_used,
    })
}

/// Deactivates the current machine instance to free up 1 of the 3 device slots.
pub async fn deactivate_license_remote(
    current: &PersistedLicense,
    settings: &AppSettings,
) -> Result<PersistedLicense, String> {
    let en = settings.language == "en";
    if let (Some(key), Some(inst_id)) = (
        current.license_key.as_deref(),
        current.instance_id.as_deref(),
    ) {
        if !(ALLOW_DEV_SANDBOX && is_sandbox_instance(inst_id)) {
            let base_url = resolve_license_api_base(&settings.license_api_url);
            let url = format!("{base_url}/api/licenses/deactivate");
            let client = reqwest::Client::builder()
                .timeout(std::time::Duration::from_secs(10))
                .build()
                .map_err(|e| e.to_string())?;

            let resp = client
                .post(&url)
                .json(&LicenseInstanceReq {
                    project_code: DESKPULSE_PROJECT_CODE,
                    license_key: key,
                    license_key_instance_id: inst_id,
                })
                .send()
                .await
                .map_err(|e| {
                    if en {
                        format!("Deactivation failed: {e}")
                    } else {
                        format!("解绑连接失败：{e}")
                    }
                })?;

            if !resp.status().is_success() && resp.status().as_u16() != 404 {
                return Err(if en {
                    format!("Remote deactivation failed ({})", resp.status())
                } else {
                    format!("远程解绑失败 ({})", resp.status())
                });
            }
        }
    }

    Ok(PersistedLicense {
        is_pro: false,
        license_key: None,
        instance_id: None,
        customer_email: None,
        device_name: get_device_name(),
        activated_at: None,
        last_validated_at: None,
        signature_mac: None,
        free_pro_trials_used: current.free_pro_trials_used,
    })
}

/// Silent periodic check (never locks out offline users; only revokes if server explicitly returns valid=false).
pub async fn silent_validate_if_due(
    current: &PersistedLicense,
    settings: &AppSettings,
) -> Option<PersistedLicense> {
    let hw = get_hardware_fingerprint();
    if !verify_persisted_license(current, &hw) {
        return None;
    }
    let (Some(key), Some(inst_id)) = (
        current.license_key.as_deref(),
        current.instance_id.as_deref(),
    ) else {
        return None;
    };
    if ALLOW_DEV_SANDBOX && is_sandbox_instance(inst_id) {
        return None;
    }

    if let Some(last_str) = current.last_validated_at.as_deref() {
        if let Ok(last_dt) = chrono::DateTime::parse_from_rfc3339(last_str) {
            let age = chrono::Local::now().signed_duration_since(last_dt);
            if age.num_days() < 7 {
                return None;
            }
        }
    }

    let base_url = resolve_license_api_base(&settings.license_api_url);
    let url = format!("{base_url}/api/licenses/validate");
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(8))
        .build()
        .ok()?;
    let resp = client
        .post(&url)
        .json(&LicenseInstanceReq {
            project_code: DESKPULSE_PROJECT_CODE,
            license_key: key,
            license_key_instance_id: inst_id,
        })
        .send()
        .await
        .ok()?;

    if !resp.status().is_success() {
        return None;
    }
    let parsed: LicenseValidateResp = resp.json().await.ok()?;
    let project_ok = parsed
        .project_code
        .as_deref()
        .map(|p| p.eq_ignore_ascii_case(DESKPULSE_PROJECT_CODE))
        .unwrap_or(true);
    if parsed.valid && project_ok {
        let mut updated = current.clone();
        updated.last_validated_at = Some(chrono::Local::now().to_rfc3339());
        Some(updated)
    } else {
        Some(PersistedLicense {
            is_pro: false,
            license_key: None,
            instance_id: None,
            customer_email: None,
            device_name: get_device_name(),
            activated_at: None,
            last_validated_at: None,
            signature_mac: None,
            free_pro_trials_used: current.free_pro_trials_used,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hmac_binds_license_to_hardware_fingerprint() {
        let key = "TEST-PRO-8888-9999";
        let inst = "lki_sandbox_1234";
        let email = "user@example.com";
        let now = "2026-12-05T16:00:00+08:00";
        let sig = compute_signature_mac("mac-uuid-aaa", key, inst, email, now);

        let lic = PersistedLicense {
            is_pro: true,
            license_key: Some(key.to_string()),
            instance_id: Some(inst.to_string()),
            customer_email: Some(email.to_string()),
            device_name: "My Mac".to_string(),
            activated_at: Some(now.to_string()),
            last_validated_at: Some(now.to_string()),
            signature_mac: Some(sig),
            free_pro_trials_used: 1,
        };

        assert!(verify_persisted_license(&lic, "mac-uuid-aaa"));
        // Copying license.json to a different machine fails verification
        assert!(!verify_persisted_license(&lic, "mac-uuid-bbb"));
    }

    #[test]
    fn masks_license_key_cleanly() {
        assert_eq!(mask_license_key("7b3bc538-6256-4f05-99ab"), "7b3b••••••99ab");
    }

    #[test]
    fn production_policy_rejects_sandbox_license_instances() {
        let now = "2026-12-07T16:00:00+08:00";
        let email = "user@example.com";

        let sandbox_sig =
            compute_signature_mac("mac-uuid-aaa", "TEST-PRO-1111", "lki_sandbox_abcd", email, now);
        let sandbox_lic = PersistedLicense {
            is_pro: true,
            license_key: Some("TEST-PRO-1111".to_string()),
            instance_id: Some("lki_sandbox_abcd".to_string()),
            customer_email: Some(email.to_string()),
            device_name: "Mac".to_string(),
            activated_at: Some(now.to_string()),
            last_validated_at: Some(now.to_string()),
            signature_mac: Some(sandbox_sig),
            free_pro_trials_used: 0,
        };

        // Allowed in dev/test policy, strictly rejected under production release policy (allow_dev_sandbox = false)
        assert!(verify_persisted_license_with_policy(&sandbox_lic, "mac-uuid-aaa", true));
        assert!(!verify_persisted_license_with_policy(&sandbox_lic, "mac-uuid-aaa", false));

        let live_sig =
            compute_signature_mac("mac-uuid-aaa", "7b3bc538-6256-4f05-99ab", "lki_live_9876", email, now);
        let live_lic = PersistedLicense {
            is_pro: true,
            license_key: Some("7b3bc538-6256-4f05-99ab".to_string()),
            instance_id: Some("lki_live_9876".to_string()),
            customer_email: Some(email.to_string()),
            device_name: "Mac".to_string(),
            activated_at: Some(now.to_string()),
            last_validated_at: Some(now.to_string()),
            signature_mac: Some(live_sig),
            free_pro_trials_used: 0,
        };
        assert!(verify_persisted_license_with_policy(&live_lic, "mac-uuid-aaa", false));
    }

    #[test]
    fn device_fingerprint_digest_is_salted_and_license_api_base_normalizes_cleanly() {
        let fp1 = compute_device_fingerprint_digest("IO-UUID-123456");
        let fp2 = compute_device_fingerprint_digest("IO-UUID-123456");
        let fp3 = compute_device_fingerprint_digest("IO-UUID-999999");
        assert_eq!(fp1, fp2);
        assert_ne!(fp1, fp3);
        assert_eq!(fp1.len(), 64);
        assert!(!fp1.contains("IO-UUID-123456"));

        assert_eq!(resolve_license_api_base(""), "https://api.maxmeng.top");
        assert_eq!(
            resolve_license_api_base("https://live.dodopayments.com"),
            "https://api.maxmeng.top"
        );
        assert_eq!(
            resolve_license_api_base("http://localhost:3000/"),
            "http://localhost:3000"
        );
    }
}
