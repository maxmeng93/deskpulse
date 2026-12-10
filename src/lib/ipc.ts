import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import {
  ActivePopupPayload,
  AppSettings,
  BootstrapData,
  DailyStats,
  LicenseView,
  MediaAsset,
  ReminderTask,
  SchedulerSnapshot,
  TaskKind,
  UpdateCheckInfo,
} from "../types";

export const isTauriRuntime = (): boolean =>
  typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export function resolveMediaUrl(localRelPath?: string | null): string | null {
  if (!localRelPath) return null;
  const trimmed = localRelPath.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("dpmedia://")
  ) {
    return trimmed;
  }
  const cleanRel = trimmed.replace(/^\/+/, "");
  if (isTauriRuntime()) {
    return convertFileSrc(cleanRel, "dpmedia");
  }
  return `/${cleanRel}`;
}

export const api = {
  getBootstrapData: () => invoke<BootstrapData>("get_bootstrap_data"),

  updateSettings: (newSettings: AppSettings) =>
    invoke<AppSettings>("update_settings", { newSettings }),

  saveTask: (task: ReminderTask) =>
    invoke<ReminderTask[]>("save_task", { task }),

  deleteTask: (taskId: string) =>
    invoke<ReminderTask[]>("delete_task", { taskId }),

  setDndMinutes: (minutes: number | null) =>
    invoke<SchedulerSnapshot>("set_dnd_minutes", { minutes }),

  triggerTaskNow: (taskId: string, modeOverride?: string | null) =>
    invoke<void>("trigger_task_now", {
      taskId,
      modeOverride: modeOverride ?? null,
    }),

  getActivePopup: () => invoke<ActivePopupPayload | null>("get_active_popup"),

  consumeProTrial: () => invoke<LicenseView>("consume_pro_trial"),

  completePopupAction: (params: {
    sessionId?: string | null;
    taskId: string;
    action: "complete" | "snooze" | "skip";
    snoozeMinutes?: number;
    waterMlAdded?: number;
    progressDelta?: number;
    trainedSeconds?: number;
    modeName?: string | null;
  }) =>
    invoke<void>("complete_popup_action", {
      sessionId: params.sessionId ?? null,
      taskId: params.taskId,
      action: params.action,
      snoozeMinutes: params.snoozeMinutes ?? null,
      waterMlAdded: params.waterMlAdded ?? null,
      progressDelta: params.progressDelta ?? null,
      trainedSeconds: params.trainedSeconds ?? null,
      modeName: params.modeName ?? null,
    }),

  quickLogWater: (ml: number) => invoke<DailyStats>("quick_log_water", { ml }),

  quickLogTaskProgress: (taskId: string, delta?: number | null) =>
    invoke<DailyStats>("quick_log_task_progress", {
      taskId,
      delta: delta ?? null,
    }),

  logManualWorkout: (params: {
    kind: TaskKind;
    title: string;
    modeName?: string | null;
    durationSecs: number;
  }) =>
    invoke<DailyStats>("log_manual_workout", {
      kind: params.kind,
      title: params.title,
      modeName: params.modeName ?? null,
      durationSecs: params.durationSecs,
    }),

  importUserMediaPath: (sourcePath: string) =>
    invoke<MediaAsset>("import_user_media_path", { sourcePath }),

  importUserMediaFile: async (file: File): Promise<MediaAsset> => {
    const buf = await file.arrayBuffer();
    return invoke<MediaAsset>("import_user_media_raw", buf, {
      headers: {
        "x-file-name": encodeURIComponent(file.name || "upload"),
      },
    });
  },

  setHudSize: (width: number, height: number) =>
    invoke<void>("set_hud_size", { width, height }),

  playSynthAudio: (kind: "preset" | "cue", id: string, volume: number) =>
    invoke<void>("play_synth_audio", { kind, id, volume }),

  openDashboardFromHud: (kind?: TaskKind | null) =>
    invoke<void>("open_dashboard_from_hud", { kind: kind ?? null }),

  activateProLicense: (licenseKey: string, email?: string) =>
    invoke<LicenseView>("activate_pro_license", {
      licenseKey,
      email: email ?? null,
    }),

  deactivateProLicense: () => invoke<LicenseView>("deactivate_pro_license"),

  exportBackupJson: () => invoke<string>("export_backup_json"),

  checkAppUpdate: () => invoke<UpdateCheckInfo>("check_app_update"),

  installAppUpdate: () => invoke<string>("install_app_update"),

  quitAndRestartApp: () => invoke<void>("quit_and_restart_app"),
};
