use crate::models::{
    canonical_ledger_key, evaluate_task_daily_goal, localized_builtin_title, DailyStats,
    DailyTaskState, ReminderTask, RuntimeTaskStatus, SchedulerSnapshot, TriggerConfig,
};
use chrono::{Datelike, DateTime, Local, NaiveTime, TimeZone};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TaskTimerEntry {
    pub next_fire_ts: Option<i64>,
    pub snoozed: bool,
    pub last_fixed_minute_key: Option<String>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct PersistedSchedulerState {
    pub saved_at_ts: i64,
    pub dnd_until_ts: Option<i64>,
    pub entries: HashMap<String, TaskTimerEntry>,
}

pub struct SchedulerEngine {
    entries: HashMap<String, TaskTimerEntry>,
    pub dnd_until_ts: Option<i64>,
    last_tick_ts: i64,
    last_awake_secs: Option<u64>,
    was_user_idle: bool,
    locked_since_ts: Option<i64>,
}

impl SchedulerEngine {
    pub fn new(now_ts: i64, tasks: &[ReminderTask]) -> Self {
        Self::from_persisted(now_ts, tasks, None)
    }

    pub fn from_persisted(
        now_ts: i64,
        tasks: &[ReminderTask],
        persisted: Option<PersistedSchedulerState>,
    ) -> Self {
        let mut engine = Self {
            entries: HashMap::new(),
            dnd_until_ts: None,
            last_tick_ts: now_ts,
            last_awake_secs: None,
            was_user_idle: false,
            locked_since_ts: None,
        };

        if let Some(p) = persisted {
            if let Some(until) = p.dnd_until_ts {
                if until > now_ts {
                    engine.dnd_until_ts = Some(until);
                }
            }
            let offline_secs = (now_ts - p.saved_at_ts).max(0);

            for task in tasks {
                if !task.enabled {
                    continue;
                }
                if let Some(saved) = p.entries.get(&task.id) {
                    let restored_entry = match &task.trigger {
                        TriggerConfig::FixedTime { times, weekdays } => {
                            let next_ts = if let Some(f_ts) = saved.next_fire_ts {
                                if f_ts > now_ts {
                                    Some(f_ts)
                                } else if offline_secs <= 180 && (now_ts - f_ts) <= 180 {
                                    // Crossed fixed time right during a quick app update restart
                                    Some(now_ts + 8)
                                } else {
                                    compute_next_fixed_ts_after(
                                        now_ts,
                                        times,
                                        weekdays,
                                        saved.last_fixed_minute_key.as_deref(),
                                    )
                                }
                            } else {
                                compute_next_fixed_ts_after(
                                    now_ts,
                                    times,
                                    weekdays,
                                    saved.last_fixed_minute_key.as_deref(),
                                )
                            };
                            TaskTimerEntry {
                                next_fire_ts: next_ts,
                                snoozed: false,
                                last_fixed_minute_key: saved.last_fixed_minute_key.clone(),
                            }
                        }
                        TriggerConfig::Countdown { .. } => {
                            if let Some(f_ts) = saved.next_fire_ts {
                                if f_ts > now_ts {
                                    TaskTimerEntry {
                                        next_fire_ts: Some(f_ts),
                                        snoozed: saved.snoozed,
                                        last_fixed_minute_key: None,
                                    }
                                } else {
                                    // Preserve expired one-shot countdown deadline across restarts/sleep
                                    // so it surfaces promptly rather than silently restarting full duration.
                                    TaskTimerEntry {
                                        next_fire_ts: Some(now_ts + 5),
                                        snoozed: saved.snoozed,
                                        last_fixed_minute_key: None,
                                    }
                                }
                            } else {
                                TaskTimerEntry {
                                    next_fire_ts: compute_initial_fire_ts(now_ts, &task.trigger),
                                    snoozed: false,
                                    last_fixed_minute_key: None,
                                }
                            }
                        }
                        TriggerConfig::Interval { .. } => {
                            if let Some(f_ts) = saved.next_fire_ts {
                                if f_ts > now_ts {
                                    TaskTimerEntry {
                                        next_fire_ts: Some(f_ts),
                                        snoozed: saved.snoozed,
                                        last_fixed_minute_key: None,
                                    }
                                } else if offline_secs <= 180 {
                                    // Expired right during quick OTA update restart -> fire gently after 8s
                                    TaskTimerEntry {
                                        next_fire_ts: Some(now_ts + 8),
                                        snoozed: saved.snoozed,
                                        last_fixed_minute_key: None,
                                    }
                                } else {
                                    // Closed for a long time -> start fresh sitting interval without popup storm
                                    TaskTimerEntry {
                                        next_fire_ts: compute_initial_fire_ts(now_ts, &task.trigger),
                                        snoozed: false,
                                        last_fixed_minute_key: None,
                                    }
                                }
                            } else {
                                TaskTimerEntry {
                                    next_fire_ts: compute_initial_fire_ts(now_ts, &task.trigger),
                                    snoozed: false,
                                    last_fixed_minute_key: None,
                                }
                            }
                        }
                    };
                    engine.entries.insert(task.id.clone(), restored_entry);
                }
            }
        }

        engine.sync_tasks(now_ts, tasks);
        engine
    }

    pub fn export_state(&self, now_ts: i64) -> PersistedSchedulerState {
        PersistedSchedulerState {
            saved_at_ts: now_ts,
            dnd_until_ts: self.dnd_until_ts,
            entries: self.entries.clone(),
        }
    }

    pub fn sync_tasks(&mut self, now_ts: i64, tasks: &[ReminderTask]) {
        let active_ids: std::collections::HashSet<String> =
            tasks.iter().map(|t| t.id.clone()).collect();
        self.entries.retain(|id, _| active_ids.contains(id));

        for task in tasks {
            if !task.enabled {
                self.entries.remove(&task.id);
                continue;
            }
            if !self.entries.contains_key(&task.id) {
                let next_ts = compute_initial_fire_ts(now_ts, &task.trigger);
                self.entries.insert(
                    task.id.clone(),
                    TaskTimerEntry {
                        next_fire_ts: next_ts,
                        snoozed: false,
                        last_fixed_minute_key: None,
                    },
                );
            }
        }
    }

    pub fn reschedule_task(&mut self, now_ts: i64, task: &ReminderTask) {
        if !task.enabled {
            self.entries.remove(&task.id);
            return;
        }
        let next_ts = compute_initial_fire_ts(now_ts, &task.trigger);
        self.entries.insert(
            task.id.clone(),
            TaskTimerEntry {
                next_fire_ts: next_ts,
                snoozed: false,
                last_fixed_minute_key: None,
            },
        );
    }

    pub fn snooze_task(&mut self, now_ts: i64, task_id: &str, minutes: u32) {
        let target = now_ts + (minutes as i64) * 60;
        if let Some(entry) = self.entries.get_mut(task_id) {
            entry.next_fire_ts = Some(target);
            entry.snoozed = true;
        } else {
            self.entries.insert(
                task_id.to_string(),
                TaskTimerEntry {
                    next_fire_ts: Some(target),
                    snoozed: true,
                    last_fixed_minute_key: None,
                },
            );
        }
    }

    pub fn requeue_interrupted_due_task(&mut self, now_ts: i64, task: &ReminderTask) {
        if !task.enabled {
            return;
        }
        let prev_key = self
            .entries
            .get(&task.id)
            .and_then(|e| e.last_fixed_minute_key.clone());
        self.entries.insert(
            task.id.clone(),
            TaskTimerEntry {
                next_fire_ts: Some(now_ts + 60),
                snoozed: true,
                last_fixed_minute_key: prev_key,
            },
        );
    }

    pub fn mark_completed_or_skipped(&mut self, now_ts: i64, task: &ReminderTask) -> bool {
        // Returns true if task was a one-shot Countdown that should now be auto-disabled
        match &task.trigger {
            TriggerConfig::Interval { every_minutes, .. } => {
                self.entries.insert(
                    task.id.clone(),
                    TaskTimerEntry {
                        next_fire_ts: Some(now_ts + (*every_minutes as i64).max(1) * 60),
                        snoozed: false,
                        last_fixed_minute_key: None,
                    },
                );
                false
            }
            TriggerConfig::FixedTime { times, weekdays } => {
                let existing = self.entries.get(&task.id).cloned();
                let prev_key = existing
                    .as_ref()
                    .and_then(|e| e.last_fixed_minute_key.clone());

                // If a subsequent fixed-time slot already became due while the user was finishing
                // the previous slot's workout, keep that due slot rather than skipping past it.
                if let Some(ref ex) = existing {
                    if !ex.snoozed && prev_key.is_some() {
                        if let Some(next_due) = ex.next_fire_ts {
                            if next_due <= now_ts {
                                return false;
                            }
                        }
                    }
                }

                let exclude_key = prev_key.or_else(|| format_minute_key(now_ts));
                let next_ts =
                    compute_next_fixed_ts_after(now_ts, times, weekdays, exclude_key.as_deref());
                self.entries.insert(
                    task.id.clone(),
                    TaskTimerEntry {
                        next_fire_ts: next_ts,
                        snoozed: false,
                        last_fixed_minute_key: exclude_key,
                    },
                );
                false
            }
            TriggerConfig::Countdown { .. } => {
                self.entries.remove(&task.id);
                true
            }
        }
    }

    pub fn set_dnd_minutes(&mut self, now_ts: i64, minutes: Option<u32>) {
        self.dnd_until_ts = minutes.map(|m| now_ts + (m as i64) * 60);
    }

    /// Resets running interval countdowns for enabled tasks sharing `ledger_key` when
    /// `reset_timer_on_log` is enabled (default true), avoiding redundant reminders right
    /// after the user manually logged water or completed an instant session.
    pub fn reset_intervals_for_ledger(
        &mut self,
        now_ts: i64,
        tasks: &[ReminderTask],
        ledger_key: &str,
    ) {
        if ledger_key.trim().is_empty() {
            return;
        }
        for task in tasks {
            if !task.enabled {
                continue;
            }
            if canonical_ledger_key(task) != ledger_key {
                continue;
            }
            let should_reset = task
                .daily_goal
                .as_ref()
                .map(|g| g.reset_timer_on_log())
                .unwrap_or(true);
            if !should_reset {
                continue;
            }
            if let TriggerConfig::Interval { every_minutes, .. } = &task.trigger {
                let full_secs = (*every_minutes as i64).max(1) * 60;
                self.entries.insert(
                    task.id.clone(),
                    TaskTimerEntry {
                        next_fire_ts: Some(now_ts + full_secs),
                        snoozed: false,
                        last_fixed_minute_key: None,
                    },
                );
            }
        }
    }

    pub fn is_locked(&self) -> bool {
        self.locked_since_ts.is_some()
    }

    pub fn continuous_locked_secs(&self, now_ts: i64) -> u64 {
        self.locked_since_ts
            .map(|start| (now_ts - start).max(0) as u64)
            .unwrap_or(0)
    }

    fn maintain_locked_timers(
        &mut self,
        now_ts: i64,
        dt: i64,
        locked_duration: i64,
        reset_threshold_secs: i64,
        tasks: &[ReminderTask],
    ) {
        for task in tasks {
            if !task.enabled {
                continue;
            }
            let Some(entry) = self.entries.get_mut(&task.id) else {
                continue;
            };

            match &task.trigger {
                TriggerConfig::Interval { every_minutes, .. } => {
                    let full_secs = (*every_minutes as i64).max(1) * 60;
                    if locked_duration >= reset_threshold_secs && (!entry.snoozed || locked_duration >= 1800) {
                        // Long screen lock (e.g. >= 5m away or overnight without system sleep):
                        // reset sitting intervals to a fresh full cycle so unlocking starts clean.
                        entry.next_fire_ts = Some(now_ts + full_secs);
                        entry.snoozed = false;
                    } else if dt > 0 {
                        // Brief screen lock: freeze remaining seconds in place instead of draining to 00:00.
                        if let Some(f_ts) = entry.next_fire_ts.as_mut() {
                            *f_ts += dt;
                        }
                    }
                }
                TriggerConfig::FixedTime { times, weekdays } => {
                    // Roll forward fixed-time slots that passed >3 minutes ago while locked so
                    // unlocking hours later never fires a stale reminder from earlier in the day.
                    if let Some(f_ts) = entry.next_fire_ts {
                        if now_ts > f_ts + 180 {
                            let passed_key = format_minute_key(f_ts);
                            entry.last_fixed_minute_key = passed_key.clone();
                            entry.next_fire_ts = compute_next_fixed_ts_after(
                                now_ts,
                                times,
                                weekdays,
                                passed_key.as_deref(),
                            );
                            entry.snoozed = false;
                        }
                    }
                }
                TriggerConfig::Countdown { .. } => {
                    // Preserve one-shot Countdown wall-clock deadline; held until unlock.
                }
            }
        }
    }

    /// Convenience wrapper for unlocked ticks (used in baseline scheduler tests).
    pub fn tick(
        &mut self,
        now_ts: i64,
        tasks: &[ReminderTask],
        system_idle_secs: u64,
        idle_threshold_secs: u32,
        smart_idle_enabled: bool,
        fullscreen_busy: bool,
        allow_dequeue: bool,
    ) -> Option<ReminderTask> {
        self.tick_with_lock(
            now_ts,
            tasks,
            system_idle_secs,
            idle_threshold_secs,
            smart_idle_enabled,
            fullscreen_busy,
            false,
            allow_dequeue,
        )
    }

    /// Advances the scheduler clock and performs maintenance on every heartbeat.
    /// When `screen_locked` is `true` (OS lock screen, display sleep without machine sleep, or
    /// fast user switch), ALL users' interval timers immediately pause (and reset to a fresh cycle
    /// after `idle_threshold_secs`), overdue fixed-time slots (>3m) roll forward, and no popups dequeue.
    pub fn tick_with_lock(
        &mut self,
        now_ts: i64,
        tasks: &[ReminderTask],
        system_idle_secs: u64,
        idle_threshold_secs: u32,
        smart_idle_enabled: bool,
        fullscreen_busy: bool,
        screen_locked: bool,
        allow_dequeue: bool,
    ) -> Option<ReminderTask> {
        self.tick_with_lock_and_stats(
            now_ts,
            tasks,
            system_idle_secs,
            idle_threshold_secs,
            smart_idle_enabled,
            fullscreen_busy,
            screen_locked,
            allow_dequeue,
            None,
        )
    }

    #[allow(clippy::too_many_arguments)]
    pub fn tick_with_lock_and_stats(
        &mut self,
        now_ts: i64,
        tasks: &[ReminderTask],
        system_idle_secs: u64,
        idle_threshold_secs: u32,
        smart_idle_enabled: bool,
        fullscreen_busy: bool,
        screen_locked: bool,
        allow_dequeue: bool,
        today_stats: Option<&DailyStats>,
    ) -> Option<ReminderTask> {
        self.tick_with_lock_stats_and_awake(
            now_ts,
            tasks,
            system_idle_secs,
            idle_threshold_secs,
            smart_idle_enabled,
            fullscreen_busy,
            screen_locked,
            allow_dequeue,
            today_stats,
            None,
        )
    }

    #[allow(clippy::too_many_arguments)]
    pub fn tick_with_lock_stats_and_awake(
        &mut self,
        now_ts: i64,
        tasks: &[ReminderTask],
        system_idle_secs: u64,
        idle_threshold_secs: u32,
        smart_idle_enabled: bool,
        fullscreen_busy: bool,
        screen_locked: bool,
        allow_dequeue: bool,
        today_stats: Option<&DailyStats>,
        unbiased_awake_secs: Option<u64>,
    ) -> Option<ReminderTask> {
        let prev_tick_ts = self.last_tick_ts;
        let jump = (now_ts - prev_tick_ts).max(0);
        self.last_tick_ts = now_ts;

        let prev_awake = self.last_awake_secs;
        self.last_awake_secs = unbiased_awake_secs;

        // 1. Detect genuine laptop sleep / hibernation (> 45s wall-clock jump not accounted for by
        // active awake uptime). If the OS remained awake (`awake_elapsed ~= jump`) during a transient
        // thread/EcoQoS stall, preserve running interval deadlines instead of resetting them.
        let system_slept = if jump > 45 {
            if let (Some(prev_a), Some(cur_a)) = (prev_awake, unbiased_awake_secs) {
                if cur_a >= prev_a {
                    let awake_elapsed = (cur_a - prev_a) as i64;
                    (jump - awake_elapsed) > 45
                } else {
                    true
                }
            } else {
                true
            }
        } else {
            false
        };

        if system_slept {
            self.recalibrate_after_wake(now_ts, tasks);
            if !screen_locked {
                self.locked_since_ts = None;
            }
        }

        // 2. Clear expired DND
        if let Some(until) = self.dnd_until_ts {
            if now_ts >= until {
                self.dnd_until_ts = None;
            }
        }

        // 3. OS Screen Lock / Display Sleep (applies to ALL tiers, even when PC does not sleep)
        let reset_threshold = (idle_threshold_secs.max(60)) as i64;
        if screen_locked {
            let lock_start = *self.locked_since_ts.get_or_insert(prev_tick_ts.min(now_ts));
            let locked_duration = (now_ts - lock_start).max(0);
            let freeze_dt = if system_slept { 0 } else { jump };
            self.maintain_locked_timers(
                now_ts,
                freeze_dt,
                locked_duration,
                reset_threshold,
                tasks,
            );
            return None;
        } else if let Some(lock_start) = self.locked_since_ts.take() {
            let locked_duration = (now_ts - lock_start).max(0);
            self.maintain_locked_timers(
                now_ts,
                0,
                locked_duration,
                reset_threshold,
                tasks,
            );
        }

        // 3. Smart Idle Reset: if user has been away >= threshold, pause/reset sitting intervals
        let is_idle_now = smart_idle_enabled && system_idle_secs >= (idle_threshold_secs as u64);
        if is_idle_now {
            self.was_user_idle = true;
            for task in tasks {
                if !task.enabled {
                    continue;
                }
                if let TriggerConfig::Interval {
                    every_minutes,
                    reset_on_idle: true,
                } = &task.trigger
                {
                    if let Some(entry) = self.entries.get_mut(&task.id) {
                        if !entry.snoozed {
                            entry.next_fire_ts =
                                Some(now_ts + (*every_minutes as i64).max(1) * 60);
                        }
                    }
                }
            }
            // Don't pop up reminders while nobody is at the computer!
            return None;
        } else if self.was_user_idle {
            self.was_user_idle = false;
        }

        if !allow_dequeue {
            return None;
        }

        // 4. Dequeue the first due task when allowed
        let dnd_active = self.dnd_until_ts.map(|u| now_ts < u).unwrap_or(false);

        for task in tasks {
            if !task.enabled {
                continue;
            }
            let Some(entry) = self.entries.get_mut(&task.id) else {
                continue;
            };
            let Some(fire_ts) = entry.next_fire_ts else {
                continue;
            };

            let eval = evaluate_task_daily_goal(task, today_stats, "zh-CN");
            if eval.daily_state == DailyTaskState::GoalMetPaused {
                if now_ts >= fire_ts {
                    match &task.trigger {
                        TriggerConfig::Interval { every_minutes, .. } => {
                            entry.next_fire_ts =
                                Some(now_ts + (*every_minutes as i64).max(1) * 60);
                            entry.snoozed = false;
                        }
                        TriggerConfig::FixedTime { times, weekdays } => {
                            let passed_key =
                                format_minute_key(fire_ts).or_else(|| format_minute_key(now_ts));
                            entry.last_fixed_minute_key = passed_key.clone();
                            entry.next_fire_ts = compute_next_fixed_ts_after(
                                now_ts,
                                times,
                                weekdays,
                                passed_key.as_deref(),
                            );
                            entry.snoozed = false;
                        }
                        TriggerConfig::Countdown { .. } => {}
                    }
                }
                continue;
            }

            if now_ts >= fire_ts {
                if dnd_active || fullscreen_busy {
                    // Gently push back 5 minutes when in DND or fullscreen presentation
                    entry.next_fire_ts = Some(now_ts + 300);
                    entry.snoozed = true;
                    continue;
                }

                if let TriggerConfig::FixedTime { times, weekdays } = &task.trigger {
                    let fired_slot_key =
                        format_minute_key(fire_ts).or_else(|| format_minute_key(now_ts));
                    if fired_slot_key.is_some()
                        && entry.last_fixed_minute_key == fired_slot_key
                        && !entry.snoozed
                    {
                        entry.next_fire_ts = compute_next_fixed_ts_after(
                            now_ts,
                            times,
                            weekdays,
                            fired_slot_key.as_deref(),
                        );
                        continue;
                    }
                    entry.last_fixed_minute_key = fired_slot_key.clone();
                    entry.next_fire_ts = compute_next_fixed_ts_after(
                        now_ts,
                        times,
                        weekdays,
                        fired_slot_key.as_deref(),
                    );
                    entry.snoozed = false;
                } else if let TriggerConfig::Interval { every_minutes, .. } = &task.trigger {
                    entry.next_fire_ts = Some(now_ts + (*every_minutes as i64).max(1) * 60);
                    entry.snoozed = false;
                } else {
                    entry.next_fire_ts = None;
                    entry.snoozed = false;
                }

                return Some(task.clone());
            }
        }

        None
    }

    fn recalibrate_after_wake(&mut self, now_ts: i64, tasks: &[ReminderTask]) {
        for task in tasks {
            if !task.enabled {
                self.entries.remove(&task.id);
                continue;
            }
            let existing = self.entries.get(&task.id).cloned();
            let updated_entry = match &task.trigger {
                TriggerConfig::Countdown { .. } => {
                    // Never restart a one-shot countdown's full duration on sleep/wake:
                    // keep its original wall-clock deadline (if expired during sleep, fire on wake).
                    if let Some(ex) = existing {
                        if let Some(f_ts) = ex.next_fire_ts {
                            TaskTimerEntry {
                                next_fire_ts: Some(f_ts),
                                snoozed: ex.snoozed,
                                last_fixed_minute_key: None,
                            }
                        } else {
                            ex
                        }
                    } else {
                        TaskTimerEntry {
                            next_fire_ts: compute_initial_fire_ts(now_ts, &task.trigger),
                            snoozed: false,
                            last_fixed_minute_key: None,
                        }
                    }
                }
                TriggerConfig::FixedTime { times, weekdays } => {
                    let prev_key = existing
                        .as_ref()
                        .and_then(|e| e.last_fixed_minute_key.clone());
                    if let Some(ref ex) = existing {
                        if ex.snoozed {
                            if let Some(f_ts) = ex.next_fire_ts {
                                if f_ts > now_ts {
                                    continue;
                                }
                            }
                        }
                    }
                    TaskTimerEntry {
                        next_fire_ts: compute_next_fixed_ts_after(
                            now_ts,
                            times,
                            weekdays,
                            prev_key.as_deref(),
                        ),
                        snoozed: false,
                        last_fixed_minute_key: prev_key,
                    }
                }
                TriggerConfig::Interval { .. } => {
                    // Preserve explicit future snooze across brief sleep; otherwise reset sitting interval
                    if let Some(ref ex) = existing {
                        if ex.snoozed {
                            if let Some(f_ts) = ex.next_fire_ts {
                                if f_ts > now_ts {
                                    continue;
                                }
                            }
                        }
                    }
                    TaskTimerEntry {
                        next_fire_ts: compute_initial_fire_ts(now_ts, &task.trigger),
                        snoozed: false,
                        last_fixed_minute_key: None,
                    }
                }
            };
            self.entries.insert(task.id.clone(), updated_entry);
        }
    }

    pub fn snapshot(
        &self,
        now_ts: i64,
        tasks: &[ReminderTask],
        system_idle_secs: u64,
    ) -> SchedulerSnapshot {
        self.snapshot_localized(now_ts, tasks, system_idle_secs, "zh-CN")
    }

    pub fn snapshot_localized(
        &self,
        now_ts: i64,
        tasks: &[ReminderTask],
        system_idle_secs: u64,
        lang: &str,
    ) -> SchedulerSnapshot {
        self.snapshot_localized_with_stats(now_ts, tasks, system_idle_secs, lang, None)
    }

    pub fn snapshot_localized_with_stats(
        &self,
        now_ts: i64,
        tasks: &[ReminderTask],
        system_idle_secs: u64,
        lang: &str,
        today_stats: Option<&DailyStats>,
    ) -> SchedulerSnapshot {
        let norm_lang = crate::models::normalize_lang(lang);
        let paused_lbl = match norm_lang {
            "zh-TW" => "已暫停",
            "en" => "Paused",
            "ja" => "一時停止中",
            "ko" => "일시정지됨",
            "ru" => "Пауза",
            _ => "已暂停",
        };
        let done_today_lbl = match norm_lang {
            "zh-TW" => "今日已達標",
            "en" => "Done today",
            "ja" => "本日達成",
            "ko" => "오늘 목표 달성",
            "ru" => "Выполнено",
            _ => "今日已达标",
        };
        let pending_lbl = match norm_lang {
            "en" => "Pending",
            "ja" => "待機中",
            "ko" => "대기 중",
            "ru" => "Ожидание",
            _ => "待定",
        };
        let mut statuses = Vec::with_capacity(tasks.len());
        let mut nearest: Option<(String, i64)> = None;

        for task in tasks {
            let eval = evaluate_task_daily_goal(task, today_stats, lang);
            if !task.enabled {
                statuses.push(RuntimeTaskStatus {
                    task_id: task.id.clone(),
                    seconds_remaining: None,
                    next_fire_label: paused_lbl.to_string(),
                    snoozed: false,
                    daily_state: eval.daily_state,
                    progress_current: eval.current,
                    progress_target: eval.target,
                    progress_unit: eval.unit,
                });
                continue;
            }
            if eval.daily_state == DailyTaskState::GoalMetPaused {
                statuses.push(RuntimeTaskStatus {
                    task_id: task.id.clone(),
                    seconds_remaining: None,
                    next_fire_label: done_today_lbl.to_string(),
                    snoozed: false,
                    daily_state: DailyTaskState::GoalMetPaused,
                    progress_current: eval.current,
                    progress_target: eval.target,
                    progress_unit: eval.unit,
                });
                continue;
            }
            if let Some(entry) = self.entries.get(&task.id) {
                if let Some(fire_ts) = entry.next_fire_ts {
                    let rem = (fire_ts - now_ts).max(0);
                    let label = format_remaining_localized(rem, lang);
                    let disp_title =
                        localized_builtin_title(&task.id, &task.title, lang).to_string();
                    if nearest.as_ref().map(|(_, best)| rem < *best).unwrap_or(true) {
                        nearest = Some((disp_title, rem));
                    }
                    statuses.push(RuntimeTaskStatus {
                        task_id: task.id.clone(),
                        seconds_remaining: Some(rem),
                        next_fire_label: label,
                        snoozed: entry.snoozed,
                        daily_state: eval.daily_state,
                        progress_current: eval.current,
                        progress_target: eval.target,
                        progress_unit: eval.unit,
                    });
                    continue;
                }
            }
            statuses.push(RuntimeTaskStatus {
                task_id: task.id.clone(),
                seconds_remaining: None,
                next_fire_label: pending_lbl.to_string(),
                snoozed: false,
                daily_state: eval.daily_state,
                progress_current: eval.current,
                progress_target: eval.target,
                progress_unit: eval.unit,
            });
        }

        let dnd_rem = self
            .dnd_until_ts
            .map(|u| (u - now_ts).max(0))
            .filter(|r| *r > 0);

        SchedulerSnapshot {
            statuses,
            nearest_task_title: nearest.as_ref().map(|(t, _)| t.clone()),
            nearest_seconds: nearest.map(|(_, s)| s),
            dnd_remaining_secs: dnd_rem,
            system_idle_secs,
            screen_locked: self.is_locked(),
            fullscreen_busy: false,
        }
    }
}

pub fn format_remaining_cn(secs: i64) -> String {
    format_remaining_localized(secs, "zh-CN")
}

pub fn format_remaining_localized(secs: i64, lang: &str) -> String {
    let norm = crate::models::normalize_lang(lang);
    if secs < 60 {
        match norm {
            "en" => format!("{secs}s"),
            "ja" => format!("{secs}秒"),
            "ko" => format!("{secs}초"),
            "ru" => format!("{secs} с"),
            _ => format!("{secs}秒"),
        }
    } else if secs < 3600 {
        let m = secs / 60;
        let s = secs % 60;
        format!("{m:02}:{s:02}")
    } else {
        let h = secs / 3600;
        let m = (secs % 3600) / 60;
        match norm {
            "zh-TW" => format!("{h}小時{m:02}分"),
            "en" => format!("{h}h {m:02}m"),
            "ja" => format!("{h}時間{m:02}分"),
            "ko" => format!("{h}시간 {m:02}분"),
            "ru" => format!("{h} ч {m:02} мин"),
            _ => format!("{h}小时{m:02}分"),
        }
    }
}

pub fn format_menubar_short(secs: i64) -> String {
    if secs < 3600 {
        format!(" {:02}:{:02}", secs / 60, secs % 60)
    } else {
        format!(" {}h{:02}m", secs / 3600, (secs % 3600) / 60)
    }
}

fn compute_initial_fire_ts(now_ts: i64, trigger: &TriggerConfig) -> Option<i64> {
    match trigger {
        TriggerConfig::Interval { every_minutes, .. } => {
            Some(now_ts + (*every_minutes as i64).max(1) * 60)
        }
        TriggerConfig::Countdown { duration_minutes } => {
            Some(now_ts + (*duration_minutes as i64).max(1) * 60)
        }
        TriggerConfig::FixedTime { times, weekdays } => {
            compute_next_fixed_ts(now_ts, times, weekdays)
        }
    }
}

fn format_minute_key(ts: i64) -> Option<String> {
    Local
        .timestamp_opt(ts, 0)
        .single()
        .map(|dt| dt.format("%Y-%m-%d %H:%M").to_string())
}

pub fn compute_next_fixed_ts(now_ts: i64, times: &[String], weekdays: &[u8]) -> Option<i64> {
    compute_next_fixed_ts_after(now_ts, times, weekdays, None)
}

pub fn compute_next_fixed_ts_after(
    now_ts: i64,
    times: &[String],
    weekdays: &[u8],
    exclude_minute_key: Option<&str>,
) -> Option<i64> {
    if times.is_empty() || weekdays.is_empty() {
        return None;
    }
    let now_dt: DateTime<Local> = Local.timestamp_opt(now_ts, 0).single()?;
    let mut parsed_times: Vec<NaiveTime> = times
        .iter()
        .filter_map(|s| NaiveTime::parse_from_str(s.trim(), "%H:%M").ok())
        .collect();
    if parsed_times.is_empty() {
        return None;
    }
    parsed_times.sort();
    parsed_times.dedup();

    for day_offset in 0..8i64 {
        let candidate_date = now_dt.date_naive() + chrono::Duration::days(day_offset);
        let iso_weekday = candidate_date.weekday().number_from_monday() as u8; // 1..=7
        if !weekdays.contains(&iso_weekday) {
            continue;
        }
        for nt in &parsed_times {
            let naive_dt = candidate_date.and_time(*nt);
            let Some(local_dt) = Local.from_local_datetime(&naive_dt).earliest() else {
                continue;
            };
            let cand_key = local_dt.format("%Y-%m-%d %H:%M").to_string();
            if exclude_minute_key == Some(cand_key.as_str()) {
                continue;
            }
            let ts = local_dt.timestamp();
            if ts >= now_ts {
                return Some(ts);
            }
        }
    }
    None
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::TaskKind;

    fn sample_interval_task(mins: u32) -> ReminderTask {
        ReminderTask {
            id: "t1".to_string(),
            builtin: false,
            kind: TaskKind::Custom,
            title: "站起来走走".to_string(),
            subtitle: "".to_string(),
            icon: "bell".to_string(),
            enabled: true,
            trigger: TriggerConfig::Interval {
                every_minutes: mins,
                reset_on_idle: true,
            },
            popup_intensity: "hud".to_string(),
            sound: "drop".to_string(),
            selected_mode_id: None,
            custom_workout: None,
            water_ml_step: None,
            custom_training: None,
            daily_goal: None,
        }
    }

    #[test]
    fn interval_task_fires_at_expected_timestamp() {
        let t0 = 1_765_000_000;
        let tasks = vec![sample_interval_task(20)];
        let mut sched = SchedulerEngine::new(t0, &tasks);

        // Step second-by-second up to 1199s: must not fire early
        for ts in (t0 + 1)..(t0 + 1200) {
            assert!(sched.tick(ts, &tasks, 0, 300, true, false, true).is_none());
        }
        // Exactly at 20m (1200s): fires!
        let fired = sched.tick(t0 + 1200, &tasks, 0, 300, true, false, true);
        assert!(fired.is_some());
        assert_eq!(fired.unwrap().id, "t1");
    }

    #[test]
    fn idle_user_resets_interval_and_suppresses_popup() {
        let t0 = 1_765_000_000;
        let tasks = vec![sample_interval_task(20)];
        let mut sched = SchedulerEngine::new(t0, &tasks);

        for ts in (t0 + 1)..(t0 + 1200) {
            let _ = sched.tick(ts, &tasks, 0, 300, true, false, true);
        }
        // User has been idle for 6 minutes right when timer is due -> resets instead of firing
        let fired = sched.tick(t0 + 1200, &tasks, 360, 300, true, false, true);
        assert!(fired.is_none());

        // When user returns 10 seconds later, timer was freshly reset to 20 min
        let snap = sched.snapshot(t0 + 1210, &tasks, 0);
        let rem = snap.nearest_seconds.unwrap();
        assert!(rem > 1100);
    }

    #[test]
    fn sleep_wake_jump_recalibrates_without_popup_storm() {
        let t0 = 1_765_000_000;
        let tasks = vec![sample_interval_task(20)];
        let mut sched = SchedulerEngine::new(t0, &tasks);

        // Simulate 2 hours laptop sleep jump
        let wake_ts = t0 + 7200;
        let fired = sched.tick(wake_ts, &tasks, 0, 300, true, false, true);
        assert!(fired.is_none());
    }

    #[test]
    fn persisted_state_preserves_remaining_timer_and_dnd_across_ota_restart() {
        let t0 = 1_765_000_000;
        let tasks = vec![sample_interval_task(60)];
        let mut sched = SchedulerEngine::new(t0, &tasks);
        sched.set_dnd_minutes(t0 + 3000, Some(30));

        // 55 minutes in (5 minutes = 300s left on 60m task), app saves state and restarts 4s later
        let save_ts = t0 + 3300;
        let saved = sched.export_state(save_ts);

        let restart_ts = save_ts + 4;
        let restored = SchedulerEngine::from_persisted(restart_ts, &tasks, Some(saved));
        let snap = restored.snapshot(restart_ts, &tasks, 0);
        assert_eq!(snap.nearest_seconds, Some(296));
        assert!(snap.dnd_remaining_secs.unwrap() > 1400);
    }

    #[test]
    fn persisted_state_avoids_popup_storm_after_overnight_shutdown() {
        let t0 = 1_765_000_000;
        let tasks = vec![sample_interval_task(20)];
        let sched = SchedulerEngine::new(t0, &tasks);
        let saved = sched.export_state(t0 + 600);

        // Next morning (+10 hours): resets cleanly to full 20m instead of firing immediately
        let morning_ts = t0 + 36_600;
        let mut restored = SchedulerEngine::from_persisted(morning_ts, &tasks, Some(saved));
        assert!(restored.tick(morning_ts, &tasks, 0, 300, true, false, true).is_none());
        let snap = restored.snapshot(morning_ts, &tasks, 0);
        assert_eq!(snap.nearest_seconds, Some(1200));
    }

    #[test]
    fn popup_open_over_45s_does_not_trigger_false_wake_reset() {
        let t0 = 1_765_000_000;
        let mut t2 = sample_interval_task(10); // 600s
        t2.id = "t2".to_string();
        let tasks = vec![sample_interval_task(20), t2];
        let mut sched = SchedulerEngine::new(t0, &tasks);

        // Advance 300s normally (t2 has 300s left)
        for ts in (t0 + 1)..=(t0 + 300) {
            let _ = sched.tick(ts, &tasks, 0, 300, true, false, true);
        }

        // Now a popup stays open for 90s (allow_dequeue = false)
        for ts in (t0 + 301)..=(t0 + 390) {
            assert!(sched.tick(ts, &tasks, 0, 300, true, false, false).is_none());
        }

        // Popup closes at t0 + 391: t2 must still have 209s remaining (NOT reset to 600s!)
        assert!(sched.tick(t0 + 391, &tasks, 0, 300, true, false, true).is_none());
        let snap = sched.snapshot(t0 + 391, &tasks, 0);
        assert_eq!(snap.nearest_seconds, Some(209));
    }

    #[test]
    fn countdown_deadline_preserved_and_fires_after_sleep_wake() {
        let t0 = 1_765_000_000;
        let mut cd = sample_interval_task(10);
        cd.id = "cd-10m".to_string();
        cd.trigger = TriggerConfig::Countdown {
            duration_minutes: 10,
        };
        let tasks = vec![cd];
        let mut sched = SchedulerEngine::new(t0, &tasks);

        // Run for 9 minutes (540s)
        for ts in (t0 + 1)..=(t0 + 540) {
            assert!(sched.tick(ts, &tasks, 0, 300, true, false, true).is_none());
        }

        // Sleep for 3 minutes (180s -> wake at t0 + 720, past the t0 + 600 deadline!)
        let wake_ts = t0 + 720;
        let fired = sched.tick(wake_ts, &tasks, 0, 300, true, false, true);
        assert!(
            fired.is_some(),
            "Expired one-shot countdown must fire on wake instead of restarting 10 minutes"
        );
        assert_eq!(fired.unwrap().id, "cd-10m");
    }

    #[test]
    fn fixed_time_consecutive_minutes_not_skipped_at_mid_minute() {
        let base_dt = Local
            .with_ymd_and_hms(2026, 12, 7, 10, 0, 0)
            .single()
            .unwrap();
        let ts_10_00_00 = base_dt.timestamp();
        let ts_10_00_30 = ts_10_00_00 + 30;
        let weekday = base_dt.weekday().number_from_monday() as u8;

        let mut ft = sample_interval_task(10);
        ft.id = "ft-consecutive".to_string();
        ft.trigger = TriggerConfig::FixedTime {
            times: vec!["10:00".to_string(), "10:01".to_string()],
            weekdays: vec![weekday],
        };
        let tasks = vec![ft.clone()];
        let mut sched = SchedulerEngine::new(ts_10_00_00, &tasks);

        // Fires 10:00 reminder at 10:00:00
        let fired = sched.tick(ts_10_00_00, &tasks, 0, 300, false, false, true);
        assert!(fired.is_some());

        // User completes the 10:00 reminder at 10:00:30 -> next fire MUST be 10:01:00 (30s left, NOT 86370s!)
        sched.mark_completed_or_skipped(ts_10_00_30, &ft);
        let snap = sched.snapshot(ts_10_00_30, &tasks, 0);
        assert_eq!(snap.nearest_seconds, Some(30));
    }

    #[test]
    fn short_screen_lock_freezes_interval_without_draining_or_firing() {
        let t0 = 1_765_000_000;
        let mut hydration = sample_interval_task(20); // 1200s
        hydration.id = "hydration".to_string();
        // Even with reset_on_idle = false and smart_idle_enabled = false (Standard tier),
        // locking the OS screen must freeze the countdown!
        hydration.trigger = TriggerConfig::Interval {
            every_minutes: 20,
            reset_on_idle: false,
        };
        let tasks = vec![hydration];
        let mut sched = SchedulerEngine::new(t0, &tasks);

        // Run unlocked for 19 minutes (1140s -> 60s left)
        for ts in (t0 + 1)..=(t0 + 1140) {
            assert!(sched
                .tick_with_lock(ts, &tasks, 0, 300, false, false, false, true)
                .is_none());
        }
        assert_eq!(sched.snapshot(t0 + 1140, &tasks, 0).nearest_seconds, Some(60));

        // Lock screen for 2 minutes (120s, past original t0 + 1200 deadline, NO system sleep!)
        for ts in (t0 + 1141)..=(t0 + 1260) {
            assert!(sched
                .tick_with_lock(ts, &tasks, ts as u64 - (t0 as u64 + 1140), 300, false, false, true, true)
                .is_none());
        }
        let locked_snap = sched.snapshot(t0 + 1260, &tasks, 120);
        assert!(locked_snap.screen_locked);
        assert_eq!(locked_snap.nearest_seconds, Some(60));

        // Unlock at t0 + 1261: resumes cleanly from 59s and fires at t0 + 1320
        assert!(sched
            .tick_with_lock(t0 + 1261, &tasks, 0, 300, false, false, false, true)
            .is_none());
        let unlocked_snap = sched.snapshot(t0 + 1261, &tasks, 0);
        assert!(!unlocked_snap.screen_locked);
        assert_eq!(unlocked_snap.nearest_seconds, Some(59));

        for ts in (t0 + 1262)..(t0 + 1320) {
            assert!(sched
                .tick_with_lock(ts, &tasks, 0, 300, false, false, false, true)
                .is_none());
        }
        let fired = sched.tick_with_lock(t0 + 1320, &tasks, 0, 300, false, false, false, true);
        assert!(fired.is_some());
    }

    #[test]
    fn long_screen_lock_without_sleep_resets_intervals_and_rolls_stale_fixed_times() {
        let start_dt = Local
            .with_ymd_and_hms(2026, 12, 7, 10, 50, 0)
            .single()
            .unwrap();
        let t0 = start_dt.timestamp();
        let weekday = start_dt.weekday().number_from_monday() as u8;

        let interval_task = sample_interval_task(20); // 1200s
        let mut fixed_task = sample_interval_task(10);
        fixed_task.id = "fixed-slots".to_string();
        fixed_task.trigger = TriggerConfig::FixedTime {
            times: vec!["11:00".to_string(), "14:30".to_string()],
            weekdays: vec![weekday],
        };
        let tasks = vec![interval_task, fixed_task];
        let mut sched = SchedulerEngine::new(t0, &tasks);

        // Lock screen at 10:50:00 and keep computer awake (1s ticks, no hardware sleep) for 40 minutes (until 11:30:00)
        for ts in (t0 + 1)..=(t0 + 2400) {
            assert!(
                sched
                    .tick_with_lock(ts, &tasks, (ts - t0) as u64, 300, false, false, true, true)
                    .is_none(),
                "No popup may fire while screen is locked"
            );
        }

        // Unlock at 11:30:01:
        // 1) Stale 11:00 fixed-time slot (>3m past) must NOT fire upon unlock; it must advance to 14:30 (3h - 1s)
        // 2) 20m interval task must start at a fresh full 20m (1200s) cycle!
        let unlock_ts = t0 + 2401;
        assert!(sched
            .tick_with_lock(unlock_ts, &tasks, 0, 300, false, false, false, true)
            .is_none());
        let snap = sched.snapshot(unlock_ts, &tasks, 0);
        let t1_rem = snap
            .statuses
            .iter()
            .find(|s| s.task_id == "t1")
            .unwrap()
            .seconds_remaining;
        let ft_rem = snap
            .statuses
            .iter()
            .find(|s| s.task_id == "fixed-slots")
            .unwrap()
            .seconds_remaining;
        assert_eq!(t1_rem, Some(1200));
        assert_eq!(ft_rem, Some(3 * 3600 - 1));
    }

    #[test]
    fn one_shot_countdown_expiring_while_locked_waits_for_unlock_to_fire() {
        let t0 = 1_765_000_000;
        let mut cd = sample_interval_task(5);
        cd.id = "cd-5m".to_string();
        cd.trigger = TriggerConfig::Countdown {
            duration_minutes: 5,
        };
        let tasks = vec![cd];
        let mut sched = SchedulerEngine::new(t0, &tasks);

        // Lock screen from 4m (240s) through 7m (420s) without sleeping
        for ts in (t0 + 1)..=(t0 + 240) {
            assert!(sched
                .tick_with_lock(ts, &tasks, 0, 300, false, false, false, true)
                .is_none());
        }
        for ts in (t0 + 241)..=(t0 + 420) {
            assert!(sched
                .tick_with_lock(ts, &tasks, (ts - t0 - 240) as u64, 300, false, false, true, true)
                .is_none());
        }

        // First unlocked tick at 421s surfaces the expired countdown immediately
        let fired = sched.tick_with_lock(t0 + 421, &tasks, 0, 300, false, false, false, true);
        assert_eq!(fired.unwrap().id, "cd-5m");
    }

    #[test]
    fn fullscreen_video_or_game_defers_due_reminders_until_exiting_fullscreen() {
        let t0 = 1_765_000_000;
        let mut eye = sample_interval_task(20); // due at t0 + 1200
        eye.id = "eye".to_string();
        let tasks = vec![eye];
        let mut sched = SchedulerEngine::new(t0, &tasks);

        for ts in (t0 + 1)..(t0 + 1200) {
            assert!(sched
                .tick_with_lock(ts, &tasks, 0, 300, false, true, false, true)
                .is_none());
        }

        // At t0 + 1200 user is watching fullscreen video / playing fullscreen game (`fullscreen_busy = true`):
        // reminder must NOT pop up and must be deferred by 5 minutes (300s, snoozed = true)
        assert!(sched
            .tick_with_lock(t0 + 1200, &tasks, 0, 300, false, true, false, true)
            .is_none());
        let snap = sched.snapshot(t0 + 1200, &tasks, 0);
        assert_eq!(snap.nearest_seconds, Some(300));
        assert!(snap.statuses[0].snoozed);

        // Once user exits fullscreen (`fullscreen_busy = false`) and 300s of 1s ticks elapse, reminder fires normally
        for ts in (t0 + 1201)..(t0 + 1500) {
            assert!(sched
                .tick_with_lock(ts, &tasks, 0, 300, false, false, false, true)
                .is_none());
        }
        let fired = sched.tick_with_lock(t0 + 1500, &tasks, 0, 300, false, false, false, true);
        assert_eq!(fired.unwrap().id, "eye");
    }

    #[test]
    fn daily_quota_goal_stops_reminders_when_met_and_resumes_next_day() {
        use crate::models::{record_ledger_progress, DailyGoalSpec, TaskKind};

        let t0 = 1_765_000_000;
        let mut hydration = sample_interval_task(20);
        hydration.id = "builtin-hydration".to_string();
        hydration.builtin = true;
        hydration.kind = TaskKind::Hydration;
        hydration.daily_goal = Some(DailyGoalSpec::Quota {
            target: 2000,
            unit: "ml".to_string(),
            default_step: 200,
            quick_steps: vec![150, 200, 300],
            stop_when_met: true,
            reset_timer_on_log: true,
            ledger_key: Some("hydration".to_string()),
        });

        let mut eye = sample_interval_task(20);
        eye.id = "builtin-eye-rest".to_string();
        eye.builtin = true;
        eye.kind = TaskKind::EyeRest;

        let tasks = vec![hydration, eye];
        let mut sched = SchedulerEngine::new(t0, &tasks);

        let mut day1_stats = DailyStats::default();
        day1_stats.water_ml = 2000;
        record_ledger_progress(&mut day1_stats, "hydration", 2000, "14:00");

        // Snapshot while goal is met: hydration is GoalMetPaused, excluded from nearest_seconds
        let snap_met =
            sched.snapshot_localized_with_stats(t0 + 600, &tasks, 0, "zh-CN", Some(&day1_stats));
        let hyd_st = snap_met
            .statuses
            .iter()
            .find(|s| s.task_id == "builtin-hydration")
            .unwrap();
        assert_eq!(hyd_st.daily_state, DailyTaskState::GoalMetPaused);
        assert_eq!(hyd_st.seconds_remaining, None);
        assert_eq!(hyd_st.next_fire_label, "今日已达标");
        assert_eq!(hyd_st.progress_current, Some(2000));
        assert_eq!(hyd_st.progress_target, Some(2000));
        assert_eq!(
            snap_met.nearest_task_title.as_deref(),
            Some("20-20-20 远眺护眼")
        );

        // Advance normal awake ticks up to t0 + 1200:
        for ts in ((t0 + 30)..(t0 + 1200)).step_by(30) {
            assert!(sched
                .tick_with_lock_and_stats(
                    ts,
                    &tasks,
                    0,
                    300,
                    false,
                    false,
                    false,
                    true,
                    Some(&day1_stats),
                )
                .is_none());
        }

        // At t0 + 1200 both timers reach fire_ts: hydration is skipped & rolled forward, eye fires
        let fired = sched.tick_with_lock_and_stats(
            t0 + 1200,
            &tasks,
            0,
            300,
            false,
            false,
            false,
            true,
            Some(&day1_stats),
        );
        assert_eq!(fired.unwrap().id, "builtin-eye-rest");

        // Next calendar day (00:00 rollover -> fresh DailyStats): hydration automatically resumes
        let day2_stats = DailyStats::default();
        for ts in ((t0 + 1230)..=(t0 + 1800)).step_by(30) {
            assert!(sched
                .tick_with_lock_and_stats(
                    ts,
                    &tasks,
                    0,
                    300,
                    false,
                    false,
                    false,
                    true,
                    Some(&day2_stats),
                )
                .is_none());
        }
        let snap_day2 =
            sched.snapshot_localized_with_stats(t0 + 1800, &tasks, 0, "en", Some(&day2_stats));
        let hyd_day2 = snap_day2
            .statuses
            .iter()
            .find(|s| s.task_id == "builtin-hydration")
            .unwrap();
        assert_eq!(hyd_day2.daily_state, DailyTaskState::Active);
        assert_eq!(hyd_day2.seconds_remaining, Some(600));

        for ts in ((t0 + 1830)..(t0 + 2400)).step_by(30) {
            assert!(sched
                .tick_with_lock_and_stats(
                    ts,
                    &tasks,
                    0,
                    300,
                    false,
                    false,
                    false,
                    true,
                    Some(&day2_stats),
                )
                .is_none());
        }
        let fired_day2 = sched.tick_with_lock_and_stats(
            t0 + 2400,
            &tasks,
            0,
            300,
            false,
            false,
            false,
            true,
            Some(&day2_stats),
        );
        assert_eq!(fired_day2.unwrap().id, "builtin-hydration");
    }

    #[test]
    fn daily_paced_goal_supports_unlimited_capped_stop_and_continuing_modes() {
        use crate::models::{record_ledger_progress, DailyGoalSpec};

        let t0 = 1_765_000_000;
        let mut unlimited = sample_interval_task(30);
        unlimited.id = "custom-paced-unlimited".to_string();
        unlimited.daily_goal = Some(DailyGoalSpec::Paced {
            target_count: None,
            stop_when_met: true,
            reset_timer_on_log: true,
            ledger_key: None,
        });

        let mut stats = DailyStats::default();
        for _ in 0..10 {
            record_ledger_progress(&mut stats, "custom-paced-unlimited", 1, "15:00");
        }

        let tasks_unlim = vec![unlimited];
        let mut sched = SchedulerEngine::new(t0, &tasks_unlim);
        let snap_unlim =
            sched.snapshot_localized_with_stats(t0 + 900, &tasks_unlim, 0, "zh-CN", Some(&stats));
        assert_eq!(snap_unlim.statuses[0].daily_state, DailyTaskState::Active);
        assert_eq!(snap_unlim.statuses[0].progress_current, Some(10));
        assert_eq!(snap_unlim.statuses[0].progress_target, None);
        for ts in ((t0 + 30)..(t0 + 1800)).step_by(30) {
            assert!(sched
                .tick_with_lock_and_stats(
                    ts,
                    &tasks_unlim,
                    0,
                    300,
                    false,
                    false,
                    false,
                    true,
                    Some(&stats),
                )
                .is_none());
        }
        assert!(sched
            .tick_with_lock_and_stats(
                t0 + 1800,
                &tasks_unlim,
                0,
                300,
                false,
                false,
                false,
                true,
                Some(&stats),
            )
            .is_some());

        // Capped with stop_when_met = true pauses at target_count
        let mut capped_stop = sample_interval_task(30);
        capped_stop.id = "custom-paced-stop".to_string();
        capped_stop.daily_goal = Some(DailyGoalSpec::Paced {
            target_count: Some(3),
            stop_when_met: true,
            reset_timer_on_log: true,
            ledger_key: None,
        });
        for _ in 0..3 {
            record_ledger_progress(&mut stats, "custom-paced-stop", 1, "16:00");
        }
        let tasks_stop = vec![capped_stop];
        let mut sched_stop = SchedulerEngine::new(t0, &tasks_stop);
        for ts in ((t0 + 30)..=(t0 + 1800)).step_by(30) {
            assert!(sched_stop
                .tick_with_lock_and_stats(
                    ts,
                    &tasks_stop,
                    0,
                    300,
                    false,
                    false,
                    false,
                    true,
                    Some(&stats),
                )
                .is_none());
        }

        // Capped with stop_when_met = false reports GoalMetContinuing and keeps reminding
        let mut capped_cont = sample_interval_task(30);
        capped_cont.id = "custom-paced-stop".to_string();
        capped_cont.daily_goal = Some(DailyGoalSpec::Paced {
            target_count: Some(3),
            stop_when_met: false,
            reset_timer_on_log: true,
            ledger_key: None,
        });
        let tasks_cont = vec![capped_cont];
        let mut sched_cont = SchedulerEngine::new(t0, &tasks_cont);
        let snap_cont = sched_cont.snapshot_localized_with_stats(
            t0 + 900,
            &tasks_cont,
            0,
            "en",
            Some(&stats),
        );
        assert_eq!(
            snap_cont.statuses[0].daily_state,
            DailyTaskState::GoalMetContinuing
        );
        for ts in ((t0 + 30)..(t0 + 1800)).step_by(30) {
            assert!(sched_cont
                .tick_with_lock_and_stats(
                    ts,
                    &tasks_cont,
                    0,
                    300,
                    false,
                    false,
                    false,
                    true,
                    Some(&stats),
                )
                .is_none());
        }
        assert!(sched_cont
            .tick_with_lock_and_stats(
                t0 + 1800,
                &tasks_cont,
                0,
                300,
                false,
                false,
                false,
                true,
                Some(&stats),
            )
            .is_some());
    }

    #[test]
    fn manual_log_resets_running_interval_only_when_reset_timer_on_log_enabled() {
        use crate::models::{DailyGoalSpec, TaskKind};

        let t0 = 1_765_000_000;
        let mut hyd = sample_interval_task(45); // 2700s
        hyd.id = "builtin-hydration".to_string();
        hyd.kind = TaskKind::Hydration;
        hyd.daily_goal = Some(DailyGoalSpec::Quota {
            target: 2000,
            unit: "ml".to_string(),
            default_step: 200,
            quick_steps: vec![150, 200, 300],
            stop_when_met: true,
            reset_timer_on_log: true,
            ledger_key: Some("hydration".to_string()),
        });

        let mut no_reset = sample_interval_task(45);
        no_reset.id = "custom-hydration-2".to_string();
        no_reset.daily_goal = Some(DailyGoalSpec::Paced {
            target_count: None,
            stop_when_met: false,
            reset_timer_on_log: false,
            ledger_key: Some("hydration".to_string()),
        });

        let tasks = vec![hyd, no_reset];
        let mut sched = SchedulerEngine::new(t0, &tasks);

        // 20 minutes (1200s) into the 45-minute cycle, user manually logs water
        sched.reset_intervals_for_ledger(t0 + 1200, &tasks, "hydration");
        let snap = sched.snapshot(t0 + 1200, &tasks, 0);
        let hyd_rem = snap
            .statuses
            .iter()
            .find(|s| s.task_id == "builtin-hydration")
            .unwrap()
            .seconds_remaining;
        let no_reset_rem = snap
            .statuses
            .iter()
            .find(|s| s.task_id == "custom-hydration-2")
            .unwrap()
            .seconds_remaining;

        assert_eq!(hyd_rem, Some(2700));
        assert_eq!(no_reset_rem, Some(1500));
    }

    #[test]
    fn awake_thread_stall_preserves_interval_deadline_while_real_sleep_recalibrates() {
        let t0 = 1_765_000_000;
        let tasks = vec![sample_interval_task(20)]; // 1200s
        let mut sched = SchedulerEngine::new(t0, &tasks);

        // Initial tick at t0 with awake uptime = 10_000s
        assert!(sched
            .tick_with_lock_stats_and_awake(
                t0,
                &tasks,
                0,
                300,
                false,
                false,
                false,
                true,
                None,
                Some(10_000),
            )
            .is_none());

        // Advance to t0 + 1150s normally
        assert!(sched
            .tick_with_lock_stats_and_awake(
                t0 + 1150,
                &tasks,
                0,
                300,
                false,
                false,
                false,
                true,
                None,
                Some(11_150),
            )
            .is_none());

        // Simulate a 60s background thread/EcoQoS stall while PC stayed awake (`t0 + 1210`, awake = `11_210`):
        // MUST NOT reset to 20m — task expired 10s ago and MUST fire immediately!
        let fired = sched.tick_with_lock_stats_and_awake(
            t0 + 1210,
            &tasks,
            0,
            300,
            false,
            false,
            false,
            true,
            None,
            Some(11_210),
        );
        assert!(
            fired.is_some(),
            "awake background stall must not trigger sleep/wake reset or drop due reminder"
        );

        // Next cycle is due at t0 + 2410. Now simulate genuine 15-minute system sleep
        // (`now_ts` jumps +1500s to `t0 + 2710`, while unbiased awake time only advanced +3s):
        // MUST recalibrate to a fresh 20m interval without firing a stale popup on wake!
        let after_sleep = sched.tick_with_lock_stats_and_awake(
            t0 + 2710,
            &tasks,
            0,
            300,
            false,
            false,
            false,
            true,
            None,
            Some(11_213),
        );
        assert!(
            after_sleep.is_none(),
            "genuine OS sleep must recalibrate interval without immediate wake popup storm"
        );
        let snap = sched.snapshot(t0 + 2710, &tasks, 0);
        assert_eq!(snap.statuses[0].seconds_remaining, Some(1200));
    }

    #[test]
    fn locked_screen_with_over_45s_awake_tick_freezes_without_draining_or_firing() {
        let t0 = 1_765_000_000;
        let mut task = sample_interval_task(20); // 1200s
        task.trigger = TriggerConfig::Interval {
            every_minutes: 20,
            reset_on_idle: false,
        };
        let tasks = vec![task];
        let mut sched = SchedulerEngine::new(t0, &tasks);

        // Run unlocked up to 1160s (40s remaining)
        assert!(sched
            .tick_with_lock_stats_and_awake(
                t0,
                &tasks,
                0,
                300,
                false,
                false,
                false,
                true,
                None,
                Some(5_000),
            )
            .is_none());
        assert!(sched
            .tick_with_lock_stats_and_awake(
                t0 + 1160,
                &tasks,
                0,
                300,
                false,
                false,
                false,
                true,
                None,
                Some(6_160),
            )
            .is_none());
        assert_eq!(sched.snapshot(t0 + 1160, &tasks, 0).nearest_seconds, Some(40));

        // User locks screen and an awake background tick takes 60s (`t0 + 1220`, awake = `6_220`, past 1200s):
        // must NOT fire while locked and must preserve all 40 remaining seconds!
        assert!(sched
            .tick_with_lock_stats_and_awake(
                t0 + 1220,
                &tasks,
                60,
                300,
                false,
                false,
                true,
                true,
                None,
                Some(6_220),
            )
            .is_none());
        assert_eq!(sched.snapshot(t0 + 1220, &tasks, 60).nearest_seconds, Some(40));
    }
}
