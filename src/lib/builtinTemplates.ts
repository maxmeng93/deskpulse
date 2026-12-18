import type {
  AppLocale,
  CustomWorkoutParams,
  ExerciseGuideInfo,
  OfficePresetSpec,
  TaskKind,
  WorkoutModeSpec,
} from "../types";
import { EXERCISE_GUIDES_JA, OFFICE_PRESETS_JA } from "./templates/ja";
import { EXERCISE_GUIDES_KO, OFFICE_PRESETS_KO } from "./templates/ko";
import { EXERCISE_GUIDES_RU, OFFICE_PRESETS_RU } from "./templates/ru";
import {
  EXERCISE_GUIDES_ZH_TW,
  OFFICE_PRESETS_ZH_TW,
} from "./templates/zh-TW";

const EXERCISE_GUIDES_ZH: Record<string, ExerciseGuideInfo> = {
  cervical: {
    kind: "cervical",
    name: "颈椎复位",
    privacyTitle: "轴向复位",
    tagline: "坐姿唤醒深层颈屈肌，平衡探颈前倾负荷",
    whyItMatters:
      "头部每前探 2.5cm，颈椎负荷约增加一倍。水平收下巴与静力抗阻可在零关节磨损下恢复头颈中立轴线。",
    howToSteps: [
      "视线平视，下巴水平向后平移，使耳垂回到肩峰正上方。",
      "等长抗阻时掌根与头部温和相抵，头部保持静止不晃动。",
      "侧倾拉伸时对侧肩膀主动下沉，保持平稳呼吸。",
    ],
    cautions: [
      "避免快速绕环甩头或大幅度后仰挤压颈后关节。",
      "抗阻发力控制在 30%–40%，若手臂发麻应立即停止。",
    ],
    modes: [
      {
        id: "cervical-chintuck",
        name: "麦肯基收下巴",
        badge: "基础",
        summary: "后收 5s · 回正 3s × 6 组",
        cycles: 6,
        phases: [
          {
            label: "水平收下巴",
            privacyLabel: "轴向回正",
            hint: "平视前方，下巴水平后移，后脑勺向上轻顶",
            privacyHint: "挺拔颈后，平稳呼吸",
            durationSecs: 5,
            cue: "contract",
          },
          {
            label: "舒缓归位",
            privacyLabel: "柔和放松",
            hint: "卸除紧绷，保持端正坐姿",
            privacyHint: "双肩自然下沉",
            durationSecs: 3,
            cue: "relax",
          },
        ],
      },
      {
        id: "cervical-isometric",
        name: "四向等长抗阻",
        badge: "进阶",
        summary: "前 / 后 / 左 / 右静力对抗各 6s × 2 轮",
        cycles: 2,
        phases: [
          {
            label: "前额静力对抗",
            privacyLabel: "前向稳态",
            hint: "掌根抵住前额温和相抗，头部保持不动",
            privacyHint: "维持静态张力，勿憋气",
            durationSecs: 6,
            cue: "hold",
          },
          {
            label: "脑后静力对抗",
            privacyLabel: "后向稳态",
            hint: "双手托住后脑勺向后轻靠发力",
            privacyHint: "沉肩稳住呼吸",
            durationSecs: 6,
            cue: "hold",
          },
          {
            label: "左侧静力对抗",
            privacyLabel: "左向稳态",
            hint: "左手抵住左侧头部，头颈保持垂直中立",
            privacyHint: "均匀发力保持",
            durationSecs: 6,
            cue: "hold",
          },
          {
            label: "右侧静力对抗",
            privacyLabel: "右向稳态",
            hint: "右手抵住右侧头部，感受颈侧深层支撑",
            privacyHint: "平稳保持后放松",
            durationSecs: 6,
            cue: "hold",
          },
        ],
      },
      {
        id: "cervical-stretch",
        name: "斜方肌与肩胛提肌拉伸",
        badge: "进阶",
        summary: "左右侧倾各 15s + 左右 45° 低头各 15s",
        cycles: 1,
        phases: [
          {
            label: "右侧上斜方肌拉伸",
            privacyLabel: "左侧轻倾",
            hint: "左耳轻找左肩，右肩下沉远离耳朵",
            privacyHint: "舒展颈肩右侧",
            durationSecs: 15,
            cue: "relax",
          },
          {
            label: "左侧上斜方肌拉伸",
            privacyLabel: "右侧轻倾",
            hint: "右耳轻找右肩，左肩自然下沉",
            privacyHint: "换侧温和舒展",
            durationSecs: 15,
            cue: "relax",
          },
          {
            label: "右侧肩胛提肌拉伸",
            privacyLabel: "左前低头",
            hint: "转向左腋下 45° 微低头，舒展右颈根",
            privacyHint: "深慢呼吸不弹振",
            durationSecs: 15,
            cue: "focus",
          },
          {
            label: "左侧肩胛提肌拉伸",
            privacyLabel: "右前低头",
            hint: "转向右腋下 45° 微低头，左肩下坠放松",
            privacyHint: "缓慢呼气回正",
            durationSecs: 15,
            cue: "focus",
          },
        ],
      },
      {
        id: "cervical-suboccipital",
        name: "枕下肌群静压松解",
        badge: "进阶",
        summary: "托颅底定位 6s → 微收下巴静压 24s → 缓松回正 8s",
        cycles: 1,
        phases: [
          {
            label: "双手托颅底定位",
            privacyLabel: "颅底定位",
            hint: "十指轻扣托后脑，拇指抵住颅底两侧凹陷处",
            privacyHint: "双手托稳后脑，双肩下沉",
            durationSecs: 6,
            cue: "contract",
          },
          {
            label: "微收下巴静压松解",
            privacyLabel: "静压深呼",
            hint: "头微后靠向拇指腹，深慢呼吸融化后脑紧绷",
            privacyHint: "维持温和指压，绵长呼气",
            durationSecs: 24,
            cue: "hold",
          },
          {
            label: "卸力沉肩归位",
            privacyLabel: "轻盈回正",
            hint: "缓慢松开双手，感受后脑与眼眶松弛",
            privacyHint: "自然回正，平视前方",
            durationSecs: 8,
            cue: "relax",
          },
        ],
      },
    ],
  },

  kegel: {
    kind: "kegel",
    name: "凯格尔盆底训练",
    privacyTitle: "呼吸节律",
    tagline: "坐姿隐蔽激活盆底核心肌群，改善盆腔微循环",
    whyItMatters:
      "长时间久坐使盆底肌持续受压、张力下降。分阶节律收放能针对性强化深层盆底支撑力，坐姿即可静默完成。",
    howToSteps: [
      "双脚平踩地面，腰背自然立直，腹部与大腿保持放松。",
      "收缩时向内向上温和提拉盆底肌；保持阶段正常呼吸。",
      "放松阶段彻底卸力到底，使肌群充分回落恢复。",
    ],
    cautions: [
      "全程自然呼吸，切勿憋气或夹紧臀腿代偿。",
      "练习前建议排空膀胱，切勿在排尿中途反复练习。",
    ],
    modes: [
      {
        id: "kegel-starter",
        name: "慢肌基础节律",
        badge: "基础",
        summary: "收缩 3s · 保持 2s · 放松 4s × 8 组",
        cycles: 8,
        phases: [
          {
            label: "向内提拉",
            privacyLabel: "吸气聚拢",
            hint: "向内向上温和收紧盆底肌，臀腹放松",
            privacyHint: "随光圈平稳内聚",
            durationSecs: 3,
            cue: "contract",
          },
          {
            label: "顶峰保持",
            privacyLabel: "稳态停留",
            hint: "维持收缩张力，顺畅呼吸",
            privacyHint: "保持节律，自然呼吸",
            durationSecs: 2,
            cue: "hold",
          },
          {
            label: "彻底放松",
            privacyLabel: "呼气舒展",
            hint: "完全卸力回落，充分休息",
            privacyHint: "随光圈柔和舒展",
            durationSecs: 4,
            cue: "relax",
          },
        ],
      },
      {
        id: "kegel-endurance",
        name: "耐力强化",
        badge: "进阶",
        summary: "收缩 5s · 保持 5s · 放松 5s × 8 组",
        cycles: 8,
        phases: [
          {
            label: "渐进收缩",
            privacyLabel: "深吸聚拢",
            hint: "稳步提拉至约 80% 力度",
            privacyHint: "平稳聚拢注意力",
            durationSecs: 5,
            cue: "contract",
          },
          {
            label: "耐力保持",
            privacyLabel: "稳态保持",
            hint: "稳定维持张力，双肩与大腿放松",
            privacyHint: "保持均匀呼吸",
            durationSecs: 5,
            cue: "hold",
          },
          {
            label: "深层放松",
            privacyLabel: "悠长舒展",
            hint: "彻底松开休息 5 秒",
            privacyHint: "完全释放张力",
            durationSecs: 5,
            cue: "relax",
          },
        ],
      },
      {
        id: "kegel-quick",
        name: "快肌脉冲",
        badge: "进阶",
        summary: "快收 1s · 快放 1s × 16 次",
        cycles: 16,
        phases: [
          {
            label: "快速提拉",
            privacyLabel: "轻快聚拢",
            hint: "干脆向上收紧",
            privacyHint: "随节拍轻收",
            durationSecs: 1,
            cue: "contract",
          },
          {
            label: "迅速回放",
            privacyLabel: "轻快释放",
            hint: "立即松开回弹",
            privacyHint: "顺势释放",
            durationSecs: 1,
            cue: "relax",
          },
        ],
      },
      {
        id: "kegel-custom",
        name: "自定义节律",
        badge: "进阶",
        summary: "自由设定收缩、保持、放松秒数与循环组数",
        cycles: 10,
        phases: [
          {
            label: "向内提拉",
            privacyLabel: "吸气聚拢",
            hint: "按设定秒数平稳提拉",
            privacyHint: "随光圈聚拢",
            durationSecs: 4,
            cue: "contract",
          },
          {
            label: "顶峰保持",
            privacyLabel: "稳态停留",
            hint: "维持张力，自然呼吸",
            privacyHint: "维持稳态呼吸",
            durationSecs: 3,
            cue: "hold",
          },
          {
            label: "彻底放松",
            privacyLabel: "呼气舒展",
            hint: "完全放松盆底肌群",
            privacyHint: "柔和舒展放松",
            durationSecs: 4,
            cue: "relax",
          },
        ],
      },
    ],
  },

  calf_raise: {
    kind: "calf_raise",
    name: "比目鱼肌提踵",
    privacyTitle: "节拍激活",
    tagline: "启动小腿静脉泵，缓解久坐下肢淤胀与午后困倦",
    whyItMatters:
      "深层比目鱼肌富含慢肌氧化纤维。规律提踵能将下肢淤积静脉血泵回心脏，并提升久坐状态下的血糖脂质代谢。",
    howToSteps: [
      "坐姿屈膝约 90°，以前脚掌踩稳地面，脚后跟尽量抬高。",
      "在最高点停顿挤压 2 秒，感受小腿深层收紧。",
      "有控制地缓慢下放脚跟触地。",
    ],
    cautions: ["慢抬慢放，避免借助惯性猛跺脚跟。"],
    modes: [
      {
        id: "calf-seated",
        name: "坐姿桌下提踵",
        badge: "基础",
        summary: "抬跟 2s · 挤压 2s · 缓落 2s × 15 次",
        cycles: 15,
        phases: [
          {
            label: "抬高脚跟",
            privacyLabel: "节拍上扬",
            hint: "前脚掌踩稳，双脚后跟尽量抬高",
            privacyHint: "随节拍向上发力",
            durationSecs: 2,
            cue: "contract",
          },
          {
            label: "顶峰挤压",
            privacyLabel: "峰值停留",
            hint: "最高点停留 2 秒，收紧小腿深层",
            privacyHint: "保持顶峰张力",
            durationSecs: 2,
            cue: "hold",
          },
          {
            label: "缓慢回落",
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
        name: "站姿双腿提踵",
        badge: "进阶",
        summary: "提踵 2s · 停顿 3s · 慢放 2s × 12 次",
        cycles: 12,
        phases: [
          {
            label: "站姿提踵",
            privacyLabel: "节拍上扬",
            hint: "起身轻扶桌沿，踮起双脚脚尖",
            privacyHint: "平稳向上提拉",
            durationSecs: 2,
            cue: "contract",
          },
          {
            label: "顶峰收紧",
            privacyLabel: "峰值停留",
            hint: "保持最高点 3 秒，身体挺拔成直线",
            privacyHint: "稳住核心重心",
            durationSecs: 3,
            cue: "hold",
          },
          {
            label: "离心慢放",
            privacyLabel: "平稳回落",
            hint: "缓慢下放脚跟，温和舒展跟腱",
            privacyHint: "柔和回落放松",
            durationSecs: 2,
            cue: "relax",
          },
        ],
      },
    ],
  },

  wrist: {
    kind: "wrist",
    name: "腕指腱鞘舒缓",
    privacyTitle: "腕指放松",
    tagline: "释放腕管压力，润滑屈指肌腱与正中神经",
    whyItMatters:
      "高频键鼠操作使前臂屈肌持续紧张、腕管压力升高。伸屈腕对拉配合肌腱滑动可有效缓解腕指僵硬。",
    howToSteps: [
      "胸前合十缓压伸腕，再手背相对轻压放松伸肌。",
      "五指依次握拳再充分扇形张开，滑动屈指肌腱。",
      "十指轻扣慢速画圆活动腕关节。",
    ],
    cautions: ["拉伸至温和酸胀即可，避免暴力扳压关节。"],
    modes: [
      {
        id: "wrist-carpal",
        name: "腕管减压与肌腱滑动",
        badge: "基础",
        summary: "伸腕 12s → 屈腕 12s → 指节开合 12s → 绕腕 12s",
        cycles: 1,
        phases: [
          {
            label: "合十下压伸腕",
            privacyLabel: "内侧舒展",
            hint: "掌心合十手腕缓降，拉伸小臂内侧",
            privacyHint: "温和保持舒展",
            durationSecs: 12,
            cue: "contract",
          },
          {
            label: "手背相对屈腕",
            privacyLabel: "外侧舒展",
            hint: "手背轻贴指尖朝下，放松前臂外侧",
            privacyHint: "沉肩轻柔屈腕",
            durationSecs: 12,
            cue: "hold",
          },
          {
            label: "握拳与扇形展指",
            privacyLabel: "指节律动",
            hint: "握紧拳头再充分张开五指，反复 5 次",
            privacyHint: "随节拍张合手指",
            durationSecs: 12,
            cue: "focus",
          },
          {
            label: "十指交扣绕腕",
            privacyLabel: "关节环绕",
            hint: "顺逆时针柔和画圆活动腕部",
            privacyHint: "轻柔环绕腕关节",
            durationSecs: 12,
            cue: "relax",
          },
        ],
      },
      {
        id: "wrist-nerve",
        name: "正中神经滑动",
        badge: "进阶",
        summary: "侧展勾腕 4s · 屈肘垂腕 4s × 6 组",
        cycles: 6,
        phases: [
          {
            label: "展臂立掌伸腕",
            privacyLabel: "远端舒展",
            hint: "手臂微向侧展，掌心向外勾腕",
            privacyHint: "动作柔和勿强拉",
            durationSecs: 4,
            cue: "contract",
          },
          {
            label: "屈肘垂腕回松",
            privacyLabel: "近端回松",
            hint: "微屈肘、手腕自然垂落放松",
            privacyHint: "卸除手臂张力",
            durationSecs: 4,
            cue: "relax",
          },
        ],
      },
      {
        id: "wrist-ulnar-thumb",
        name: "尺神经滑动与拇指减压",
        badge: "进阶",
        summary: "左/右尺神经滑动各 12s → 拇指 C 字外展对指 16s",
        cycles: 1,
        phases: [
          {
            label: "左侧尺神经滑动",
            privacyLabel: "左臂滑动",
            hint: "左臂屈肘立掌移向耳侧，缓解肘管小指侧发麻",
            privacyHint: "沉肩柔和屈肘滑动",
            durationSecs: 12,
            cue: "contract",
          },
          {
            label: "右侧尺神经滑动",
            privacyLabel: "右臂滑动",
            hint: "右臂屈肘立掌移向耳侧，动作轻缓勿强拉",
            privacyHint: "换侧温和滑动尺神经",
            durationSecs: 12,
            cue: "contract",
          },
          {
            label: "拇指 C 字外展与对指",
            privacyLabel: "拇指舒展",
            hint: "拇指张开呈 C 字再轻触小指根部，反复 5 次",
            privacyHint: "舒展拇指桡侧腱鞘",
            durationSecs: 16,
            cue: "focus",
          },
        ],
      },
    ],
  },

  upper_back: {
    kind: "upper_back",
    name: "肩背展开",
    privacyTitle: "肩背舒展",
    tagline: "激活菱形肌与中下斜方肌，打开内扣胸廓",
    whyItMatters:
      "双手前伸办公使胸肌缩短、上背肌群被拉长乏力。W 字外旋后夹可收回圆肩，缓解肩胛骨内侧酸痛。",
    howToSteps: [
      "坐直沉肩，双臂屈肘抬起呈 W 形，拇指朝后。",
      "向后向下夹紧两侧肩胛骨，顶峰停留 3 秒。",
      "吸气柔和回放，保持颈部修长不耸肩。",
    ],
    cautions: ["切忌耸肩代偿或过度挺腹折腰。"],
    modes: [
      {
        id: "upper-w-squeeze",
        name: "坐姿 W 字夹背",
        badge: "基础",
        summary: "外旋后夹 3s · 回放 2s × 8 组",
        cycles: 8,
        phases: [
          {
            label: "W 字外旋夹肩胛",
            privacyLabel: "向后收拢",
            hint: "拇指朝后，向后向下夹紧肩胛骨缝",
            privacyHint: "沉肩夹背展胸",
            durationSecs: 3,
            cue: "contract",
          },
          {
            label: "柔和回正",
            privacyLabel: "舒缓回正",
            hint: "双臂自然回位，顺畅吸气",
            privacyHint: "放松上背张力",
            durationSecs: 2,
            cue: "relax",
          },
        ],
      },
      {
        id: "upper-catcow",
        name: "坐姿猫牛式延展",
        badge: "进阶",
        summary: "吸气展胸 4s · 呼气拱背 4s × 6 组",
        cycles: 6,
        phases: [
          {
            label: "吸气挺胸开肩",
            privacyLabel: "吸气展胸",
            hint: "双手扶膝，胸口向前上方打开",
            privacyHint: "深吸舒展胸廓",
            durationSecs: 4,
            cue: "contract",
          },
          {
            label: "呼气含胸松背",
            privacyLabel: "呼气松背",
            hint: "缓慢呼气微低头，向两侧拉开肩胛骨",
            privacyHint: "呼气延展后背",
            durationSecs: 4,
            cue: "relax",
          },
        ],
      },
    ],
  },

  eye_rest: {
    kind: "eye_rest",
    name: "20-20-20 远眺护眼",
    privacyTitle: "视觉小憩",
    tagline: "每 20 分钟远望 6 米外 20 秒，解除睫状肌紧张",
    whyItMatters:
      "近距离盯屏使睫状肌持续收缩且眨眼频率下降逾 60%。远眺 6 米外景物 20 秒即可快速放松晶状体调节。",
    howToSteps: [
      "移开屏幕视线，看向窗外或室内 6 米外远景。",
      "自然深呼吸并完整眨眼 3–5 次，听到结束音再回看屏幕。",
    ],
    cautions: ["远眺期间请勿低头查看手机。"],
    modes: [
      {
        id: "eye-standard",
        name: "20 秒远眺放松",
        badge: "基础",
        summary: "远望 6 米外 20 秒，听结束音返回",
        cycles: 1,
        phases: [
          {
            label: "远望 6 米外景物",
            privacyLabel: "远眺放松",
            hint: "视线离开屏幕看远处，柔和眨眼，听提示音结束",
            privacyHint: "放松眼部焦点，静候提示音",
            durationSecs: 20,
            cue: "focus",
          },
        ],
      },
      {
        id: "eye-orbit",
        name: "眼球环视与闭目温养",
        badge: "进阶",
        summary: "远眺 15s → 环视 15s → 闭目养神 15s",
        cycles: 1,
        phases: [
          {
            label: "极目远眺",
            privacyLabel: "远景定焦",
            hint: "凝视最远处景物，解除睫状肌痉挛",
            privacyHint: "视线投向远处",
            durationSecs: 15,
            cue: "focus",
          },
          {
            label: "慢速眼球环视",
            privacyLabel: "视野舒展",
            hint: "头部不动，眼球缓慢顺逆时针画圆",
            privacyHint: "轻柔活动眼周",
            durationSecs: 15,
            cue: "contract",
          },
          {
            label: "闭目润泽",
            privacyLabel: "闭目静息",
            hint: "轻阖双眼 15 秒，听完成和弦睁眼",
            privacyHint: "轻闭双眼静候提示音",
            durationSecs: 15,
            cue: "relax",
          },
        ],
      },
      {
        id: "eye-focus-palm",
        name: "远近变焦与搓掌温敷",
        badge: "进阶",
        summary: "30cm 近焦 5s · 6m 远焦 5s × 3 轮 → 搓掌暗敷 15s",
        cycles: 1,
        phases: [
          {
            label: "近点定焦 (30cm)",
            privacyLabel: "近距定焦",
            hint: "凝视面前约 30cm 处指尖或笔尖，保持清晰对焦",
            privacyHint: "定焦近处目标 5 秒",
            durationSecs: 5,
            cue: "contract",
          },
          {
            label: "远景切换 (6m+)",
            privacyLabel: "远景释放",
            hint: "视线迅速投向 6 米外远景，松开晶状体调节",
            privacyHint: "切换至最远处景物",
            durationSecs: 5,
            cue: "focus",
          },
          {
            label: "二次近点定焦",
            privacyLabel: "近距定焦",
            hint: "视线回到 30cm 近点清晰定焦 5 秒",
            privacyHint: "回到近点稳态对焦",
            durationSecs: 5,
            cue: "contract",
          },
          {
            label: "二次远景切换",
            privacyLabel: "远景释放",
            hint: "再次投向 6 米外远景，柔和眨眼",
            privacyHint: "放松眼周投向远处",
            durationSecs: 5,
            cue: "focus",
          },
          {
            label: "三次近点定焦",
            privacyLabel: "近距定焦",
            hint: "第三次定焦 30cm 近点，锻炼睫状肌弹性",
            privacyHint: "近距清晰定焦",
            durationSecs: 5,
            cue: "contract",
          },
          {
            label: "三次远景切换",
            privacyLabel: "远景释放",
            hint: "切向最远处定焦放松 5 秒",
            privacyHint: "远景定焦放松",
            durationSecs: 5,
            cue: "focus",
          },
          {
            label: "搓掌暗敷眼眶",
            privacyLabel: "温热静养",
            hint: "搓热掌心轻覆闭合眼眶（勿压眼球），听音结束",
            privacyHint: "温掌覆眼静候提示音",
            durationSecs: 15,
            cue: "relax",
          },
        ],
      },
    ],
  },

  standing: {
    kind: "standing",
    name: "腰椎减压与唤臀",
    privacyTitle: "起身舒展",
    tagline: "卸载坐姿腰椎间盘压力，唤醒休眠臀肌",
    whyItMatters:
      "前倾坐姿下腰椎负荷约为站立位的 1.5 倍，同时臀肌受压失活。起身温和后展与收臀可快速恢复腰骶张力平衡。",
    howToSteps: [
      "起身双脚与肩同宽，双手托后腰温和挺胸后展。",
      "交替向后轻抬腿并主动收紧臀部 3–5 秒。",
      "不便起身时可切换坐姿骨盆滚动与 4 字拉臀模式。",
    ],
    cautions: ["温和延展胸腰段，切勿猛烈折腰或屏气。"],
    modes: [
      {
        id: "lumbar-standing",
        name: "起身托腰与唤臀",
        badge: "基础",
        summary: "托腰后展 15s → 收臀展髋 15s → 举臂拔高 15s",
        cycles: 1,
        phases: [
          {
            label: "起身托腰后展",
            privacyLabel: "起身延展",
            hint: "双手托后腰温和挺胸，释放椎间盘负荷",
            privacyHint: "自然起身舒展腰背",
            durationSecs: 15,
            cue: "contract",
          },
          {
            label: "站姿收臀展髋",
            privacyLabel: "核心稳态",
            hint: "轻扶桌沿后摆腿，主动收紧臀大肌",
            privacyHint: "激活髋臀微循环",
            durationSecs: 15,
            cue: "hold",
          },
          {
            label: "举臂全身拔高",
            privacyLabel: "深吸舒展",
            hint: "双臂上举拉长侧腰，深呼吸后落座",
            privacyHint: "深长呼吸全身放松",
            durationSecs: 15,
            cue: "relax",
          },
        ],
      },
      {
        id: "lumbar-seated",
        name: "坐姿骨盆滚动与梨状肌拉伸",
        badge: "进阶",
        summary: "骨盆滚动 15s → 左侧 4 字拉伸 15s → 右侧 15s",
        cycles: 1,
        phases: [
          {
            label: "坐姿骨盆前后滚动",
            privacyLabel: "腰骶微动",
            hint: "缓慢交替立腰与平腰，活动下腰段",
            privacyHint: "轻柔活动骨盆",
            durationSecs: 15,
            cue: "contract",
          },
          {
            label: "左侧 4 字拉伸",
            privacyLabel: "左侧舒缓",
            hint: "左踝搭右膝，挺腰微前倾拉伸左臀",
            privacyHint: "挺腰微倾深呼吸",
            durationSecs: 15,
            cue: "hold",
          },
          {
            label: "右侧 4 字拉伸",
            privacyLabel: "右侧舒缓",
            hint: "右踝搭左膝，挺腰微前倾放松右臀",
            privacyHint: "均匀呼气放松",
            durationSecs: 15,
            cue: "hold",
          },
        ],
      },
    ],
  },

  breathing: {
    kind: "breathing",
    name: "生理叹息呼吸",
    privacyTitle: "呼吸节律",
    tagline: "双吸一长呼，45 秒纠正盯屏浅呼吸与心率紧绷",
    whyItMatters:
      "高强度盯屏时常出现无意识浅呼吸（屏幕呼吸暂停）。两次连续鼻吸配合细长慢呼可迅速激活副交感神经。",
    howToSteps: [
      "鼻子深吸至八分满，不呼出再快速短促补吸一口。",
      "用嘴细长缓慢呼气 6 秒排空，双肩随之彻底下沉。",
    ],
    cautions: ["若感到轻微头晕，恢复平时自然呼吸深度即可。"],
    modes: [
      {
        id: "breath-sigh",
        name: "生理叹息减压",
        badge: "基础",
        summary: "鼻吸 2s + 补吸 1s → 慢呼 6s × 5 轮",
        cycles: 5,
        phases: [
          {
            label: "鼻子深吸",
            privacyLabel: "深吸充盈",
            hint: "平稳鼻吸至胸腹约 80% 充盈",
            privacyHint: "平稳吸气",
            durationSecs: 2,
            cue: "contract",
          },
          {
            label: "短促补吸",
            privacyLabel: "峰值补吸",
            hint: "不呼气，再用鼻子快速补吸一小口到顶",
            privacyHint: "再轻吸一口到顶",
            durationSecs: 1,
            cue: "hold",
          },
          {
            label: "细长慢呼",
            privacyLabel: "悠长慢呼",
            hint: "用嘴细长缓慢呼气 6 秒，沉肩放松",
            privacyHint: "缓慢呼气释放张力",
            durationSecs: 6,
            cue: "relax",
          },
        ],
      },
      {
        id: "breath-box",
        name: "4-4-4-4 箱式专注呼吸",
        badge: "进阶",
        summary: "吸气 4s → 屏息 4s → 呼气 4s → 静息 4s × 4 轮",
        cycles: 4,
        phases: [
          {
            label: "匀速鼻吸",
            privacyLabel: "吸气上行",
            hint: "平稳吸气 4 秒",
            privacyHint: "匀速吸气 4 秒",
            durationSecs: 4,
            cue: "contract",
          },
          {
            label: "满盈屏息",
            privacyLabel: "满盈停留",
            hint: "轻柔保持 4 秒，放松喉部",
            privacyHint: "轻柔停留 4 秒",
            durationSecs: 4,
            cue: "hold",
          },
          {
            label: "匀速慢呼",
            privacyLabel: "呼气下行",
            hint: "缓慢均匀呼气 4 秒",
            privacyHint: "匀速呼气 4 秒",
            durationSecs: 4,
            cue: "relax",
          },
          {
            label: "空肺静息",
            privacyLabel: "静谧停留",
            hint: "安静停留 4 秒，准备下一轮",
            privacyHint: "平静等待下一轮",
            durationSecs: 4,
            cue: "focus",
          },
        ],
      },
      {
        id: "breath-diaphragm",
        name: "膈肌腹式呼吸复位",
        badge: "进阶",
        summary: "腹吸扩张 4s · 轻停 1s · 慢呼内收 6s × 5 轮",
        cycles: 5,
        phases: [
          {
            label: "沉肩腹吸扩张",
            privacyLabel: "深吸下沉",
            hint: "胸口与双肩保持不动，鼻吸使下腹柔和鼓起",
            privacyHint: "气息下沉充盈腹部",
            durationSecs: 4,
            cue: "contract",
          },
          {
            label: "膈肌轻停",
            privacyLabel: "柔和停留",
            hint: "保持肩颈松弛，勿耸肩憋气",
            privacyHint: "稳住肩颈不紧绷",
            durationSecs: 1,
            cue: "hold",
          },
          {
            label: "细长慢呼内收",
            privacyLabel: "缓呼回落",
            hint: "缓慢呼气 6 秒，腹部自然向内回落",
            privacyHint: "细长呼气卸除代偿",
            durationSecs: 6,
            cue: "relax",
          },
        ],
      },
    ],
  },

  micro_check: {
    kind: "micro_check",
    name: "润眼与松颌自查",
    privacyTitle: "微姿态复位",
    tagline: "18 秒完全闭眼挤出锁水泪脂，松开紧咬牙关",
    whyItMatters:
      "盯屏时的不完全眨眼会导致睑板腺脂质排出受阻、泪液快速蒸发；同时无意识咬紧后槽牙会引起咬肌与太阳穴紧绷。",
    howToSteps: [
      "完全闭合上下眼睑并温和用力紧闭 3 秒，再自然睁开轻眨铺匀泪膜。",
      "舌尖轻抵上颚，上下后槽牙微张分开，双肩自然下沉。",
    ],
    cautions: ["仅用眼轮匝肌闭紧眼皮，切勿用手揉压眼球。"],
    modes: [
      {
        id: "micro-blink-jaw",
        name: "18 秒润眼松颌",
        badge: "基础",
        summary: "紧闭润眼 3s · 睁眼铺膜 3s × 2 次 → 松牙关沉肩 6s",
        cycles: 1,
        phases: [
          {
            label: "紧闭双眼",
            privacyLabel: "轻闭润泽",
            hint: "上下眼皮完全闭合并温和紧闭 3 秒",
            privacyHint: "闭眼保持 3 秒",
            durationSecs: 3,
            cue: "contract",
          },
          {
            label: "睁眼轻眨",
            privacyLabel: "柔和睁眼",
            hint: "自然睁开轻眨两下，铺匀脂质泪膜",
            privacyHint: "放松眼周",
            durationSecs: 3,
            cue: "relax",
          },
          {
            label: "二次紧闭润眼",
            privacyLabel: "二次润泽",
            hint: "再次完全紧闭双眼 3 秒",
            privacyHint: "再次闭眼 3 秒",
            durationSecs: 3,
            cue: "contract",
          },
          {
            label: "舒展眉心",
            privacyLabel: "眉眼舒展",
            hint: "柔和睁眼，松开眉间紧绷",
            privacyHint: "舒展眉眼",
            durationSecs: 3,
            cue: "relax",
          },
          {
            label: "松开牙关与沉肩",
            privacyLabel: "松颌沉肩",
            hint: "舌尖抵上颚，后槽牙分开，双肩下沉坐稳",
            privacyHint: "松开牙关与双肩",
            durationSecs: 6,
            cue: "focus",
          },
        ],
      },
    ],
  },

  chair_squat: {
    kind: "chair_squat",
    name: "餐后椅式起坐",
    privacyTitle: "代谢激活",
    tagline: "唤醒臀腿大肌群糖原代谢，平抑餐后血糖峰值与脑雾",
    whyItMatters:
      "久坐会关闭下肢大肌群收缩并削弱血糖清除效率。规律椅式起坐能直接激活股四头肌与臀大肌非胰岛素依赖型葡萄糖转运。",
    howToSteps: [
      "双脚与肩同宽踩稳椅前，胸口挺直，臀腿发力平稳站起。",
      "站直顶峰主动夹紧臀部 1 秒，膝盖与脚尖方向一致。",
      "臀部向后慢速坐回轻触椅面即起，避免直接砸落。",
    ],
    cautions: ["若使用滑轮办公椅，请确认椅子稳固后再做轻触回落。"],
    modes: [
      {
        id: "squat-chair",
        name: "椅式起坐控糖",
        badge: "基础",
        summary: "起身 2s · 顶髋收臀 1s · 慢落触椅 2s × 10 次",
        cycles: 10,
        phases: [
          {
            label: "起身站直",
            privacyLabel: "节拍上行",
            hint: "脚跟推地平稳站起，膝盖朝向脚尖",
            privacyHint: "随节拍平稳向上发力",
            durationSecs: 2,
            cue: "contract",
          },
          {
            label: "顶峰夹臀",
            privacyLabel: "峰值稳态",
            hint: "站直瞬间主动收紧臀大肌 1 秒",
            privacyHint: "维持顶峰核心张力",
            durationSecs: 1,
            cue: "hold",
          },
          {
            label: "离心慢落触椅",
            privacyLabel: "控制回落",
            hint: "屈髋向后慢放，轻触椅面准备下一次",
            privacyHint: "有控制地柔和回落",
            durationSecs: 2,
            cue: "relax",
          },
        ],
      },
      {
        id: "squat-hover",
        name: "无椅悬停半蹲",
        badge: "进阶",
        summary: "下蹲 2s · 45° 悬停 4s · 推地站起 2s × 6 组",
        cycles: 6,
        phases: [
          {
            label: "屈髋半蹲",
            privacyLabel: "下沉蓄力",
            hint: "臀部向后下蹲约 45°–60°，背部保持平直",
            privacyHint: "平稳下沉保持脊柱中立",
            durationSecs: 2,
            cue: "contract",
          },
          {
            label: "臀腿静力悬停",
            privacyLabel: "静力保持",
            hint: "在椅面上方悬停 4 秒，感受大腿与臀部发力",
            privacyHint: "均匀呼吸维持静态张力",
            durationSecs: 4,
            cue: "hold",
          },
          {
            label: "推地站直放松",
            privacyLabel: "回正释放",
            hint: "脚掌踩实站直，顺畅呼气",
            privacyHint: "平稳回正放松",
            durationSecs: 2,
            cue: "relax",
          },
        ],
      },
    ],
  },

  hip_flexor: {
    kind: "hip_flexor",
    name: "髂腰肌松解",
    privacyTitle: "髋前舒展",
    tagline: "拉开久坐缩短的髋屈肌，解除骨盆前倾对腰椎的牵拉",
    whyItMatters:
      "持续数小时屈髋 90° 会导致髂腰肌与股直肌适应性缩短，起身时牵拉腰椎前倾引发下背酸胀。高频短时展髋能恢复骨盆中立位。",
    howToSteps: [
      "手扶稳椅背或桌沿，单腿向后撤成小弓步，后脚掌踩稳。",
      "关键动作：微收下腹、尾骨向下轻卷，避免塌腰代偿。",
      "重心略向前移，直到后侧大腿根前侧出现温和拉伸感。",
    ],
    cautions: ["重点在于卷尾骨收腹，无需迈太大步以免挤压后腰。"],
    modes: [
      {
        id: "hip-lunge",
        name: "扶椅半弓步展髋",
        badge: "基础",
        summary: "左侧展髋 20s → 换边 4s → 右侧展髋 20s",
        cycles: 1,
        phases: [
          {
            label: "左侧髂腰肌拉伸",
            privacyLabel: "左侧展髋",
            hint: "右脚在前左腿后撤，微卷尾骨收腹，拉开左髋前侧",
            privacyHint: "保持收腹立腰，深慢呼吸",
            durationSecs: 20,
            cue: "contract",
          },
          {
            label: "平稳换侧过渡",
            privacyLabel: "换侧调整",
            hint: "收回左腿站稳，换右腿向后撤步",
            privacyHint: "柔和切换重心",
            durationSecs: 4,
            cue: "relax",
          },
          {
            label: "右侧髂腰肌拉伸",
            privacyLabel: "右侧展髋",
            hint: "左脚在前右腿后撤，微卷尾骨舒展右大腿根前侧",
            privacyHint: "均匀呼气，切勿塌腰",
            durationSecs: 20,
            cue: "contract",
          },
        ],
      },
      {
        id: "hip-chair-drop",
        name: "坐姿椅沿垂膝展髋",
        badge: "进阶",
        summary: "左侧椅沿垂膝 20s → 右侧椅沿垂膝 20s",
        cycles: 1,
        phases: [
          {
            label: "左侧椅沿垂膝展髋",
            privacyLabel: "坐姿左展",
            hint: "半坐椅左侧沿，左膝向下后撤，立腰收腹拉开左髋",
            privacyHint: "坐稳椅沿，温和延展左髋",
            durationSecs: 20,
            cue: "hold",
          },
          {
            label: "右侧椅沿垂膝展髋",
            privacyLabel: "坐姿右展",
            hint: "换坐椅右侧沿，右膝向下后撤，保持躯干挺拔",
            privacyHint: "换侧温和延展，顺畅呼吸",
            durationSecs: 20,
            cue: "hold",
          },
        ],
      },
    ],
  },

  thoracic_rotation: {
    kind: "thoracic_rotation",
    name: "胸椎旋转开胸",
    privacyTitle: "中背解锁",
    tagline: "恢复僵硬胸椎水平旋转度，松解胸小肌并减轻颈腰代偿",
    whyItMatters:
      "长时间伏案盯屏会使中段胸椎锁死在屈曲位，迫使颈椎与下腰椎代偿扭转。锚定骨盆做胸廓旋转可精准恢复上背灵活度。",
    howToSteps: [
      "双脚平踩、坐骨压稳椅面，双膝始终朝正前方不随身体偏摆。",
      "吸气时头顶向上拔高拉长脊柱，为椎间关节留出空间。",
      "呼气时手扶对侧膝盖，带动胸口与视线温和转向侧后方。",
    ],
    cautions: ["用胸廓带动旋转，切勿生硬拧脖子或憋气猛转。"],
    modes: [
      {
        id: "thoracic-seated-twist",
        name: "坐姿扶膝胸椎旋转",
        badge: "基础",
        summary: "吸气拔高 3s → 左旋 12s → 拔高 3s → 右旋 12s × 2 轮",
        cycles: 2,
        phases: [
          {
            label: "吸气拔高脊柱",
            privacyLabel: "轴向延展",
            hint: "坐骨坐稳双膝朝前，吸气向上拉长胸椎",
            privacyHint: "挺拔坐姿深吸气",
            durationSecs: 3,
            cue: "contract",
          },
          {
            label: "呼气向左旋转胸廓",
            privacyLabel: "左向舒展",
            hint: "右手扶左膝外侧，呼气带动胸口转向左后方",
            privacyHint: "骨盆不动，温和左旋深呼吸",
            durationSecs: 12,
            cue: "hold",
          },
          {
            label: "回正吸气延展",
            privacyLabel: "回正充盈",
            hint: "缓慢回中立位，吸气再次拔高脊柱",
            privacyHint: "回正深吸气",
            durationSecs: 3,
            cue: "contract",
          },
          {
            label: "呼气向右旋转胸廓",
            privacyLabel: "右向舒展",
            hint: "左手扶右膝外侧，呼气带动胸口转向右后方",
            privacyHint: "骨盆不动，温和右旋深呼吸",
            durationSecs: 12,
            cue: "hold",
          },
        ],
      },
      {
        id: "thoracic-wall-angel",
        name: "靠墙天使开胸滑动",
        badge: "进阶",
        summary: "贴墙上滑 Y 字 3s · 下拉收肘 W 字 3s × 8 组",
        cycles: 8,
        phases: [
          {
            label: "贴墙上滑成 Y 字",
            privacyLabel: "向上延展",
            hint: "背靠墙收下巴，屈肘贴墙缓慢向上滑展胸廓",
            privacyHint: "沉肩缓慢向上舒展",
            durationSecs: 3,
            cue: "contract",
          },
          {
            label: "下拉收肘成 W 字",
            privacyLabel: "向内收拢",
            hint: "手肘沿墙面缓缓下拉夹背，激活下斜方肌",
            privacyHint: "向下收肘稳定上背",
            durationSecs: 3,
            cue: "relax",
          },
        ],
      },
    ],
  },

  ankle_pump: {
    kind: "ankle_pump",
    name: "桌下踝泵滑动",
    privacyTitle: "末梢循环",
    tagline: "桌下隐蔽双向踝泵与坐骨神经滑动，消除下肢淤胀麻木",
    whyItMatters:
      "静止坐姿使下肢深静脉血流显著减慢，椅沿还会持续压迫大腿后侧坐骨神经。勾绷双向踝泵与神经滑动在开会时也能隐蔽激活回流。",
    howToSteps: [
      "桌下双腿微向前伸，脚跟轻离地面，全力回勾脚尖朝向小腿。",
      "再向前下方全力绷直脚尖，接着轻柔绕踝放松。",
      "神经滑动模式下：伸膝勾脚时配合平视微抬头，屈膝时微低头。",
    ],
    cautions: ["坐骨神经滑动重在温和顺滑移动，腿后微酸即可，切忌低头强拉。"],
    modes: [
      {
        id: "ankle-dvt-pump",
        name: "桌下双向勾绷踝泵",
        badge: "基础",
        summary: "极限勾脚 2s · 极限绷脚 2s · 绕踝 2s × 10 组",
        cycles: 10,
        phases: [
          {
            label: "极限勾脚背屈",
            privacyLabel: "近端回勾",
            hint: "脚尖全力朝向小腿回勾，收紧胫骨前肌",
            privacyHint: "桌下平稳回勾脚尖",
            durationSecs: 2,
            cue: "contract",
          },
          {
            label: "极限绷脚跖屈",
            privacyLabel: "远端延伸",
            hint: "脚尖向前下方用力绷直，挤压小腿深静脉",
            privacyHint: "平稳向前绷直脚背",
            durationSecs: 2,
            cue: "hold",
          },
          {
            label: "柔和绕踝回流",
            privacyLabel: "轻柔环绕",
            hint: "顺势轻转脚踝一周，放松踝关节",
            privacyHint: "柔和转动脚踝放松",
            durationSecs: 2,
            cue: "relax",
          },
        ],
      },
      {
        id: "ankle-sciatic-floss",
        name: "坐姿坐骨神经滑动",
        badge: "进阶",
        summary: "左伸膝勾脚抬头 4s · 回松 3s → 右侧 4s · 回松 3s × 5 轮",
        cycles: 5,
        phases: [
          {
            label: "左腿伸膝勾脚抬头",
            privacyLabel: "左侧滑动",
            hint: "伸直左膝回勾脚尖，同时微抬头协同滑动神经",
            privacyHint: "左腿平伸，视线微抬勿低头",
            durationSecs: 4,
            cue: "contract",
          },
          {
            label: "屈膝落脚微低头",
            privacyLabel: "柔和回落",
            hint: "缓慢收回左小腿，微低头卸除神经张力",
            privacyHint: "收回左腿自然放松",
            durationSecs: 3,
            cue: "relax",
          },
          {
            label: "右腿伸膝勾脚抬头",
            privacyLabel: "右侧滑动",
            hint: "伸直右膝回勾脚尖，同时微抬头顺滑牵引",
            privacyHint: "右腿平伸，视线微抬保持顺畅",
            durationSecs: 4,
            cue: "contract",
          },
          {
            label: "屈膝落脚微低头",
            privacyLabel: "柔和回落",
            hint: "缓慢收回右小腿，恢复平稳呼吸",
            privacyHint: "收回右腿完全放松",
            durationSecs: 3,
            cue: "relax",
          },
        ],
      },
    ],
  },
};

const EXERCISE_GUIDES_EN: Record<string, ExerciseGuideInfo> = {
  cervical: {
    kind: "cervical",
    name: "Cervical Reset",
    privacyTitle: "Axial Alignment",
    tagline: "Seated chin tucks and gentle isometrics to counter forward-head posture",
    whyItMatters:
      "Every inch of forward head drift doubles cervical disc load. Horizontal chin tucks and gentle isometrics restore neutral alignment with zero joint strain.",
    howToSteps: [
      "Keep eyes level and glide your chin straight back until ears align over shoulders.",
      "For isometrics, press palm gently against head without moving your neck.",
      "Depress the opposite shoulder during lateral stretches and breathe evenly.",
    ],
    cautions: [
      "Avoid rapid neck circles or forceful backward hyperextension.",
      "Use 30%–40% effort on isometrics; stop if arm tingling occurs.",
    ],
    modes: [
      {
        id: "cervical-chintuck",
        name: "McKenzie Chin Tuck",
        badge: "Core",
        summary: "Retract 5s · Release 3s × 6 sets",
        cycles: 6,
        phases: [
          {
            label: "Chin Tuck",
            privacyLabel: "Axial Align",
            hint: "Look straight ahead and glide chin horizontally back",
            privacyHint: "Lengthen crown upward, breathe steadily",
            durationSecs: 5,
            cue: "contract",
          },
          {
            label: "Neutral Release",
            privacyLabel: "Soft Ease",
            hint: "Release tension while staying tall",
            privacyHint: "Drop both shoulders",
            durationSecs: 3,
            cue: "relax",
          },
        ],
      },
      {
        id: "cervical-isometric",
        name: "4-Way Neck Isometrics",
        badge: "Advanced",
        summary: "Front / Back / Left / Right 6s holds × 2 rounds",
        cycles: 2,
        phases: [
          {
            label: "Anterior Hold",
            privacyLabel: "Forward Hold",
            hint: "Palm on forehead — resist gently with head still",
            privacyHint: "Steady static tension, keep breathing",
            durationSecs: 6,
            cue: "hold",
          },
          {
            label: "Posterior Hold",
            privacyLabel: "Back Hold",
            hint: "Hands behind head — press back gently into palms",
            privacyHint: "Shoulders down, steady breath",
            durationSecs: 6,
            cue: "hold",
          },
          {
            label: "Left Lateral Hold",
            privacyLabel: "Left Hold",
            hint: "Left palm above temple — resist while keeping neck vertical",
            privacyHint: "Even tension and breath",
            durationSecs: 6,
            cue: "hold",
          },
          {
            label: "Right Lateral Hold",
            privacyLabel: "Right Hold",
            hint: "Right palm above temple — engage deep lateral stabilizers",
            privacyHint: "Hold steadily then release",
            durationSecs: 6,
            cue: "hold",
          },
        ],
      },
      {
        id: "cervical-stretch",
        name: "Upper Trap & Levator Stretch",
        badge: "Advanced",
        summary: "Lateral tilt 15s L/R + 45° diagonal nod 15s L/R",
        cycles: 1,
        phases: [
          {
            label: "Right Upper Trap",
            privacyLabel: "Left Tilt",
            hint: "Tilt left ear toward left shoulder; sink right shoulder down",
            privacyHint: "Lengthen right side softly",
            durationSecs: 15,
            cue: "relax",
          },
          {
            label: "Left Upper Trap",
            privacyLabel: "Right Tilt",
            hint: "Tilt right ear toward right shoulder; sink left shoulder",
            privacyHint: "Switch side gently",
            durationSecs: 15,
            cue: "relax",
          },
          {
            label: "Right Levator Scapulae",
            privacyLabel: "Left Diagonal",
            hint: "Turn 45° left and nod gently toward left armpit",
            privacyHint: "Slow breath, no bouncing",
            durationSecs: 15,
            cue: "focus",
          },
          {
            label: "Left Levator Scapulae",
            privacyLabel: "Right Diagonal",
            hint: "Turn 45° right and nod gently; relax left shoulder",
            privacyHint: "Exhale slowly back to center",
            durationSecs: 15,
            cue: "focus",
          },
        ],
      },
      {
        id: "cervical-suboccipital",
        name: "Suboccipital Release",
        badge: "Advanced",
        summary: "Cradle skull base 6s → Sustained release 24s → Settle 8s",
        cycles: 1,
        phases: [
          {
            label: "Cradle Occipital Ridge",
            privacyLabel: "Anchor Base",
            hint: "Interlace fingers behind head; rest thumbs in skull-base hollows",
            privacyHint: "Support skull base with shoulders relaxed",
            durationSecs: 6,
            cue: "contract",
          },
          {
            label: "Sustained Suboccipital Release",
            privacyLabel: "Deep Release",
            hint: "Nod chin slightly into thumbs and breathe slowly to melt tension",
            privacyHint: "Steady light pressure with slow exhales",
            durationSecs: 24,
            cue: "hold",
          },
          {
            label: "Soft Return",
            privacyLabel: "Settle Tall",
            hint: "Lower hands smoothly and let shoulders drop",
            privacyHint: "Return upright with calm gaze",
            durationSecs: 8,
            cue: "relax",
          },
        ],
      },
    ],
  },

  kegel: {
    kind: "kegel",
    name: "Pelvic Floor Rhythm",
    privacyTitle: "Focus Cadence",
    tagline: "Discreet seated pelvic core activation and local circulation support",
    whyItMatters:
      "Prolonged sitting compresses the pelvic floor and reduces tone. Structured contraction-release intervals rebuild deep core support invisibly at your desk.",
    howToSteps: [
      "Sit tall with feet flat; keep abs, glutes, and thighs relaxed.",
      "Lift pelvic floor gently inward and upward on contract; breathe normally on hold.",
      "Release completely on relax so muscles lengthen fully between reps.",
    ],
    cautions: [
      "Never hold your breath or clench glutes and inner thighs.",
      "Practice with an empty bladder; avoid practicing mid-stream.",
    ],
    modes: [
      {
        id: "kegel-starter",
        name: "Slow-Twitch Foundation",
        badge: "Core",
        summary: "Contract 3s · Hold 2s · Relax 4s × 8 sets",
        cycles: 8,
        phases: [
          {
            label: "Lift Inward",
            privacyLabel: "Gather In",
            hint: "Gently lift pelvic floor upward; keep glutes relaxed",
            privacyHint: "Follow the inward cadence",
            durationSecs: 3,
            cue: "contract",
          },
          {
            label: "Peak Hold",
            privacyLabel: "Steady Hold",
            hint: "Maintain lift while breathing naturally",
            privacyHint: "Keep a calm, even breath",
            durationSecs: 2,
            cue: "hold",
          },
          {
            label: "Full Release",
            privacyLabel: "Soft Expand",
            hint: "Let go completely and rest",
            privacyHint: "Expand and soften with the orb",
            durationSecs: 4,
            cue: "relax",
          },
        ],
      },
      {
        id: "kegel-endurance",
        name: "Endurance Builder",
        badge: "Advanced",
        summary: "Contract 5s · Hold 5s · Relax 5s × 8 sets",
        cycles: 8,
        phases: [
          {
            label: "Progressive Lift",
            privacyLabel: "Deep Gather",
            hint: "Draw upward smoothly to ~80% effort",
            privacyHint: "Gather focus steadily",
            durationSecs: 5,
            cue: "contract",
          },
          {
            label: "Endurance Hold",
            privacyLabel: "Sustain",
            hint: "Hold height steadily with abdomen relaxed",
            privacyHint: "Breathe smoothly without strain",
            durationSecs: 5,
            cue: "hold",
          },
          {
            label: "Deep Release",
            privacyLabel: "Full Ease",
            hint: "Release tension completely for 5s",
            privacyHint: "Let all tension dissolve",
            durationSecs: 5,
            cue: "relax",
          },
        ],
      },
      {
        id: "kegel-quick",
        name: "Fast-Twitch Pulses",
        badge: "Advanced",
        summary: "Quick lift 1s · Quick release 1s × 16 reps",
        cycles: 16,
        phases: [
          {
            label: "Crisp Lift",
            privacyLabel: "Pulse In",
            hint: "Quick, clean upward contraction",
            privacyHint: "Light inward pulse",
            durationSecs: 1,
            cue: "contract",
          },
          {
            label: "Instant Drop",
            privacyLabel: "Pulse Out",
            hint: "Release immediately to baseline",
            privacyHint: "Release smoothly",
            durationSecs: 1,
            cue: "relax",
          },
        ],
      },
      {
        id: "kegel-custom",
        name: "Custom Cadence",
        badge: "Advanced",
        summary: "Customize contract, hold, relax seconds and cycle count",
        cycles: 10,
        phases: [
          {
            label: "Lift Inward",
            privacyLabel: "Gather In",
            hint: "Lift smoothly at your custom timing",
            privacyHint: "Gather with the orb",
            durationSecs: 4,
            cue: "contract",
          },
          {
            label: "Peak Hold",
            privacyLabel: "Steady Hold",
            hint: "Sustain tension and breathe naturally",
            privacyHint: "Steady breath",
            durationSecs: 3,
            cue: "hold",
          },
          {
            label: "Full Release",
            privacyLabel: "Soft Expand",
            hint: "Relax pelvic floor completely",
            privacyHint: "Soften and expand",
            durationSecs: 4,
            cue: "relax",
          },
        ],
      },
    ],
  },

  calf_raise: {
    kind: "calf_raise",
    name: "Soleus Calf Raise",
    privacyTitle: "Rhythm Lift",
    tagline: "Activate your lower-leg venous pump to clear pooling and afternoon fatigue",
    whyItMatters:
      "The deep soleus muscle is an oxidative metabolic engine. Seated soleus raises pump pooled venous blood upward and sustain alertness while working.",
    howToSteps: [
      "Sit with knees at ~90°, balls of feet planted, and lift heels high.",
      "Pause 2 seconds at the top to squeeze the deep calf.",
      "Lower heels slowly with control before the next rep.",
    ],
    cautions: ["Move with smooth control rather than bouncing heels."],
    modes: [
      {
        id: "calf-seated",
        name: "Seated Soleus Pushup",
        badge: "Core",
        summary: "Lift 2s · Squeeze 2s · Lower 2s × 15 reps",
        cycles: 15,
        phases: [
          {
            label: "Raise Heels",
            privacyLabel: "Rise",
            hint: "Drive heels high on the balls of your feet",
            privacyHint: "Rise smoothly with the beat",
            durationSecs: 2,
            cue: "contract",
          },
          {
            label: "Top Squeeze",
            privacyLabel: "Peak Hold",
            hint: "Pause 2s at max height to pump deep calf",
            privacyHint: "Hold peak tension",
            durationSecs: 2,
            cue: "hold",
          },
          {
            label: "Controlled Lower",
            privacyLabel: "Settle",
            hint: "Lower heels softly back to the floor",
            privacyHint: "Return smoothly",
            durationSecs: 2,
            cue: "relax",
          },
        ],
      },
      {
        id: "calf-standing",
        name: "Standing Calf Pump",
        badge: "Advanced",
        summary: "Rise 2s · Hold 3s · Eccentric lower 2s × 12 reps",
        cycles: 12,
        phases: [
          {
            label: "Standing Rise",
            privacyLabel: "Rise",
            hint: "Stand tall, fingertips on desk, rise onto toes",
            privacyHint: "Lift smoothly upward",
            durationSecs: 2,
            cue: "contract",
          },
          {
            label: "Peak Lock",
            privacyLabel: "Peak Hold",
            hint: "Hold top position for 3s with tall posture",
            privacyHint: "Stabilize center",
            durationSecs: 3,
            cue: "hold",
          },
          {
            label: "Slow Lower",
            privacyLabel: "Settle",
            hint: "Lower heels slowly to lengthen Achilles",
            privacyHint: "Settle gently",
            durationSecs: 2,
            cue: "relax",
          },
        ],
      },
    ],
  },

  wrist: {
    kind: "wrist",
    name: "Wrist & Tendon Glide",
    privacyTitle: "Hand Mobility",
    tagline: "Decompress the carpal tunnel and lubricate finger flexor tendons",
    whyItMatters:
      "Continuous typing and mouse grip elevate carpal tunnel pressure. Paired flexor-extensor stretches and tendon glides relieve forearm stiffness.",
    howToSteps: [
      "Press palms together in front of chest, then press backs of hands lightly.",
      "Cycle from full fist to wide finger spread to glide flexor tendons.",
      "Interlace fingers loosely for smooth wrist circles.",
    ],
    cautions: ["Stretch to a mild tension only; never force wrist joints."],
    modes: [
      {
        id: "wrist-carpal",
        name: "Carpal Relief & Tendon Glide",
        badge: "Core",
        summary: "Flexor 12s → Extensor 12s → Finger fan 12s → Circles 12s",
        cycles: 1,
        phases: [
          {
            label: "Prayer Wrist Stretch",
            privacyLabel: "Inner Stretch",
            hint: "Palms together, lower hands gently to stretch inner forearm",
            privacyHint: "Hold gentle stretch",
            durationSecs: 12,
            cue: "contract",
          },
          {
            label: "Reverse Wrist Stretch",
            privacyLabel: "Outer Stretch",
            hint: "Backs of hands together, fingers down, shoulders relaxed",
            privacyHint: "Soften shoulders and wrists",
            durationSecs: 12,
            cue: "hold",
          },
          {
            label: "Fist to Wide Fan",
            privacyLabel: "Tendon Glide",
            hint: "Alternate closed fist and wide finger spread 5 times",
            privacyHint: "Open and close smoothly",
            durationSecs: 12,
            cue: "focus",
          },
          {
            label: "Wrist Circles",
            privacyLabel: "Joint Mobility",
            hint: "Interlace fingers and draw slow circles both ways",
            privacyHint: "Circle wrists gently",
            durationSecs: 12,
            cue: "relax",
          },
        ],
      },
      {
        id: "wrist-nerve",
        name: "Median Nerve Glide",
        badge: "Advanced",
        summary: "Extend & flex wrist 4s · Bend & relax 4s × 6 sets",
        cycles: 6,
        phases: [
          {
            label: "Extend & Flex Up",
            privacyLabel: "Distal Glide",
            hint: "Reach arm slightly out, palm away, draw fingers back gently",
            privacyHint: "Smooth, mild tension only",
            durationSecs: 4,
            cue: "contract",
          },
          {
            label: "Bend & Soften",
            privacyLabel: "Proximal Ease",
            hint: "Soften elbow and let wrist drop naturally",
            privacyHint: "Release arm tension",
            durationSecs: 4,
            cue: "relax",
          },
        ],
      },
      {
        id: "wrist-ulnar-thumb",
        name: "Ulnar Nerve & Thumb Glide",
        badge: "Advanced",
        summary: "Ulnar glide 12s L/R → Thumb C-abduction & opposition 16s",
        cycles: 1,
        phases: [
          {
            label: "Left Ulnar Nerve Glide",
            privacyLabel: "Left Arm Glide",
            hint: "Bend left elbow, bring upturned palm near ear to free cubital tunnel",
            privacyHint: "Smooth elbow bend with shoulder low",
            durationSecs: 12,
            cue: "contract",
          },
          {
            label: "Right Ulnar Nerve Glide",
            privacyLabel: "Right Arm Glide",
            hint: "Bend right elbow, sweep palm toward ear gently without forcing",
            privacyHint: "Switch side smoothly",
            durationSecs: 12,
            cue: "contract",
          },
          {
            label: "Thumb C-Open & Opposition",
            privacyLabel: "Thumb Mobility",
            hint: "Open thumbs into a wide C, then touch pinky base 5 times",
            privacyHint: "Glide radial thumb tendons gently",
            durationSecs: 16,
            cue: "focus",
          },
        ],
      },
    ],
  },

  upper_back: {
    kind: "upper_back",
    name: "Thoracic W-Open",
    privacyTitle: "Chest & Back",
    tagline: "Activate rhomboids and lower traps to reverse rounded desk shoulders",
    whyItMatters:
      "Reaching forward for hours shortens pecs and weakens scapular retractors. Seated W-squeezes open the chest and relieve inter-scapular ache.",
    howToSteps: [
      "Sit tall with shoulders down; raise bent arms into a W shape, thumbs back.",
      "Draw shoulder blades back and down for a 3-second squeeze.",
      "Inhale and return smoothly without shrugging.",
    ],
    cautions: ["Keep neck long — avoid shrugging upper traps or overarching lower back."],
    modes: [
      {
        id: "upper-w-squeeze",
        name: "Seated Scapular W-Squeeze",
        badge: "Core",
        summary: "Retract 3s · Release 2s × 8 sets",
        cycles: 8,
        phases: [
          {
            label: "W-Squeeze",
            privacyLabel: "Draw Back",
            hint: "Thumbs back, draw shoulder blades together and down",
            privacyHint: "Open chest, shoulders low",
            durationSecs: 3,
            cue: "contract",
          },
          {
            label: "Smooth Return",
            privacyLabel: "Ease Back",
            hint: "Return arms softly while inhaling",
            privacyHint: "Release upper back",
            durationSecs: 2,
            cue: "relax",
          },
        ],
      },
      {
        id: "upper-catcow",
        name: "Seated Thoracic Cat-Cow",
        badge: "Advanced",
        summary: "Inhale arch 4s · Exhale round 4s × 6 sets",
        cycles: 6,
        phases: [
          {
            label: "Inhale Open",
            privacyLabel: "Inhale Expand",
            hint: "Hands on knees, lift sternum forward and upward",
            privacyHint: "Breathe into chest",
            durationSecs: 4,
            cue: "contract",
          },
          {
            label: "Exhale Round",
            privacyLabel: "Exhale Release",
            hint: "Exhale slowly and spread shoulder blades wide",
            privacyHint: "Lengthen upper back",
            durationSecs: 4,
            cue: "relax",
          },
        ],
      },
    ],
  },

  eye_rest: {
    kind: "eye_rest",
    name: "20-20-20 Eye Rest",
    privacyTitle: "Visual Pause",
    tagline: "Look 6 meters (20 ft) away for 20 seconds to relax ciliary focus",
    whyItMatters:
      "Near-screen focus locks ciliary muscles and cuts blink rate by over 60%. Gazing at a distant object for 20 seconds releases accommodative eye strain.",
    howToSteps: [
      "Shift gaze away from your monitor toward a distant window or far wall (6m+).",
      "Blink fully 3–5 times and return when the completion chime plays.",
    ],
    cautions: ["Avoid looking at your phone during the 20-second break."],
    modes: [
      {
        id: "eye-standard",
        name: "20s Distant Gaze",
        badge: "Core",
        summary: "Look 6m+ away for 20s until the completion tone",
        cycles: 1,
        phases: [
          {
            label: "Gaze 6m+ Away",
            privacyLabel: "Soft Horizon",
            hint: "Look far away and blink gently — audio chime marks completion",
            privacyHint: "Relax focus until chime",
            durationSecs: 20,
            cue: "focus",
          },
        ],
      },
      {
        id: "eye-orbit",
        name: "Ocular Orbit & Palming Rest",
        badge: "Advanced",
        summary: "Far gaze 15s → Slow orbit 15s → Eyes closed 15s",
        cycles: 1,
        phases: [
          {
            label: "Distant Horizon",
            privacyLabel: "Far Focus",
            hint: "Fix gaze on the farthest visible point",
            privacyHint: "Soften near focus",
            durationSecs: 15,
            cue: "focus",
          },
          {
            label: "Slow Ocular Circles",
            privacyLabel: "Orbit Glide",
            hint: "Keep head still and sweep eyes slowly in a wide circle",
            privacyHint: "Move eyes gently",
            durationSecs: 15,
            cue: "contract",
          },
          {
            label: "Closed-Eye Rest",
            privacyLabel: "Eyes Closed",
            hint: "Close eyes lightly for 15s until the completion chord",
            privacyHint: "Rest eyes until chime",
            durationSecs: 15,
            cue: "relax",
          },
        ],
      },
      {
        id: "eye-focus-palm",
        name: "Near-Far Focus & Palming",
        badge: "Advanced",
        summary: "30cm near 5s · 6m far 5s × 3 → Warm palm cover 15s",
        cycles: 1,
        phases: [
          {
            label: "Near Focus (30cm)",
            privacyLabel: "Near Lock",
            hint: "Focus clearly on a fingertip or pen tip ~30cm away",
            privacyHint: "Hold crisp near focus for 5s",
            durationSecs: 5,
            cue: "contract",
          },
          {
            label: "Far Shift (6m+)",
            privacyLabel: "Horizon Shift",
            hint: "Snap gaze to a distant 6m+ point to relax lens accommodation",
            privacyHint: "Shift focus to farthest point",
            durationSecs: 5,
            cue: "focus",
          },
          {
            label: "Near Focus II",
            privacyLabel: "Near Lock",
            hint: "Return gaze to your 30cm near target cleanly",
            privacyHint: "Refocus smoothly up close",
            durationSecs: 5,
            cue: "contract",
          },
          {
            label: "Far Shift II",
            privacyLabel: "Horizon Shift",
            hint: "Shift back to the distant 6m+ horizon and blink softly",
            privacyHint: "Release focus far away",
            durationSecs: 5,
            cue: "focus",
          },
          {
            label: "Near Focus III",
            privacyLabel: "Near Lock",
            hint: "Third crisp focus at 30cm to restore ciliary flexibility",
            privacyHint: "Steady near focus",
            durationSecs: 5,
            cue: "contract",
          },
          {
            label: "Far Shift III",
            privacyLabel: "Horizon Shift",
            hint: "Gaze into the distance for 5s to release tension",
            privacyHint: "Soften gaze to horizon",
            durationSecs: 5,
            cue: "focus",
          },
          {
            label: "Warm Palm Cover",
            privacyLabel: "Warm Rest",
            hint: "Rub palms warm and cup closed eye sockets lightly until chime",
            privacyHint: "Cup warm palms over closed eyes",
            durationSecs: 15,
            cue: "relax",
          },
        ],
      },
    ],
  },

  standing: {
    kind: "standing",
    name: "Lumbar Decompress",
    privacyTitle: "Stand & Lengthen",
    tagline: "Unload seated lumbar disc pressure and wake up dormant glutes",
    whyItMatters:
      "Slouched sitting loads lower lumbar discs up to 1.5× more than standing while compressing glutes. Brief standing extension resets spinal mechanics.",
    howToSteps: [
      "Stand hip-width apart, support lower back with palms, and gently lift chest.",
      "Extend each leg slightly back while squeezing glutes for 3–5s.",
      "Use the seated pelvic tilt & figure-4 mode when staying in your chair.",
    ],
    cautions: ["Extend gently through mid-back; avoid sharp lower-back hinging."],
    modes: [
      {
        id: "lumbar-standing",
        name: "Standing Extension & Glute Wake",
        badge: "Core",
        summary: "Back extension 15s → Glute squeeze 15s → Overhead reach 15s",
        cycles: 1,
        phases: [
          {
            label: "Supported Back Extension",
            privacyLabel: "Stand & Open",
            hint: "Palms on lower back, gently lift chest and hips forward",
            privacyHint: "Stand and lengthen spine",
            durationSecs: 15,
            cue: "contract",
          },
          {
            label: "Standing Glute Squeeze",
            privacyLabel: "Core Engage",
            hint: "Hold desk lightly, alternate gentle hip extensions",
            privacyHint: "Engage hips and glutes",
            durationSecs: 15,
            cue: "hold",
          },
          {
            label: "Overhead Decompression",
            privacyLabel: "Tall Reach",
            hint: "Reach both arms overhead, breathe deeply, then sit back down",
            privacyHint: "Deep breath, full stretch",
            durationSecs: 15,
            cue: "relax",
          },
        ],
      },
      {
        id: "lumbar-seated",
        name: "Seated Pelvic Tilt & Figure-4",
        badge: "Advanced",
        summary: "Pelvic tilts 15s → Left figure-4 15s → Right figure-4 15s",
        cycles: 1,
        phases: [
          {
            label: "Seated Pelvic Tilts",
            privacyLabel: "Pelvic Glide",
            hint: "Roll pelvis gently forward and back on the seat",
            privacyHint: "Mobilize lower spine",
            durationSecs: 15,
            cue: "contract",
          },
          {
            label: "Left Figure-4 Stretch",
            privacyLabel: "Left Hip Ease",
            hint: "Left ankle over right knee; hinge slightly forward with tall spine",
            privacyHint: "Hinge gently and breathe",
            durationSecs: 15,
            cue: "hold",
          },
          {
            label: "Right Figure-4 Stretch",
            privacyLabel: "Right Hip Ease",
            hint: "Right ankle over left knee; hinge forward to release deep hip",
            privacyHint: "Exhale and soften hip",
            durationSecs: 15,
            cue: "hold",
          },
        ],
      },
    ],
  },

  breathing: {
    kind: "breathing",
    name: "Physiological Sigh",
    privacyTitle: "Breath Cadence",
    tagline: "Double inhale and extended exhale to reset screen apnea in 45 seconds",
    whyItMatters:
      "Intense screen focus triggers shallow breathing ('screen apnea'). Two stacked nasal inhales followed by a slow mouth exhale rapidly activates vagal calm.",
    howToSteps: [
      "Inhale deeply through your nose (~80%), then add a quick top-up nasal sip.",
      "Exhale slowly and smoothly through your mouth for 6 seconds, dropping shoulders.",
    ],
    cautions: ["Return to normal breathing depth if you feel lightheaded."],
    modes: [
      {
        id: "breath-sigh",
        name: "Cyclic Physiological Sigh",
        badge: "Core",
        summary: "Inhale 2s + Top-up 1s → Slow exhale 6s × 5 rounds",
        cycles: 5,
        phases: [
          {
            label: "Deep Nasal Inhale",
            privacyLabel: "Inhale",
            hint: "Breathe in steadily through your nose to ~80%",
            privacyHint: "Steady inhale",
            durationSecs: 2,
            cue: "contract",
          },
          {
            label: "Top-Up Sip",
            privacyLabel: "Peak Sip",
            hint: "Add one quick nasal sip to fully expand alveoli",
            privacyHint: "Quick top-up sip",
            durationSecs: 1,
            cue: "hold",
          },
          {
            label: "Long Slow Exhale",
            privacyLabel: "Slow Exhale",
            hint: "Exhale smoothly through mouth for 6s and drop shoulders",
            privacyHint: "Long slow exhale",
            durationSecs: 6,
            cue: "relax",
          },
        ],
      },
      {
        id: "breath-box",
        name: "4-4-4-4 Box Breathing",
        badge: "Advanced",
        summary: "Inhale 4s → Hold 4s → Exhale 4s → Hold 4s × 4 rounds",
        cycles: 4,
        phases: [
          {
            label: "Inhale 4s",
            privacyLabel: "Inhale",
            hint: "Steady nasal inhale for 4 seconds",
            privacyHint: "Inhale 4s",
            durationSecs: 4,
            cue: "contract",
          },
          {
            label: "Full Hold 4s",
            privacyLabel: "Hold",
            hint: "Hold gently with throat relaxed",
            privacyHint: "Hold softly 4s",
            durationSecs: 4,
            cue: "hold",
          },
          {
            label: "Exhale 4s",
            privacyLabel: "Exhale",
            hint: "Smooth, even exhale for 4 seconds",
            privacyHint: "Exhale 4s",
            durationSecs: 4,
            cue: "relax",
          },
          {
            label: "Empty Rest 4s",
            privacyLabel: "Stillness",
            hint: "Pause calmly before the next cycle",
            privacyHint: "Pause 4s",
            durationSecs: 4,
            cue: "focus",
          },
        ],
      },
      {
        id: "breath-diaphragm",
        name: "Diaphragmatic Reset",
        badge: "Advanced",
        summary: "Belly inhale 4s · Pause 1s · Slow exhale 6s × 5 rounds",
        cycles: 5,
        phases: [
          {
            label: "Belly Inhale",
            privacyLabel: "Deep Belly Inhale",
            hint: "Keep chest and shoulders still; expand lower abdomen on inhale",
            privacyHint: "Draw breath low into belly",
            durationSecs: 4,
            cue: "contract",
          },
          {
            label: "Soft Pause",
            privacyLabel: "Gentle Pause",
            hint: "Keep neck and upper traps soft without straining",
            privacyHint: "Shoulders quiet and low",
            durationSecs: 1,
            cue: "hold",
          },
          {
            label: "Extended Exhale",
            privacyLabel: "Slow Exhale",
            hint: "Exhale smoothly for 6s as abdomen draws naturally inward",
            privacyHint: "Release tension on slow exhale",
            durationSecs: 6,
            cue: "relax",
          },
        ],
      },
    ],
  },

  micro_check: {
    kind: "micro_check",
    name: "Blink & Jaw Release",
    privacyTitle: "Micro Reset",
    tagline: "18-second full blink lipid expression plus jaw and shoulder unclench",
    whyItMatters:
      "Incomplete screen blinks starve the tear film of protective lipids, while unconscious jaw clenching builds temple and masseter tension.",
    howToSteps: [
      "Close eyes fully and squeeze eyelids gently for 3s, then open and blink softly.",
      "Rest tongue on palate, part back teeth slightly, and drop shoulders.",
    ],
    cautions: ["Use eyelid muscles only — never press on eyeballs with fingers."],
    modes: [
      {
        id: "micro-blink-jaw",
        name: "18s Blink & Unclench",
        badge: "Core",
        summary: "Full squeeze 3s · Soft blink 3s × 2 → Unclench jaw 6s",
        cycles: 1,
        phases: [
          {
            label: "Full Eyelid Squeeze",
            privacyLabel: "Close Gently",
            hint: "Close eyes completely and squeeze lids gently for 3s",
            privacyHint: "Close eyes 3s",
            durationSecs: 3,
            cue: "contract",
          },
          {
            label: "Open & Spread Tear Film",
            privacyLabel: "Soft Open",
            hint: "Open naturally and blink twice softly",
            privacyHint: "Relax around eyes",
            durationSecs: 3,
            cue: "relax",
          },
          {
            label: "Second Eyelid Squeeze",
            privacyLabel: "Second Close",
            hint: "Squeeze eyelids gently closed again for 3s",
            privacyHint: "Close eyes 3s",
            durationSecs: 3,
            cue: "contract",
          },
          {
            label: "Smooth Brow",
            privacyLabel: "Soften Brow",
            hint: "Open softly and release forehead tension",
            privacyHint: "Unfurrow brow",
            durationSecs: 3,
            cue: "relax",
          },
          {
            label: "Unclench Jaw & Shoulders",
            privacyLabel: "Unclench",
            hint: "Part back teeth slightly, tongue on palate, shoulders down",
            privacyHint: "Release jaw and shoulders",
            durationSecs: 6,
            cue: "focus",
          },
        ],
      },
    ],
  },

  chair_squat: {
    kind: "chair_squat",
    name: "Chair Sit-to-Stand",
    privacyTitle: "Metabolic Pulse",
    tagline: "Engage quads and glutes to clear post-meal glucose and afternoon brain fog",
    whyItMatters:
      "Unbroken sitting switches off lower-body glucose uptake. Ten controlled chair sit-to-stands trigger insulin-independent GLUT4 transport across your largest muscle groups.",
    howToSteps: [
      "Plant feet shoulder-width in front of your chair and stand tall through heels.",
      "Squeeze glutes for 1 second at full hip extension with knees tracking toes.",
      "Hinge hips back slowly until lightly tapping the seat, then rise again.",
    ],
    cautions: ["Ensure rolling office chairs are stable before tapping back down."],
    modes: [
      {
        id: "squat-chair",
        name: "Chair Sit-to-Stand",
        badge: "Core",
        summary: "Rise 2s · Glute lock 1s · Controlled tap 2s × 10 reps",
        cycles: 10,
        phases: [
          {
            label: "Drive to Stand",
            privacyLabel: "Rise Up",
            hint: "Drive through heels to full standing posture",
            privacyHint: "Rise smoothly with the beat",
            durationSecs: 2,
            cue: "contract",
          },
          {
            label: "Top Glute Squeeze",
            privacyLabel: "Peak Lock",
            hint: "Squeeze glutes at the top for 1s",
            privacyHint: "Hold tall alignment",
            durationSecs: 1,
            cue: "hold",
          },
          {
            label: "Controlled Seat Tap",
            privacyLabel: "Slow Lower",
            hint: "Hinge hips back slowly to tap the seat lightly",
            privacyHint: "Lower with control",
            durationSecs: 2,
            cue: "relax",
          },
        ],
      },
      {
        id: "squat-hover",
        name: "Hover Half-Squat",
        badge: "Advanced",
        summary: "Lower 2s · 45° hover 4s · Stand tall 2s × 6 sets",
        cycles: 6,
        phases: [
          {
            label: "Hinge to Half-Squat",
            privacyLabel: "Sink Steady",
            hint: "Sit hips back to a 45°–60° knee bend with neutral spine",
            privacyHint: "Lower smoothly with neutral back",
            durationSecs: 2,
            cue: "contract",
          },
          {
            label: "Isometric Seat Hover",
            privacyLabel: "Static Hold",
            hint: "Hover just above the chair for 4s, engaging quads and glutes",
            privacyHint: "Hold steady and breathe evenly",
            durationSecs: 4,
            cue: "hold",
          },
          {
            label: "Stand & Release",
            privacyLabel: "Rise Tall",
            hint: "Press floor away to stand tall and exhale",
            privacyHint: "Return upright smoothly",
            durationSecs: 2,
            cue: "relax",
          },
        ],
      },
    ],
  },

  hip_flexor: {
    kind: "hip_flexor",
    name: "Hip Flexor Release",
    privacyTitle: "Anterior Hip Ease",
    tagline: "Lengthen shortened iliopsoas muscles to stop anterior pelvic pull on your lower back",
    whyItMatters:
      "Hours at a 90° seated hip angle adaptively shorten the iliopsoas, pulling the lumbar spine into shear stress upon standing. Brief pelvic-tucked lunges restore neutral pelvis balance.",
    howToSteps: [
      "Hold desk or chair lightly and step one leg back into a compact split stance.",
      "Key cue: tuck tailbone slightly under and brace lower abs to prevent lower-back arching.",
      "Shift weight gently forward until a clean stretch opens across the front hip.",
    ],
    cautions: ["Prioritize the gentle tailbone tuck over a wide stance."],
    modes: [
      {
        id: "hip-lunge",
        name: "Desk-Assisted Hip Lunge",
        badge: "Core",
        summary: "Left hip 20s → Switch 4s → Right hip 20s",
        cycles: 1,
        phases: [
          {
            label: "Left Hip Flexor Lunge",
            privacyLabel: "Left Hip Open",
            hint: "Left leg back, tuck tailbone slightly to lengthen left front hip",
            privacyHint: "Keep core lightly engaged and breathe slowly",
            durationSecs: 20,
            cue: "contract",
          },
          {
            label: "Switch Stance",
            privacyLabel: "Switch Side",
            hint: "Step left foot in and set right foot back smoothly",
            privacyHint: "Transition balance calmly",
            durationSecs: 4,
            cue: "relax",
          },
          {
            label: "Right Hip Flexor Lunge",
            privacyLabel: "Right Hip Open",
            hint: "Right leg back, tuck tailbone under to open right iliopsoas",
            privacyHint: "Exhale evenly without arching lower back",
            durationSecs: 20,
            cue: "contract",
          },
        ],
      },
      {
        id: "hip-chair-drop",
        name: "Seated Edge Hip Drop",
        badge: "Advanced",
        summary: "Left edge drop 20s → Right edge drop 20s",
        cycles: 1,
        phases: [
          {
            label: "Left Seated Hip Drop",
            privacyLabel: "Left Seated Ease",
            hint: "Perch on left chair edge, drop left knee back and sit tall",
            privacyHint: "Anchor seat and open left hip gently",
            durationSecs: 20,
            cue: "hold",
          },
          {
            label: "Right Seated Hip Drop",
            privacyLabel: "Right Seated Ease",
            hint: "Shift to right chair edge, drop right knee back with tall torso",
            privacyHint: "Switch side and breathe steadily",
            durationSecs: 20,
            cue: "hold",
          },
        ],
      },
    ],
  },

  thoracic_rotation: {
    kind: "thoracic_rotation",
    name: "Thoracic Rotation",
    privacyTitle: "Mid-Back Mobility",
    tagline: "Unlock rotational mid-back mobility and open tight pectorals without lumbar torque",
    whyItMatters:
      "Laptop hunching stiffens the thoracic spine in flexion, forcing the neck and lower back to over-rotate. Pelvis-anchored thoracic twists restore clean upper-quarter mobility.",
    howToSteps: [
      "Sit tall with both feet flat and knees pointing straight ahead.",
      "Inhale to lengthen crown upward before initiating rotation.",
      "Exhale, rest one hand on the opposite knee, and rotate ribcage gently backward.",
    ],
    cautions: ["Rotate from the mid-back ribcage rather than cranking the neck."],
    modes: [
      {
        id: "thoracic-seated-twist",
        name: "Seated Cross-Knee Twist",
        badge: "Core",
        summary: "Lengthen 3s → Left twist 12s → Lengthen 3s → Right twist 12s × 2",
        cycles: 2,
        phases: [
          {
            label: "Inhale & Lengthen Spine",
            privacyLabel: "Axial Lift",
            hint: "Anchor sit bones, knees forward, inhale tall through crown",
            privacyHint: "Sit tall and inhale deeply",
            durationSecs: 3,
            cue: "contract",
          },
          {
            label: "Exhale Rotate Left",
            privacyLabel: "Left Twist",
            hint: "Right hand on left knee — exhale and turn ribcage left",
            privacyHint: "Pelvis still, rotate left smoothly",
            durationSecs: 12,
            cue: "hold",
          },
          {
            label: "Center & Lengthen",
            privacyLabel: "Center Lift",
            hint: "Return to center and inhale to lengthen spine",
            privacyHint: "Return centered and inhale",
            durationSecs: 3,
            cue: "contract",
          },
          {
            label: "Exhale Rotate Right",
            privacyLabel: "Right Twist",
            hint: "Left hand on right knee — exhale and turn ribcage right",
            privacyHint: "Pelvis still, rotate right smoothly",
            durationSecs: 12,
            cue: "hold",
          },
        ],
      },
      {
        id: "thoracic-wall-angel",
        name: "Wall Angel Chest Opener",
        badge: "Advanced",
        summary: "Slide up to Y 3s · Draw down to W 3s × 8 sets",
        cycles: 8,
        phases: [
          {
            label: "Wall Slide Up to Y",
            privacyLabel: "Upward Glide",
            hint: "Back and head against wall, glide bent arms smoothly overhead",
            privacyHint: "Glide arms upward with ribs down",
            durationSecs: 3,
            cue: "contract",
          },
          {
            label: "Draw Elbows to W",
            privacyLabel: "Scapular Set",
            hint: "Slide elbows down into W to engage lower traps and open pecs",
            privacyHint: "Draw elbows down smoothly",
            durationSecs: 3,
            cue: "relax",
          },
        ],
      },
    ],
  },

  ankle_pump: {
    kind: "ankle_pump",
    name: "Ankle Pump & Glide",
    privacyTitle: "Distal Flow",
    tagline: "Discreet under-desk ankle pumps and sciatic nerve flossing for lower-limb flow",
    whyItMatters:
      "Static sitting slows deep-vein blood flow while chair edges compress the sciatic nerve behind the thigh. Rhythmic ankle pumps and neural flossing restore circulation invisibly.",
    howToSteps: [
      "Extend shins slightly under your desk and pull toes strongly upward toward shins.",
      "Point toes firmly forward and down, then circle ankles smoothly.",
      "For sciatic flossing: extend knee and flex toes while lifting gaze slightly; lower leg as chin nods.",
    ],
    cautions: ["Sciatic flossing should feel smooth and gentle — never bow head while extending knee."],
    modes: [
      {
        id: "ankle-dvt-pump",
        name: "Under-Desk Ankle Pump",
        badge: "Core",
        summary: "Dorsiflex 2s · Plantarflex 2s · Ankle circle 2s × 10 sets",
        cycles: 10,
        phases: [
          {
            label: "Dorsiflex Toes Up",
            privacyLabel: "Pull Up",
            hint: "Pull toes strongly toward shins to engage anterior leg",
            privacyHint: "Flex toes smoothly upward",
            durationSecs: 2,
            cue: "contract",
          },
          {
            label: "Plantarflex Point Down",
            privacyLabel: "Point Out",
            hint: "Point toes firmly forward to flush deep calf veins",
            privacyHint: "Point toes smoothly forward",
            durationSecs: 2,
            cue: "hold",
          },
          {
            label: "Smooth Ankle Circle",
            privacyLabel: "Soft Circle",
            hint: "Roll ankles gently through a full circle",
            privacyHint: "Circle ankles lightly",
            durationSecs: 2,
            cue: "relax",
          },
        ],
      },
      {
        id: "ankle-sciatic-floss",
        name: "Seated Sciatic Nerve Floss",
        badge: "Advanced",
        summary: "Left extend & gaze up 4s · Release 3s → Right 4s · Release 3s × 5",
        cycles: 5,
        phases: [
          {
            label: "Left Leg Extend + Gaze Up",
            privacyLabel: "Left Glide",
            hint: "Extend left knee, flex toes up, and lift chin slightly to glide nerve",
            privacyHint: "Extend left leg smoothly with level-up gaze",
            durationSecs: 4,
            cue: "contract",
          },
          {
            label: "Bend Knee + Soft Nod",
            privacyLabel: "Soft Return",
            hint: "Lower left foot and nod chin gently to unload tension",
            privacyHint: "Lower leg and relax neck",
            durationSecs: 3,
            cue: "relax",
          },
          {
            label: "Right Leg Extend + Gaze Up",
            privacyLabel: "Right Glide",
            hint: "Extend right knee, flex toes up, and lift chin slightly in sync",
            privacyHint: "Extend right leg smoothly with level-up gaze",
            durationSecs: 4,
            cue: "contract",
          },
          {
            label: "Bend Knee + Soft Nod",
            privacyLabel: "Soft Return",
            hint: "Lower right foot and breathe evenly",
            privacyHint: "Lower leg and settle",
            durationSecs: 3,
            cue: "relax",
          },
        ],
      },
    ],
  },
};

export const EXERCISE_GUIDES = EXERCISE_GUIDES_ZH;

export function getExerciseGuides(
  locale: AppLocale = "zh-CN"
): Record<string, ExerciseGuideInfo> {
  switch (locale) {
    case "zh-TW":
      return EXERCISE_GUIDES_ZH_TW;
    case "en":
      return EXERCISE_GUIDES_EN;
    case "ja":
      return EXERCISE_GUIDES_JA;
    case "ko":
      return EXERCISE_GUIDES_KO;
    case "ru":
      return EXERCISE_GUIDES_RU;
    default:
      return EXERCISE_GUIDES_ZH;
  }
}

const OFFICE_PRESETS_ZH: OfficePresetSpec[] = [
  {
    presetId: "preset-sit-stand-desk",
    badge: "坐站交替",
    iconKey: "sit_stand",
    title: "升降桌交替",
    subtitle: "已坐满 45 分钟，切换站立姿态 15 分钟",
    scheduleSummary: "每 45 分钟",
    sound: "chime",
    trigger: {
      type: "interval",
      every_minutes: 45,
      reset_on_idle: true,
    },
  },
  {
    presetId: "preset-post-lunch-glucose",
    badge: "餐后代谢",
    iconKey: "post_lunch",
    kind: "chair_squat",
    selectedModeId: "squat-chair",
    title: "餐后控糖起坐",
    subtitle: "餐后 10 次椅式起坐，激活臀腿平抑血糖困倦",
    scheduleSummary: "工作日 12:45",
    sound: "woodblock",
    trigger: {
      type: "fixed_time",
      times: ["12:45"],
      weekdays: [1, 2, 3, 4, 5],
    },
  },
  {
    presetId: "preset-posture-legs",
    badge: "体态校准",
    iconKey: "posture_align",
    title: "坐姿归正",
    subtitle: "放下二郎腿，双脚平踩地面，坐骨坐稳椅面",
    scheduleSummary: "每 35 分钟",
    sound: "drop",
    trigger: {
      type: "interval",
      every_minutes: 35,
      reset_on_idle: true,
    },
  },
  {
    presetId: "preset-walk-restroom",
    badge: "离座循环",
    iconKey: "walk_break",
    title: "离座走动",
    subtitle: "离开工位接水或去洗手间，活动下肢循环",
    scheduleSummary: "每 100 分钟",
    sound: "bowl",
    trigger: {
      type: "interval",
      every_minutes: 100,
      reset_on_idle: true,
    },
  },
];

const OFFICE_PRESETS_EN: OfficePresetSpec[] = [
  {
    presetId: "preset-sit-stand-desk",
    badge: "Sit-Stand",
    iconKey: "sit_stand",
    title: "Sit-Stand Alternation",
    subtitle: "45m seated — raise desk for 15m standing work",
    scheduleSummary: "Every 45m",
    sound: "chime",
    trigger: {
      type: "interval",
      every_minutes: 45,
      reset_on_idle: true,
    },
  },
  {
    presetId: "preset-post-lunch-glucose",
    badge: "Post-Meal",
    iconKey: "post_lunch",
    kind: "chair_squat",
    selectedModeId: "squat-chair",
    title: "Post-Meal Sit-to-Stand",
    subtitle: "10 controlled chair squats after lunch to curb afternoon fog",
    scheduleSummary: "Weekdays 12:45",
    sound: "woodblock",
    trigger: {
      type: "fixed_time",
      times: ["12:45"],
      weekdays: [1, 2, 3, 4, 5],
    },
  },
  {
    presetId: "preset-posture-legs",
    badge: "Posture",
    iconKey: "posture_align",
    title: "Posture Alignment",
    subtitle: "Uncross legs, plant feet flat, and align pelvis",
    scheduleSummary: "Every 35m",
    sound: "drop",
    trigger: {
      type: "interval",
      every_minutes: 35,
      reset_on_idle: true,
    },
  },
  {
    presetId: "preset-walk-restroom",
    badge: "Step Away",
    iconKey: "walk_break",
    title: "Step Away Break",
    subtitle: "Leave the desk briefly for water and circulation",
    scheduleSummary: "Every 100m",
    sound: "bowl",
    trigger: {
      type: "interval",
      every_minutes: 100,
      reset_on_idle: true,
    },
  },
];

export const OFFICE_SCENE_PRESETS = OFFICE_PRESETS_ZH;

export function getOfficePresets(
  locale: AppLocale = "zh-CN"
): OfficePresetSpec[] {
  switch (locale) {
    case "zh-TW":
      return OFFICE_PRESETS_ZH_TW;
    case "en":
      return OFFICE_PRESETS_EN;
    case "ja":
      return OFFICE_PRESETS_JA;
    case "ko":
      return OFFICE_PRESETS_KO;
    case "ru":
      return OFFICE_PRESETS_RU;
    default:
      return OFFICE_PRESETS_ZH;
  }
}

export function resolveWorkoutMode(
  kind: TaskKind,
  modeId?: string | null,
  customParams?: CustomWorkoutParams | null,
  locale: AppLocale = "zh-CN"
): WorkoutModeSpec | null {
  const guides = getExerciseGuides(locale);
  const guide = guides[kind];
  if (!guide) return null;

  const found =
    guide.modes.find((m) => m.id === modeId) ?? guide.modes[0] ?? null;
  if (!found) return null;

  if (found.id === "kegel-custom" && customParams) {
    const setsWord =
      locale === "zh-TW"
        ? "組"
        : locale === "en"
          ? "sets"
          : locale === "ja"
            ? "セット"
            : locale === "ko"
              ? "세트"
              : locale === "ru"
                ? "подх."
                : "组";
    const secSuffix =
      locale === "ja"
        ? "秒"
        : locale === "ko"
          ? "초"
          : locale === "ru"
            ? " с"
            : "s";
    const summary = `${customParams.contract_secs}${secSuffix} · ${customParams.hold_secs}${secSuffix} · ${customParams.relax_secs}${secSuffix} × ${customParams.cycles} ${setsWord}`;
    return {
      ...found,
      cycles: Math.max(1, customParams.cycles),
      summary,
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

export function getWeekdayLabels(
  locale: AppLocale = "zh-CN"
): { day: number; short: string; full: string }[] {
  switch (locale) {
    case "en":
      return [
        { day: 1, short: "M", full: "Mon" },
        { day: 2, short: "T", full: "Tue" },
        { day: 3, short: "W", full: "Wed" },
        { day: 4, short: "T", full: "Thu" },
        { day: 5, short: "F", full: "Fri" },
        { day: 6, short: "S", full: "Sat" },
        { day: 7, short: "S", full: "Sun" },
      ];
    case "ja":
      return [
        { day: 1, short: "月", full: "月曜" },
        { day: 2, short: "火", full: "火曜" },
        { day: 3, short: "水", full: "水曜" },
        { day: 4, short: "木", full: "木曜" },
        { day: 5, short: "金", full: "金曜" },
        { day: 6, short: "土", full: "土曜" },
        { day: 7, short: "日", full: "日曜" },
      ];
    case "ko":
      return [
        { day: 1, short: "월", full: "월요일" },
        { day: 2, short: "화", full: "화요일" },
        { day: 3, short: "수", full: "수요일" },
        { day: 4, short: "목", full: "목요일" },
        { day: 5, short: "금", full: "금요일" },
        { day: 6, short: "토", full: "토요일" },
        { day: 7, short: "일", full: "일요일" },
      ];
    case "ru":
      return [
        { day: 1, short: "Пн", full: "Пн" },
        { day: 2, short: "Вт", full: "Вт" },
        { day: 3, short: "Ср", full: "Ср" },
        { day: 4, short: "Чт", full: "Чт" },
        { day: 5, short: "Пт", full: "Пт" },
        { day: 6, short: "Сб", full: "Сб" },
        { day: 7, short: "Вс", full: "Вс" },
      ];
    case "zh-TW":
      return [
        { day: 1, short: "一", full: "週一" },
        { day: 2, short: "二", full: "週二" },
        { day: 3, short: "三", full: "週三" },
        { day: 4, short: "四", full: "週四" },
        { day: 5, short: "五", full: "週五" },
        { day: 6, short: "六", full: "週六" },
        { day: 7, short: "日", full: "週日" },
      ];
    default:
      return [
        { day: 1, short: "一", full: "周一" },
        { day: 2, short: "二", full: "周二" },
        { day: 3, short: "三", full: "周三" },
        { day: 4, short: "四", full: "周四" },
        { day: 5, short: "五", full: "周五" },
        { day: 6, short: "六", full: "周六" },
        { day: 7, short: "日", full: "周日" },
      ];
  }
}

export const WEEKDAY_LABELS = getWeekdayLabels("zh-CN");
