#!/usr/bin/env node
/**
 * 轻刻 DeskPulse — Cloudflare R2 一键发版与 OTA 热更新清单同步脚本
 *
 * 功能：
 * 1. 自动扫描 src-tauri/target 下构建好的安装包 (.dmg / .exe) 与热更新签名包 (.app.tar.gz + .sig / .exe + .sig)
 * 2. 通过 https://cf-worker.maxmeng93.workers.dev/upload-file 上传至 R2 (r2.maxmeng.top)
 * 3. 自动更新固定最新下载链接（方便挂在官网与 Dodo Payments 发货页，后续发新版无需改链接）：
 *    - macOS 最新安装包: https://r2.maxmeng.top/deskpulse/download/DeskPulse-macOS.dmg
 *    - Windows 最新安装包: https://r2.maxmeng.top/deskpulse/download/DeskPulse-Windows-Setup.exe
 * 4. 智能合并双端 platforms 并更新 https://r2.maxmeng.top/deskpulse/latest.json（禁缓存实时生效）
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const WORKER_UPLOAD_URL =
  process.env.CF_WORKER_UPLOAD_URL ||
  "https://cf-worker.maxmeng93.workers.dev/upload-file";
const R2_PUBLIC_BASE =
  (process.env.R2_PUBLIC_BASE || "https://r2.maxmeng.top").replace(/\/+$/, "");

function loadToken() {
  if (process.env.CF_R2_UPLOAD_TOKEN) {
    return process.env.CF_R2_UPLOAD_TOKEN.trim();
  }
  const envLocalPath = path.join(ROOT, ".env.local");
  if (fs.existsSync(envLocalPath)) {
    const content = fs.readFileSync(envLocalPath, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const m = line.match(/^\s*CF_R2_UPLOAD_TOKEN\s*=\s*(.+)\s*$/);
      if (m) {
        return m[1].replace(/^['"]|['"]$/g, "").trim();
      }
    }
  }
  return "";
}

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else {
      out.push(full);
    }
  }
  return out;
}

async function uploadToR2(localPathOrBuffer, r2Key, contentType, cacheControl) {
  const token = loadToken();
  if (!token) {
    throw new Error(
      "未找到 CF_R2_UPLOAD_TOKEN！请在环境变量或项目根目录 .env.local 中配置 CF_R2_UPLOAD_TOKEN=<你的Worker令牌>"
    );
  }

  const bodyBuffer = Buffer.isBuffer(localPathOrBuffer)
    ? localPathOrBuffer
    : fs.readFileSync(localPathOrBuffer);

  const sizeMb = (bodyBuffer.byteLength / (1024 * 1024)).toFixed(2);
  process.stdout.write(`  ↑ 正在上传 ${r2Key} (${sizeMb} MB) ... `);

  const targetUrl = `${WORKER_UPLOAD_URL}?key=${encodeURIComponent(r2Key)}`;
  const res = await fetch(targetUrl, {
    method: "POST",
    headers: {
      "x-auth-token": token,
      "x-file-key": r2Key,
      "content-type": contentType,
      ...(cacheControl ? { "x-cache-control": cacheControl } : {}),
    },
    body: bodyBuffer,
  });

  const text = await res.text();
  if (!res.ok) {
    console.log("失败!");
    throw new Error(`上传 ${r2Key} 失败 (HTTP ${res.status}): ${text}`);
  }

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = { data: { url: `${R2_PUBLIC_BASE}/${r2Key}` } };
  }
  const finalUrl = parsed?.data?.url || `${R2_PUBLIC_BASE}/${r2Key}`;
  console.log(`完成 -> ${finalUrl}`);
  return finalUrl;
}

async function fetchExistingManifest() {
  try {
    const res = await fetch(
      `${R2_PUBLIC_BASE}/deskpulse/latest.json?t=${Date.now()}`,
      { cache: "no-store" }
    );
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function main() {
  const tauriConf = JSON.parse(
    fs.readFileSync(path.join(ROOT, "src-tauri", "tauri.conf.json"), "utf8")
  );
  const version = tauriConf.version;
  const releaseNotes =
    process.env.RELEASE_NOTES ||
    `轻刻 DeskPulse v${version} 正式版更新（性能优化与体验升级）`;

  console.log(`\n🚀 开始发布 轻刻 DeskPulse v${version} 至 Cloudflare R2 (${R2_PUBLIC_BASE})...\n`);

  const targetDir = path.join(ROOT, "src-tauri", "target");
  const allFiles = walkFiles(targetDir).filter((f) => f.includes(`${path.sep}bundle${path.sep}`));

  const platformsPatch = {};

  // 1. 查找 macOS 热更新包 (.app.tar.gz + .app.tar.gz.sig)
  const macTarGz = allFiles.find((f) => f.endsWith("DeskPulse.app.tar.gz"));
  const macSig = macTarGz ? `${macTarGz}.sig` : null;
  if (macTarGz && macSig && fs.existsSync(macSig)) {
    const isUniversal = macTarGz.includes("universal-apple-darwin");
    const archTag = isUniversal
      ? "universal"
      : macTarGz.includes("x86_64")
        ? "x64"
        : process.arch === "arm64"
          ? "aarch64"
          : "x64";

    const r2TarKey = `deskpulse/releases/v${version}/DeskPulse_${version}_macos_${archTag}.app.tar.gz`;
    const tarUrl = await uploadToR2(
      macTarGz,
      r2TarKey,
      "application/gzip",
      "public, max-age=31536000, immutable"
    );
    const signature = fs.readFileSync(macSig, "utf8").trim();

    if (isUniversal) {
      platformsPatch["darwin-aarch64"] = { signature, url: tarUrl };
      platformsPatch["darwin-x86_64"] = { signature, url: tarUrl };
    } else if (archTag === "aarch64") {
      platformsPatch["darwin-aarch64"] = { signature, url: tarUrl };
    } else {
      platformsPatch["darwin-x86_64"] = { signature, url: tarUrl };
    }
  }

  // 2. 查找 macOS .dmg 安装包
  const macDmg = allFiles.find(
    (f) => f.endsWith(".dmg") && f.includes(`DeskPulse_${version}`)
  );
  if (macDmg) {
    const dmgName = path.basename(macDmg);
    await uploadToR2(
      macDmg,
      `deskpulse/releases/v${version}/${dmgName}`,
      "application/x-apple-diskimage",
      "public, max-age=31536000, immutable"
    );
    await uploadToR2(
      macDmg,
      "deskpulse/download/DeskPulse-macOS.dmg",
      "application/x-apple-diskimage",
      "no-cache, must-revalidate"
    );
  }

  // 3. 查找 Windows NSIS 安装与热更新包 (*-setup.exe + *-setup.exe.sig)
  const winExe = allFiles.find(
    (f) => f.endsWith("-setup.exe") && f.includes(`DeskPulse_${version}`)
  );
  if (winExe) {
    const exeName = path.basename(winExe);
    const exeUrl = await uploadToR2(
      winExe,
      `deskpulse/releases/v${version}/${exeName}`,
      "application/vnd.microsoft.portable-executable",
      "public, max-age=31536000, immutable"
    );
    await uploadToR2(
      winExe,
      "deskpulse/download/DeskPulse-Windows-Setup.exe",
      "application/vnd.microsoft.portable-executable",
      "no-cache, must-revalidate"
    );

    const winSig = `${winExe}.sig`;
    if (fs.existsSync(winSig)) {
      const signature = fs.readFileSync(winSig, "utf8").trim();
      platformsPatch["windows-x86_64"] = { signature, url: exeUrl };
    }
  }

  if (Object.keys(platformsPatch).length === 0) {
    throw new Error(
      "未在 src-tauri/target/**/bundle 下找到已签名的更新包（请先携带 TAURI_SIGNING_PRIVATE_KEY 运行 pnpm tauri build）"
    );
  }

  // 4. 合并远端同版本 platforms（支持 macOS 与 Windows 分步/矩阵构建合并进同一份 latest.json）
  const existing = await fetchExistingManifest();
  const basePlatforms =
    existing && existing.version === version && existing.platforms
      ? existing.platforms
      : {};

  const latestManifest = {
    version,
    notes: releaseNotes,
    pub_date: new Date().toISOString(),
    platforms: {
      ...basePlatforms,
      ...platformsPatch,
    },
  };

  const manifestUrl = await uploadToR2(
    Buffer.from(JSON.stringify(latestManifest, null, 2), "utf8"),
    "deskpulse/latest.json",
    "application/json; charset=utf-8",
    "no-cache, no-store, must-revalidate"
  );

  console.log("\n✅ Cloudflare R2 发布全部完成！");
  console.log(`   • OTA 热更新清单: ${manifestUrl}`);
  console.log(`   • 已同步平台架构: ${Object.keys(latestManifest.platforms).join(", ")}`);
  if (macDmg) {
    console.log(`   • macOS 固定下载直链: ${R2_PUBLIC_BASE}/deskpulse/download/DeskPulse-macOS.dmg`);
  }
  if (winExe) {
    console.log(`   • Windows 固定下载直链: ${R2_PUBLIC_BASE}/deskpulse/download/DeskPulse-Windows-Setup.exe`);
  }
}

main().catch((err) => {
  console.error("\n❌ R2 发布失败:", err.message);
  process.exit(1);
});
