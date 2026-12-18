import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Volume2, VolumeX } from "lucide-react";
import { MediaAsset } from "../../types";
import { resolveMediaUrl } from "../../lib/ipc";
import { AnimProps, ExerciseVisual } from "./ExerciseAnimations";

export interface TrainingVisualStageProps extends AnimProps {
  /** Single resolved media asset for the active phase or mode */
  media?: MediaAsset | null;
  /** Optional multi-asset gallery (for custom reminders with multiple uploaded diagrams/videos) */
  mediaGallery?: MediaAsset[];
  /** Syncs <video> playback with Guided Session pause state */
  paused?: boolean;
  /** Show corner audio toggle for videos */
  allowAudioToggle?: boolean;
  /** Max height class override */
  maxHeightClass?: string;
}

function isAssetRenderable(
  asset: MediaAsset | null | undefined,
  failedMap: Record<string, boolean>
): boolean {
  if (!asset || asset.kind === "vector_svg" || failedMap[asset.id]) {
    return false;
  }
  const src = resolveMediaUrl(asset.local_rel_path) ?? asset.builtin_ref ?? null;
  return Boolean(src);
}

export const TrainingVisualStage: React.FC<TrainingVisualStageProps> = ({
  kind,
  cue,
  phaseProgress,
  privacyMode = false,
  waterRatio = 0.5,
  modeId = null,
  phaseIndex = 0,
  compact = false,
  locale = "zh-CN",
  media = null,
  mediaGallery,
  paused = false,
  allowAudioToggle = true,
  maxHeightClass,
}) => {
  const [galleryIdx, setGalleryIdx] = useState(0);
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});
  const [videoMuted, setVideoMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const effectiveGallery = useMemo(() => {
    if (media) return [media];
    if (mediaGallery && mediaGallery.length > 0) return mediaGallery;
    return [];
  }, [media, mediaGallery]);

  const gallerySignature = useMemo(
    () => effectiveGallery.map((a) => a.id).join("|"),
    [effectiveGallery]
  );

  useEffect(() => {
    setGalleryIdx(0);
    setFailedIds({});
  }, [gallerySignature]);

  useEffect(() => {
    if (galleryIdx >= effectiveGallery.length) {
      setGalleryIdx(0);
    }
  }, [effectiveGallery.length, galleryIdx]);

  const activeAsset = effectiveGallery[galleryIdx] ?? null;

  useEffect(() => {
    if (activeAsset) {
      setVideoMuted(activeAsset.muted ?? true);
    }
  }, [activeAsset?.id]);

  // Synchronize <video> playback with pause state and window visibility, and release decoder on unmount
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (paused || document.hidden) {
      el.pause();
    } else {
      el.play().catch(() => {
        // Ignore autoplay interruption in background windows
      });
    }

    const handleVisibility = () => {
      const node = videoRef.current;
      if (!node) return;
      if (document.hidden || paused) {
        node.pause();
      } else {
        node.play().catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [paused, activeAsset?.id]);

  useEffect(() => {
    return () => {
      const el = videoRef.current;
      if (el) {
        el.pause();
        el.removeAttribute("src");
        el.load();
      }
    };
  }, []);

  // 1. Discreet Office Privacy Guard: ALWAYS mask uploaded/bundled media with PrivacyOrbSvg
  if (privacyMode) {
    return (
      <ExerciseVisual
        kind={kind}
        cue={cue}
        phaseProgress={phaseProgress}
        privacyMode={true}
        waterRatio={waterRatio}
        modeId={modeId}
        phaseIndex={phaseIndex}
        compact={compact}
        locale={locale}
      />
    );
  }

  const hasMultiple = !compact && effectiveGallery.length > 1;
  const assetSrc = activeAsset
    ? resolveMediaUrl(activeAsset.local_rel_path) ??
      activeAsset.builtin_ref ??
      null
    : null;
  const posterSrc = activeAsset?.poster_rel_path
    ? resolveMediaUrl(activeAsset.poster_rel_path) ?? undefined
    : undefined;

  const canRenderActiveAsset =
    isAssetRenderable(activeAsset, failedIds) && Boolean(assetSrc);

  // 2. When no gallery or single asset fails, return clean vector SVG fallback directly
  if (!hasMultiple && (!canRenderActiveAsset || !activeAsset || !assetSrc)) {
    return (
      <ExerciseVisual
        kind={kind}
        cue={cue}
        phaseProgress={phaseProgress}
        privacyMode={false}
        waterRatio={waterRatio}
        modeId={modeId}
        phaseIndex={phaseIndex}
        compact={compact}
        locale={locale}
      />
    );
  }

  const markAssetFailed = (id: string) => {
    if (failedIds[id]) return;
    const nextFailed = { ...failedIds, [id]: true };
    setFailedIds(nextFailed);
    if (
      effectiveGallery.length > 1 &&
      effectiveGallery[galleryIdx]?.id === id
    ) {
      for (let offset = 1; offset < effectiveGallery.length; offset += 1) {
        const candidateIdx = (galleryIdx + offset) % effectiveGallery.length;
        if (isAssetRenderable(effectiveGallery[candidateIdx], nextFailed)) {
          setGalleryIdx(candidateIdx);
          break;
        }
      }
    }
  };

  const sizeClass = compact
    ? "w-[88px] h-[66px] shrink-0"
    : `w-full ${maxHeightClass ?? "h-[188px]"}`;

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden rounded-[8px] ${sizeClass}`}
    >
      {canRenderActiveAsset && activeAsset && assetSrc ? (
        activeAsset.kind === "video" ? (
          <video
            key={activeAsset.id}
            ref={videoRef}
            src={assetSrc}
            poster={posterSrc}
            autoPlay={!paused}
            loop={activeAsset.loop_playback ?? true}
            muted={videoMuted}
            playsInline
            onError={() => markAssetFailed(activeAsset.id)}
            className="w-full h-full object-contain rounded-[7px]"
          />
        ) : (
          <img
            key={activeAsset.id}
            src={assetSrc}
            alt=""
            decoding="async"
            draggable={false}
            onError={() => markAssetFailed(activeAsset.id)}
            className="w-full h-full object-contain rounded-[7px]"
          />
        )
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <ExerciseVisual
            kind={kind}
            cue={cue}
            phaseProgress={phaseProgress}
            privacyMode={false}
            waterRatio={waterRatio}
            modeId={modeId}
            phaseIndex={phaseIndex}
            compact={compact}
            locale={locale}
          />
        </div>
      )}

      {/* Optional Video Mute / Unmute Pill */}
      {!compact &&
        allowAudioToggle &&
        canRenderActiveAsset &&
        activeAsset?.kind === "video" && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setVideoMuted((m) => !m);
            }}
            title={
              locale === "zh-TW"
                ? videoMuted
                  ? "開啟影片原聲"
                  : "靜音影片"
                : locale === "en"
                  ? videoMuted
                    ? "Unmute video"
                    : "Mute video"
                  : locale === "ja"
                    ? videoMuted
                      ? "動画の音声をオン"
                      : "動画の音声をミュート"
                    : locale === "ko"
                      ? videoMuted
                        ? "동영상 소리 켜기"
                        : "동영상 음소거"
                      : locale === "ru"
                        ? videoMuted
                          ? "Включить звук видео"
                          : "Выключить звук видео"
                        : videoMuted
                          ? "开启视频原声"
                          : "静音视频"
            }
            className="absolute top-2 right-2 p-1.5 rounded-[7px] border transition cursor-pointer backdrop-blur-md"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.86)",
              borderColor: "var(--dp-border)",
              color: "var(--dp-ink-secondary)",
            }}
          >
            {videoMuted ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
          </button>
        )}

      {/* Multi-Asset Carousel Controls (preserved even if an individual slot fails to decode) */}
      {hasMultiple && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setGalleryIdx(
                (idx) =>
                  (idx - 1 + effectiveGallery.length) % effectiveGallery.length
              );
            }}
            className="absolute left-1.5 top-1/2 -translate-y-1/2 p-1 rounded-full border transition cursor-pointer backdrop-blur-md hover:opacity-90"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.86)",
              borderColor: "var(--dp-border)",
              color: "var(--dp-ink)",
            }}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setGalleryIdx((idx) => (idx + 1) % effectiveGallery.length);
            }}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-full border transition cursor-pointer backdrop-blur-md hover:opacity-90"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.86)",
              borderColor: "var(--dp-border)",
              color: "var(--dp-ink)",
            }}
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <div
            className="absolute bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[10px] font-mono tabular-nums border backdrop-blur-md"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.88)",
              borderColor: "var(--dp-border)",
              color: "var(--dp-ink-secondary)",
            }}
          >
            {galleryIdx + 1} / {effectiveGallery.length}
          </div>
        </>
      )}
    </div>
  );
};
