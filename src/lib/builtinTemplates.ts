import {
  CustomWorkoutParams,
  ExerciseGuideInfo,
  TaskKind,
  WorkoutModeSpec,
} from "../types";

export const EXERCISE_GUIDES: Record<string, ExerciseGuideInfo> = {
  kegel: {
    kind: "kegel",
    name: "凯格尔盆底肌训练",
    privacyTitle: "专注呼吸节拍",
    tagline: "久坐男女通用的核心底盘训练 · 强化盆底肌群支撑力与局部微循环",
    whyItMatters:
      "长期久坐超过 6 小时会导致骨盆底肌群长期受压、张力下降与盆腔血液循环变慢。每天 2~3 分钟科学分阶的凯格尔收缩放松训练，能有效激活深层核心底盘肌群（PC 肌），男女皆宜且在办公椅上即可完全隐蔽完成。",
    howToSteps: [
      "找准发力肌群：想象正在排尿时中途『紧急刹住水流』，或控制不排气时向上向内提拉的肌肉感，这就是盆底肌（PC 肌）。",
      "坐姿端正放松：双脚平踩地面，腰背自然舒展，双手正常放在键盘或桌面上。",
      "跟随光圈节拍：『收缩』阶段将盆底肌温柔向内向上提拉；『保持』阶段维持张力但正常顺畅呼吸；『放松』阶段彻底卸力到底，让肌肉充分回弹休息。",
    ],
    cautions: [
      "切忌憋气！全过程保持自然均匀呼吸。",
      "切忌夹紧臀大肌、大腿内侧或用力收紧腹肌——如果坐姿下身体明显上下晃动，说明臀部代偿发力了。",
      "切勿在实际排尿过程中反复练习（仅用于初次寻找发力感），日常训练前建议先排空膀胱。",
    ],
    modes: [
      {
        id: "kegel-starter",
        name: "新手慢肌入门",
        badge: "免费开放",
        proOnly: false,
        summary: "慢缩 3s · 保持 2s · 放松 4s × 8 组（约 72 秒，轻松掌握发力与彻底放松）",
        cycles: 8,
        phases: [
          {
            label: "向上收缩",
            privacyLabel: "吸气聚拢",
            hint: "温柔向内向上提拉盆底肌，保持双肩与臀腿放松",
            privacyHint: "跟随内聚光圈平稳聚拢注意力",
            durationSecs: 3,
            cue: "contract",
          },
          {
            label: "顶峰保持",
            privacyLabel: "静心停留",
            hint: "维持收缩张力，不要憋气，正常呼吸",
            privacyHint: "保持平稳节奏，顺畅呼吸",
            durationSecs: 2,
            cue: "hold",
          },
          {
            label: "彻底放松",
            privacyLabel: "呼气舒展",
            hint: "完全松开盆底肌到底，感受肌群柔软回落",
            privacyHint: "随光圈缓缓舒展放松",
            durationSecs: 4,
            cue: "relax",
          },
        ],
      },
      {
        id: "kegel-endurance",
        name: "标准耐力强化",
        badge: "Pro 进阶",
        proOnly: true,
        summary: "收缩 5s · 保持 5s · 放松 5s × 8 组（2 分钟强化慢肌纤维持久支撑力）",
        cycles: 8,
        phases: [
          {
            label: "渐进收缩",
            privacyLabel: "深吸聚拢",
            hint: "由浅入深稳步提拉至 80% 力度",
            privacyHint: "平稳聚拢核心能量",
            durationSecs: 5,
            cue: "contract",
          },
          {
            label: "耐力保持",
            privacyLabel: "稳态保持",
            hint: "稳定守住高度，腹部与大腿完全放松",
            privacyHint: "维持恒定呼吸节律",
            durationSecs: 5,
            cue: "hold",
          },
          {
            label: "深层放松",
            privacyLabel: "悠长舒展",
            hint: "彻底卸力休息 5 秒，避免肌肉疲劳紧张",
            privacyHint: "完全释放紧绷感",
            durationSecs: 5,
            cue: "relax",
          },
        ],
      },
      {
        id: "kegel-quick",
        name: "快缩爆发激活",
        badge: "Pro 进阶",
        proOnly: true,
        summary: "快速收紧 1s · 快速松开 1s × 16 次（专项唤醒盆底快肌反应速度）",
        cycles: 16,
        phases: [
          {
            label: "有力快收",
            privacyLabel: "轻快聚拢",
            hint: "干脆利落向上提拉一下",
            privacyHint: "跟随节拍向内轻收",
            durationSecs: 1,
            cue: "contract",
          },
          {
            label: "迅速松开",
            privacyLabel: "轻快释放",
            hint: "立即松开回弹，准备下一次",
            privacyHint: "顺势自然释放",
            durationSecs: 1,
            cue: "relax",
          },
        ],
      },
      {
        id: "kegel-custom",
        name: "自由定制节奏",
        badge: "Pro 专属",
        proOnly: true,
        summary: "根据个人进阶阶段自由定义收缩、保持、放松秒数与循环组数",
        cycles: 10,
        phases: [
          {
            label: "向上收缩",
            privacyLabel: "吸气聚拢",
            hint: "按自定义秒数平稳提拉",
            privacyHint: "跟随光圈聚拢",
            durationSecs: 4,
            cue: "contract",
          },
          {
            label: "顶峰保持",
            privacyLabel: "静心停留",
            hint: "保持张力，自然呼吸",
            privacyHint: "维持稳态呼吸",
            durationSecs: 3,
            cue: "hold",
          },
          {
            label: "彻底放松",
            privacyLabel: "呼气舒展",
            hint: "完全放松盆底肌群",
            privacyHint: "随光圈柔和舒展",
            durationSecs: 4,
            cue: "relax",
          },
        ],
      },
    ],
  },

  calf_raise: {
    kind: "calf_raise",
    name: "提踵比目鱼肌激活",
    privacyTitle: "轻节拍激活",
    tagline: "唤醒人体『第二心脏』小腿静脉泵 · 缓解久坐腿胀手脚冰凉与午后犯困",
    whyItMatters:
      "小腿深层的比目鱼肌占小腿肌肉体积不大，却是全身极少数以慢肌氧化代谢为主的『抗疲劳引擎』。休斯顿大学运动生理研究发现，久坐时在桌下做规律的『坐姿比目鱼肌提踵（Soleus Pushup）』，能显著加速全身血糖脂质代谢、把淤积在下肢的静脉血泵回心脏，开会或写代码时也能静默完成。",
    howToSteps: [
      "坐姿模式（桌下无感）：双脚平放地面，膝盖呈约 90°，以前脚掌为支点将脚后跟尽量高高抬起。",
      "顶峰挤压：在最高点感受小腿深层温和酸胀挤压 2 秒。",
      "控制下放：脚后跟有控制地缓缓落回地面，随即开始下一次循环。",
    ],
    cautions: [
      "动作贵在『慢抬、顶峰微停、慢放』，不要靠惯性猛跺脚跟。",
      "如穿高跟鞋建议脱鞋或换平底状态练习，让踝关节走满活动幅度。",
    ],
    modes: [
      {
        id: "calf-seated",
        name: "坐姿桌下比目鱼肌提踵",
        badge: "免费开放",
        proOnly: false,
        summary: "抬起脚跟 2s · 顶峰挤压 2s · 缓落 2s × 15 次（坐着就能促回流抗犯困）",
        cycles: 15,
        phases: [
          {
            label: "抬高脚跟",
            privacyLabel: "节拍上扬",
            hint: "前脚掌踩稳地面，将双脚后跟尽量高高抬起",
            privacyHint: "跟随节拍向上发力",
            durationSecs: 2,
            cue: "contract",
          },
          {
            label: "顶峰挤压",
            privacyLabel: "峰值停留",
            hint: "在最高点停住 2 秒，感受小腿深层泵血",
            privacyHint: "保持顶峰张力",
            durationSecs: 2,
            cue: "hold",
          },
          {
            label: "缓慢落回",
            privacyLabel: "平稳回落",
            hint: "有控制地轻放脚跟触地",
            privacyHint: "轻柔落回起点",
            durationSecs: 2,
            cue: "relax",
          },
        ],
      },
      {
        id: "calf-standing",
        name: "站姿双腿强力泵血提踵",
        badge: "Pro 进阶",
        proOnly: true,
        summary: "起身扶桌提踵 2s · 停顿 3s · 慢放 2s × 12 次（自重负荷更强，顺带拉伸久坐髋部）",
        cycles: 12,
        phases: [
          {
            label: "站姿提踵",
            privacyLabel: "节拍上扬",
            hint: "起身自然站立，手指轻扶桌沿，踮起双脚脚尖",
            privacyHint: "平稳向上提拉",
            durationSecs: 2,
            cue: "contract",
          },
          {
            label: "顶峰收紧",
            privacyLabel: "峰值停留",
            hint: "脚跟保持最高点 3 秒，身体呈一条挺拔直线",
            privacyHint: "稳住核心与重心",
            durationSecs: 3,
            cue: "hold",
          },
          {
            label: "离心慢放",
            privacyLabel: "平稳回落",
            hint: "缓慢下放脚跟落地，舒展跟腱",
            privacyHint: "柔和回落放松",
            durationSecs: 2,
            cue: "relax",
          },
        ],
      },
    ],
  },

  eye_rest: {
    kind: "eye_rest",
    name: "20-20-20 护眼远眺",
    privacyTitle: "视觉小憩",
    tagline: "美国眼科学会推荐黄金法则 · 每 20 分钟远望 6 米外 20 秒",
    whyItMatters:
      "紧盯近处显示器时，眼内睫状肌长期处于痉挛收缩状态，且眨眼频率会不自觉下降 60% 以上，引发干眼、酸胀与假性近视加深。远眺 6 米（20 英尺）以外的景物只需 20 秒，就能让睫状肌完全解除悬韧带紧张。",
    howToSteps: [
      "提醒弹出后点击开始，无需一直盯着倒计时数字。",
      "转头看向窗外远处的树冠、建筑轮廓或办公室最远端墙角，顺便刻意多眨眼 3~5 次。",
      "听到柔和的完成和弦音后，再把视线轻松移回屏幕即可！",
    ],
    cautions: [
      "远眺时不要改刷手机（看手机距离更近，睫状肌反而更累）。",
    ],
    modes: [
      {
        id: "eye-standard",
        name: "经典 20 秒远眺放松",
        badge: "免费开放",
        proOnly: false,
        summary: "远望 6 米外景物 20 秒 + 多眨眼润泽角膜（听结束音回看屏幕）",
        cycles: 1,
        phases: [
          {
            label: "远眺窗外 6 米外",
            privacyLabel: "远眺放松",
            hint: "移开视线看向远处，深呼吸并柔和眨眼，听提示音再回看屏幕",
            privacyHint: "放松眼部焦点，听声音提示结束",
            durationSecs: 20,
            cue: "focus",
          },
        ],
      },
      {
        id: "eye-orbit",
        name: "45 秒眼球环视与闭目温养",
        badge: "Pro 进阶",
        proOnly: true,
        summary: "远眺 15s → 眼球顺/逆时针轻柔转动 15s → 闭目养神 15s（深度缓解干涩酸胀）",
        cycles: 1,
        phases: [
          {
            label: "极目远眺",
            privacyLabel: "远景定焦",
            hint: "凝视窗外最远处绿植或天际线，解除睫状肌紧张",
            privacyHint: "视线投向最远处",
            durationSecs: 15,
            cue: "focus",
          },
          {
            label: "上下左右慢速环视",
            privacyLabel: "视野舒展",
            hint: "头部不动，眼球轻柔向左上右下画大圆，舒展眼外肌",
            privacyHint: "轻柔活动眼周肌群",
            durationSecs: 15,
            cue: "contract",
          },
          {
            label: "闭目温养润泽",
            privacyLabel: "闭目静息",
            hint: "轻轻闭上双眼 15 秒，让泪膜均匀覆盖角膜，听完成音睁眼",
            privacyHint: "轻阖双眼静候提示音",
            durationSecs: 15,
            cue: "relax",
          },
        ],
      },
    ],
  },

  standing: {
    kind: "standing",
    name: "起身站立 & 颈肩复位",
    privacyTitle: "姿态舒展",
    tagline: "告别『乌龟颈』与圆肩驼背 · 60 秒恢复颈胸椎自然生理曲度",
    whyItMatters:
      "专注看屏幕时头部每向前探出 2.5 厘米，颈椎承受的负荷就会翻倍增加约 4.5 公斤。每坐满 1 小时起身做一次『收下巴颈深屈肌激活 + 斜方肌侧倾舒展』，能立竿见影消除肩颈僵硬。",
    howToSteps: [
      "离开座椅自然站立，双肩下沉远离耳朵。",
      "收下巴复位：视线平视前方，把下巴水平向后平移（挤出双下巴感），感受后脑勺向上延伸。",
      "左右斜方肌舒展：头部轻柔偏向一侧，对侧肩膀自然下沉，换边重复。",
    ],
    cautions: [
      "颈部拉伸切忌快速猛烈甩脖子或大幅度后仰挤压颈椎。",
    ],
    modes: [
      {
        id: "neck-reset",
        name: "60 秒起身收下巴与斜方肌舒展",
        badge: "免费开放",
        proOnly: false,
        summary: "收下巴复位 15s → 左侧颈肩拉伸 15s → 右侧颈肩拉伸 15s → 扩胸深呼吸 15s",
        cycles: 1,
        phases: [
          {
            label: "起身 & 水平收下巴",
            privacyLabel: "姿态回正",
            hint: "站直身体，下巴水平向后微收，感受颈后温和拉长",
            privacyHint: "挺拔脊柱，双肩自然下沉",
            durationSecs: 15,
            cue: "contract",
          },
          {
            label: "右侧颈肩舒展",
            privacyLabel: "左侧倾舒展",
            hint: "左耳轻找左肩，右肩下沉，感受右侧斜方肌舒展",
            privacyHint: "轻柔侧倾，深长呼吸",
            durationSecs: 15,
            cue: "hold",
          },
          {
            label: "左侧颈肩舒展",
            privacyLabel: "右侧倾舒展",
            hint: "右耳轻找右肩，左肩下沉，均匀呼吸",
            privacyHint: "换侧轻柔舒展",
            durationSecs: 15,
            cue: "hold",
          },
          {
            label: "十指交扣扩胸展肩",
            privacyLabel: "开胸深呼吸",
            hint: "双手背后或胸前打开肩胛骨，深吸慢呼两次",
            privacyHint: "舒展胸廓，慢速呼气",
            durationSecs: 15,
            cue: "relax",
          },
        ],
      },
    ],
  },
};

export function resolveWorkoutMode(
  kind: TaskKind,
  modeId?: string | null,
  customParams?: CustomWorkoutParams | null
): WorkoutModeSpec | null {
  const guide = EXERCISE_GUIDES[kind];
  if (!guide) return null;

  const found =
    guide.modes.find((m) => m.id === modeId) ?? guide.modes[0] ?? null;
  if (!found) return null;

  if (found.id === "kegel-custom" && customParams) {
    return {
      ...found,
      cycles: Math.max(1, customParams.cycles),
      summary: `自定义：收缩 ${customParams.contract_secs}s · 保持 ${customParams.hold_secs}s · 放松 ${customParams.relax_secs}s × ${customParams.cycles} 组`,
      phases: [
        {
          ...found.phases[0],
          durationSecs: Math.max(1, customParams.contract_secs),
        },
        ...(customParams.hold_secs > 0
          ? [
              {
                ...found.phases[1],
                durationSecs: customParams.hold_secs,
              },
            ]
          : []),
        {
          ...found.phases[2],
          durationSecs: Math.max(1, customParams.relax_secs),
        },
      ],
    };
  }

  return found;
}

export const WEEKDAY_LABELS: { day: number; short: string; full: string }[] = [
  { day: 1, short: "一", full: "周一" },
  { day: 2, short: "二", full: "周二" },
  { day: 3, short: "三", full: "周三" },
  { day: 4, short: "四", full: "周四" },
  { day: 5, short: "五", full: "周五" },
  { day: 6, short: "六", full: "周六" },
  { day: 7, short: "日", full: "周日" },
];
