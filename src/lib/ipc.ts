import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import { browserMockApi } from "./browserMock";
import {
  ActivePopupPayload,
  AppSettings,
  BootstrapData,
  DailyStats,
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
  getBootstrapData: () =>
    isTauriRuntime()
      ? invoke<BootstrapData>("get_bootstrap_data")
      : browserMockApi.getBootstrapData(),

  updateSettings: (newSettings: AppSettings) =>
    isTauriRuntime()
      ? invoke<AppSettings>("update_settings", { newSettings })
      : browserMockApi.updateSettings(newSettings),

  saveTask: (task: ReminderTask) =>
    isTauriRuntime()
      ? invoke<ReminderTask[]>("save_task", { task })
      : browserMockApi.saveTask(task),

  deleteTask: (taskId: string) =>
    isTauriRuntime()
      ? invoke<ReminderTask[]>("delete_task", { taskId })
      : browserMockApi.deleteTask(taskId),

  setDndMinutes: (minutes: number | null) =>
    isTauriRuntime()
      ? invoke<SchedulerSnapshot>("set_dnd_minutes", { minutes })
      : browserMockApi.setDndMinutes(minutes),

  triggerTaskNow: (taskId: string, modeOverride?: string | null) =>
    isTauriRuntime()
      ? invoke<void>("trigger_task_now", {
          taskId,
          modeOverride: modeOverride ?? null,
        })
      : Promise.resolve(),

  getActivePopup: () =>
    isTauriRuntime()
      ? invoke<ActivePopupPayload | null>("get_active_popup")
      : browserMockApi.getActivePopup(),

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

  quickLogWater: (ml: number) =>
    isTauriRuntime()
      ? invoke<DailyStats>("quick_log_water", { ml })
      : browserMockApi.quickLogWater(ml),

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

  exportBackupJson: () =>
    isTauriRuntime()
      ? invoke<string>("export_backup_json")
      : browserMockApi.exportBackupJson(),

  checkAppUpdate: () =>
    isTauriRuntime()
      ? invoke<UpdateCheckInfo>("check_app_update")
      : browserMockApi.checkAppUpdate(),

  installAppUpdate: () => invoke<string>("install_app_update"),

  quitAndRestartApp: () => invoke<void>("quit_and_restart_app"),
};
