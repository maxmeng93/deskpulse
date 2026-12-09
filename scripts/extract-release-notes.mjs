#!/usr/bin/env node
/**
 * 轻刻 DeskPulse — 版本更新说明自动提取工具
 *
 * 提取优先级：
 * 1. 环境变量 RELEASE_NOTES（显式指定时优先）
 * 2. CHANGELOG.md 中对应版本号章节（例如 `## [0.1.12] - 2026-12-09` 或 `## v0.1.12`）
 * 3. Git Annotated Tag 附注正文（`git tag -a v<version> -m "..."`）
 * 4. 上一个 `v*` Tag 至当前提交之间的 Git Commit 摘要列表
 * 5. 兜底文案 `轻刻 DeskPulse v<version> 更新`
 */

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function extractFromChangelogText(changelogContent, version) {
  if (!changelogContent || !version) return null;
  const cleanVer = String(version).trim().replace(/^v/i, "");
  if (!cleanVer) return null;

  const verPattern = escapeRegExp(cleanVer);
  const headingRe = new RegExp(
    `^##\\s+(?:\\[?v?${verPattern}\\]?)(?:\\s+[-–—].*)?\\s*$`,
    "im"
  );
  const match = headingRe.exec(changelogContent);
  if (!match) return null;

  const afterHeading = changelogContent.slice(match.index + match[0].length);
  const nextHeadingMatch = /^##\s+/m.exec(afterHeading);
  const section = nextHeadingMatch
    ? afterHeading.slice(0, nextHeadingMatch.index)
    : afterHeading;

  const trimmed = section.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function runGit(args, cwd = ROOT) {
  try {
    return execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

function extractFromAnnotatedTag(version, cwd = ROOT) {
  const tagName = `v${String(version).trim().replace(/^v/i, "")}`;
  const objType = runGit(["cat-file", "-t", `refs/tags/${tagName}`], cwd);
  if (objType !== "tag") return null;

  const rawBody = runGit(
    ["for-each-ref", `refs/tags/${tagName}`, "--format=%(contents)"],
    cwd
  );
  const cleaned = rawBody
    .replace(/-----BEGIN PGP SIGNATURE-----[\s\S]*$/m, "")
    .trim();
  return cleaned.length > 0 ? cleaned : null;
}

function extractFromGitCommitsSincePrevTag(version, cwd = ROOT) {
  const cleanVer = String(version).trim().replace(/^v/i, "");
  const currentTag = `v${cleanVer}`;
  const tagsRaw = runGit(["tag", "-l", "v*", "--sort=-v:refname"], cwd);
  const tags = tagsRaw
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  const hasCurrentTag =
    runGit(["rev-parse", "-q", "--verify", `refs/tags/${currentTag}`], cwd)
      .length > 0;
  const endRef = hasCurrentTag ? currentTag : "HEAD";

  let prevTag = null;
  const curIdx = tags.indexOf(currentTag);
  if (curIdx >= 0) {
    prevTag = tags[curIdx + 1] || null;
  } else {
    prevTag = tags.find((t) => t !== currentTag) || null;
  }

  const rangeArg = prevTag ? `${prevTag}..${endRef}` : "-n 8";
  const logArgs = prevTag
    ? ["log", rangeArg, "--no-merges", "--pretty=format:%s"]
    : ["log", "-n", "8", "--no-merges", "--pretty=format:%s"];

  const subjects = runGit(logArgs, cwd)
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(
      (s) =>
        s.length > 0 &&
        !/^chore\(release\):/i.test(s) &&
        !/^release:\s*v?\d+\.\d+\.\d+$/i.test(s)
    );

  if (subjects.length === 0) return null;
  return subjects.map((s) => `- ${s}`).join("\n");
}

export function resolveReleaseNotes({
  version,
  rootDir = ROOT,
  envNotes = process.env.RELEASE_NOTES,
} = {}) {
  if (envNotes && envNotes.trim().length > 0) {
    return envNotes.trim();
  }

  let targetVersion = version;
  if (!targetVersion) {
    const tauriConfPath = path.join(rootDir, "src-tauri", "tauri.conf.json");
    const tauriConf = JSON.parse(fs.readFileSync(tauriConfPath, "utf8"));
    targetVersion = tauriConf.version;
  }

  const changelogPath = path.join(rootDir, "CHANGELOG.md");
  if (fs.existsSync(changelogPath)) {
    const changelogText = fs.readFileSync(changelogPath, "utf8");
    const fromChangelog = extractFromChangelogText(
      changelogText,
      targetVersion
    );
    if (fromChangelog) {
      return fromChangelog;
    }
  }

  const fromTag = extractFromAnnotatedTag(targetVersion, rootDir);
  if (fromTag) {
    return fromTag;
  }

  const fromCommits = extractFromGitCommitsSincePrevTag(targetVersion, rootDir);
  if (fromCommits) {
    return fromCommits;
  }

  return `轻刻 DeskPulse v${String(targetVersion).replace(/^v/i, "")} 更新`;
}

function parseCliArgs(argv) {
  const opts = { version: null, githubOutputKey: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--version" && argv[i + 1]) {
      opts.version = argv[i + 1];
      i += 1;
    } else if (arg === "--github-output" && argv[i + 1]) {
      opts.githubOutputKey = argv[i + 1];
      i += 1;
    }
  }
  return opts;
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const opts = parseCliArgs(process.argv.slice(2));
  const notes = resolveReleaseNotes({ version: opts.version });

  if (opts.githubOutputKey) {
    const outPath = process.env.GITHUB_OUTPUT;
    if (!outPath) {
      throw new Error("未检测到 GITHUB_OUTPUT 环境变量");
    }
    const delimiter = `EOF_${crypto.randomUUID().replace(/-/g, "")}`;
    const payload = `${opts.githubOutputKey}<<${delimiter}\n${notes}\n${delimiter}\n`;
    fs.appendFileSync(outPath, payload, "utf8");
    console.log(
      `[ok] 已写入 GitHub Actions 输出变量 "${opts.githubOutputKey}" (${notes.split("\n").length} 行)`
    );
  } else {
    process.stdout.write(`${notes}\n`);
  }
}
