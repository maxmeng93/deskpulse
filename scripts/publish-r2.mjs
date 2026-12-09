#!/usr/bin/env node
/**
 * 轻刻 DeskPulse — Cloudflare R2 发版与 OTA 热更新清单同步脚本
 *
 * 支持两种工作模式：
 * A) CI 并行无竞争两阶段发版（消除 macOS / Windows 并行构建写覆盖 latest.json）：
 *    1. 各平台构建 Job 仅上传二进制产物并写出平台清单分片：
 *       node scripts/publish-r2.mjs --upload-assets-only --write-fragment ./r2-fragment-macos.json
 *    2. 独立的汇总 Job（needs: build-tauri）合并所有平台分片并一次性原子发布 latest.json：
 *       node scripts/publish-r2.mjs --publish-manifest-from-dir ./r2-fragments [--dry-run]
 *
 * B) 本地单机快捷发版（兼容日常单机调试发版）：
 *    pnpm release:r2
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveReleaseNotes } from "./extract-release-notes.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const WORKER_UPLOAD_URL =
  process.env.CF_WORKER_UPLOAD_URL ||
  "https://cf-worker.maxmeng93.workers.dev/upload-file";
const R2_PUBLIC_BASE = (
  process.env.R2_PUBLIC_BASE || "https://r2.maxmeng.top"
).replace(/\/+$/, "");

function parseArgs(argv) {
  const opts = {
    uploadAssetsOnly: false,
    writeFragmentPath: null,
    publishManifestFromDir: null,
    dryRun: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--upload-assets-only") {
      opts.uploadAssetsOnly = true;
    } else if (arg === "--write-fragment" && argv[i + 1]) {
      opts.writeFragmentPath = path.resolve(process.cwd(), argv[i + 1]);
      i += 1;
    } else if (arg === "--publish-manifest-from-dir" && argv[i + 1]) {
      opts.publishManifestFromDir = path.resolve(process.cwd(), argv[i + 1]);
      i += 1;
    } else if (arg === "--dry-run") {
      opts.dryRun = true;
    }
  }
  return opts;
}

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

async function uploadToR2(
  localPathOrBuffer,
  r2Key,
  contentType,
  cacheControl,
  dryRun = false
) {
  const bodyBuffer = Buffer.isBuffer(localPathOrBuffer)
    ? localPathOrBuffer
    : fs.readFileSync(localPathOrBuffer);

  const sizeMb = (bodyBuffer.byteLength / (1024 * 1024)).toFixed(2);
  if (dryRun) {
    const fakeUrl = `${R2_PUBLIC_BASE}/${r2Key}`;
    console.log(`  [dry-run] ${r2Key} (${sizeMb} MB) -> ${fakeUrl}`);
    return fakeUrl;
  }

  const token = loadToken();
  if (!token) {
    throw new Error(
      "未找到 CF_R2_UPLOAD_TOKEN！请在环境变量或项目根目录 .env.local 中配置 CF_R2_UPLOAD_TOKEN=<你的Worker令牌>"
    );
  }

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

export function mergeManifestFragments(fragments, expectedVersion, releaseNotes) {
  const mergedPlatforms = {};
  for (const frag of fragments) {
    if (!frag || typeof frag !== "object") continue;
    if (frag.version && frag.version !== expectedVersion) {
      throw new Error(
        `分片版本不一致：期望 v${expectedVersion}，实际收到 v${frag.version}`
      );
    }
    if (frag.platforms && typeof frag.platforms === "object") {
      for (const [platKey, spec] of Object.entries(frag.platforms)) {
        if (spec && spec.url && spec.signature) {
          mergedPlatforms[platKey] = spec;
        }
      }
    }
  }

  if (Object.keys(mergedPlatforms).length === 0) {
    throw new Error("汇总分片未包含任何有效平台签名条目，中止发布 latest.json");
  }

  return {
    version: expectedVersion,
    notes: releaseNotes,
    pub_date: new Date().toISOString(),
    platforms: mergedPlatforms,
  };
}

async function uploadBuiltPlatformAssets(version, dryRun) {
  const targetDir = path.join(ROOT, "src-tauri", "target");
  const allFiles = walkFiles(targetDir).filter((f) =>
    f.includes(`${path.sep}bundle${path.sep}`)
  );

  const platformsPatch = {};

  // 1. macOS updater archive (.app.tar.gz + .app.tar.gz.sig)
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
      "public, max-age=31536000, immutable",
      dryRun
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

  // 2. macOS .dmg installer
  const macDmg = allFiles.find(
    (f) => f.endsWith(".dmg") && f.includes(`DeskPulse_${version}`)
  );
  if (macDmg) {
    const dmgName = path.basename(macDmg);
    await uploadToR2(
      macDmg,
      `deskpulse/releases/v${version}/${dmgName}`,
      "application/x-apple-diskimage",
      "public, max-age=31536000, immutable",
      dryRun
    );
    await uploadToR2(
      macDmg,
      "deskpulse/download/DeskPulse-macOS.dmg",
      "application/x-apple-diskimage",
      "no-cache, must-revalidate",
      dryRun
    );
  }

  // 3. Windows NSIS installer & updater (*-setup.exe + *-setup.exe.sig)
  const winExe = allFiles.find(
    (f) => f.endsWith("-setup.exe") && f.includes(`DeskPulse_${version}`)
  );
  if (winExe) {
    const exeName = path.basename(winExe);
    const exeUrl = await uploadToR2(
      winExe,
      `deskpulse/releases/v${version}/${exeName}`,
      "application/vnd.microsoft.portable-executable",
      "public, max-age=31536000, immutable",
      dryRun
    );
    await uploadToR2(
      winExe,
      "deskpulse/download/DeskPulse-Windows-Setup.exe",
      "application/vnd.microsoft.portable-executable",
      "no-cache, must-revalidate",
      dryRun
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

  return { platformsPatch, macDmg, winExe };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const tauriConf = JSON.parse(
    fs.readFileSync(path.join(ROOT, "src-tauri", "tauri.conf.json"), "utf8")
  );
  const version = tauriConf.version;
  const releaseNotes = resolveReleaseNotes({ version });

  // Phase 2 (CI serialized aggregation job): merge all platform JSON fragments & upload latest.json once
  if (opts.publishManifestFromDir) {
    const jsonFiles = walkFiles(opts.publishManifestFromDir).filter((f) =>
      f.endsWith(".json")
    );
    if (jsonFiles.length === 0) {
      throw new Error(
        `未在 ${opts.publishManifestFromDir} 中找到任何平台清单分片 (*.json)`
      );
    }
    const fragments = jsonFiles.map((f) =>
      JSON.parse(fs.readFileSync(f, "utf8"))
    );
    const latestManifest = mergeManifestFragments(
      fragments,
      version,
      releaseNotes
    );

    console.log(
      `\n📦 正在汇总发布 DeskPulse v${version} 双端统一清单 (${Object.keys(
        latestManifest.platforms
      ).join(", ")})...\n`
    );

    const manifestUrl = await uploadToR2(
      Buffer.from(JSON.stringify(latestManifest, null, 2), "utf8"),
      "deskpulse/latest.json",
      "application/json; charset=utf-8",
      "no-cache, no-store, must-revalidate",
      opts.dryRun
    );

    console.log(`✅ 统一 OTA 清单发布完成 -> ${manifestUrl}`);
    return;
  }

  console.log(
    `\n🚀 开始上传 轻刻 DeskPulse v${version} 平台产物至 Cloudflare R2 (${R2_PUBLIC_BASE})...\n`
  );

  const { platformsPatch, macDmg, winExe } = await uploadBuiltPlatformAssets(
    version,
    opts.dryRun
  );

  if (opts.writeFragmentPath) {
    fs.mkdirSync(path.dirname(opts.writeFragmentPath), { recursive: true });
    fs.writeFileSync(
      opts.writeFragmentPath,
      JSON.stringify({ version, platforms: platformsPatch }, null, 2),
      "utf8"
    );
    console.log(`  ✓ 已写出平台清单分片: ${opts.writeFragmentPath}`);
  }

  // Phase 1 (CI matrix job): stop here without touching latest.json to prevent concurrent overwrite races
  if (opts.uploadAssetsOnly) {
    console.log(
      `\n✅ 平台安装包与热更新包上传完毕 (${Object.keys(platformsPatch).join(
        ", "
      )})，等待汇总 Job 统一发布 latest.json。`
    );
    return;
  }

  // Local single-machine release mode
  const existing = opts.dryRun ? null : await fetchExistingManifest();
  const basePlatforms =
    existing && existing.version === version && existing.platforms
      ? existing.platforms
      : {};

  const latestManifest = mergeManifestFragments(
    [
      { version, platforms: basePlatforms },
      { version, platforms: platformsPatch },
    ],
    version,
    releaseNotes
  );

  const manifestUrl = await uploadToR2(
    Buffer.from(JSON.stringify(latestManifest, null, 2), "utf8"),
    "deskpulse/latest.json",
    "application/json; charset=utf-8",
    "no-cache, no-store, must-revalidate",
    opts.dryRun
  );

  console.log("\n✅ Cloudflare R2 发布全部完成！");
  console.log(`   • OTA 热更新清单: ${manifestUrl}`);
  console.log(
    `   • 已同步平台架构: ${Object.keys(latestManifest.platforms).join(", ")}`
  );
  if (macDmg) {
    console.log(
      `   • macOS 固定下载直链: ${R2_PUBLIC_BASE}/deskpulse/download/DeskPulse-macOS.dmg`
    );
  }
  if (winExe) {
    console.log(
      `   • Windows 固定下载直链: ${R2_PUBLIC_BASE}/deskpulse/download/DeskPulse-Windows-Setup.exe`
    );
  }
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  main().catch((err) => {
    console.error("\n❌ R2 发布失败:", err.message);
    process.exit(1);
  });
}
