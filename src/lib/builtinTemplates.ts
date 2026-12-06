import {
  CustomWorkoutParams,
  ExerciseGuideInfo,
  OfficePresetSpec,
  TaskKind,
  WorkoutModeSpec,
} from "../types";

export const EXERCISE_GUIDES: Record<string, ExerciseGuideInfo> = {
  cervical: {
    kind: "cervical",
    name: "颈椎深度康复操",
    privacyTitle: "颈轴轻复位",
    tagline: "坐姿即可完成的骨科级护颈方案 · 专治乌龟颈、富贵包与肩颈僵痛",
    whyItMatters:
      "紧盯屏幕时头部每向前探出 2.5 厘米，颈椎椎间盘承受的剪切力就会翻倍增加约 4.5 公斤。相比容易伤椎间盘的『乱转脖子』，康复医学公认最安全有效的是『麦肯基水平收下巴』与『手掌等长静力对抗』——在工位坐着 48 秒即可唤醒深层颈屈肌。",
    howToSteps: [
      "麦肯基收下巴：眼睛平视前方，将下巴水平向后平移（挤出双下巴感），感受后脑勺向上拔高、颈后温和牵拉。",
      "手掌等长对抗：手掌分别抵住额头/后脑勺/左右侧，头与手互相较劲但『保持头部静止不动』，零磨损强化颈部肌肉护甲。",
      "斜方肌与肩胛提肌舒展：对侧肩膀主动下沉，头部轻柔侧倾或向腋下 45° 低头，精准解开脖子根部的酸痛结节。",
    ],
    cautions: [
      "切忌快速猛烈『画大圈甩脖子』或大幅度仰头挤压颈椎后侧关节。",
      "等长抗阻只需出 30%~40% 的温和力量，若出现手臂放射性麻木请立即停止。",
    ],
    modes: [
      {
        id: "cervical-chintuck",
        name: "麦肯基水平收下巴",
        badge: "免费开放",
        proOnly: false,
        summary: "水平后收保持 5s · 舒缓回正 3s × 6 组（48 秒快速矫正探颈姿态）",
        cycles: 6,
        phases: [
          {
            label: "水平收下巴",
            privacyLabel: "轴向回正",
            hint: "视线平视，下巴水平向后推，让耳垂回到肩膀正上方",
            privacyHint: "挺拔颈后，保持平稳呼吸",
            durationSecs: 5,
            cue: "contract",
          },
          {
            label: "温和放松",
            privacyLabel: "舒缓归位",
            hint: "卸除紧绷感，保持挺拔坐姿自然呼吸",
            privacyHint: "放松双肩与颈部",
            durationSecs: 3,
            cue: "relax",
          },
        ],
      },
      {
        id: "cervical-isometric",
        name: "手掌顶头等长抗阻",
        badge: "Pro 进阶",
        proOnly: true,
        summary: "前额 / 脑后 / 左侧 / 右侧静力对抗各 6s × 2 轮（零关节磨损强化颈肌）",
        cycles: 2,
        phases: [
          {
            label: "前额掌根静力对抗",
            privacyLabel: "前向稳态激活",
            hint: "手掌抵住前额，头向前轻顶、手向后稳住，头部保持不动",
            privacyHint: "保持静态张力 6 秒，切勿憋气",
            durationSecs: 6,
            cue: "hold",
          },
          {
            label: "脑后双手静力对抗",
            privacyLabel: "后向稳态激活",
            hint: "手掌托住后脑勺，头向后轻靠发力对抗，唤醒颈后深层肌群",
            privacyHint: "平稳发力，肩膀自然下沉",
            durationSecs: 6,
            cue: "hold",
          },
          {
            label: "左侧手掌静力对抗",
            privacyLabel: "左向稳态激活",
            hint: "左手抵住左太阳穴上方，头向左轻顶对抗，保持头颈笔直",
            privacyHint: "维持均匀呼吸与温和张力",
            durationSecs: 6,
            cue: "hold",
          },
          {
            label: "右侧手掌静力对抗",
            privacyLabel: "右向稳态激活",
            hint: "右手抵住右侧头部，头向右轻顶对抗，感受颈侧深层支撑感",
            privacyHint: "平稳保持后准备放松",
            durationSecs: 6,
            cue: "hold",
          },
        ],
      },
      {
        id: "cervical-stretch",
        name: "斜方肌 & 肩胛提肌深层拉伸",
        badge: "Pro 进阶",
        proOnly: true,
        summary: "左右侧倾各 15s + 左右低头看腋下 45° 各 15s（专治落枕感与脖子根酸痛）",
        cycles: 1,
        phases: [
          {
            label: "右侧上斜方肌拉伸",
            privacyLabel: "左侧轻倾",
            hint: "左耳轻找左肩，右肩刻意下沉远离耳朵，停留深呼吸",
            privacyHint: "轻柔舒展颈肩右侧",
            durationSecs: 15,
            cue: "relax",
          },
          {
            label: "左侧上斜方肌拉伸",
            privacyLabel: "右侧轻倾",
            hint: "右耳轻找右肩，左肩下沉，感受左侧颈根温和拉长",
            privacyHint: "换侧轻柔舒展",
            durationSecs: 15,
            cue: "relax",
          },
          {
            label: "右侧肩胛提肌精准拉伸",
            privacyLabel: "左前低头舒展",
            hint: "转头看向左腋下 45° 并微微低头，解开右颈根最酸痛点",
            privacyHint: "深慢呼吸，不做弹振拉扯",
            durationSecs: 15,
            cue: "focus",
          },
          {
            label: "左侧肩胛提肌精准拉伸",
            privacyLabel: "右前低头舒展",
            hint: "转头看向右腋下 45° 并微微低头，左肩自然下坠放松",
            privacyHint: "缓慢呼气，回正头颈",
            durationSecs: 15,
            cue: "focus",
          },
        ],
      },
    ],
  },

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

  wrist: {
    kind: "wrist",
    name: "手腕 & 手指腱鞘舒缓操",
    privacyTitle: "腕指微放松",
    tagline: "程序员与高频键鼠党必备 · 释放腕管正中神经压迫与腱鞘紧绷",
    whyItMatters:
      "每天敲击键盘上万次、长时间悬腕握鼠标，会让前臂屈肌群持续充血僵硬、腕管内压力升高，诱发『鼠标手（腕管综合征）』与大拇指/食指腱鞘炎。每 90 分钟做一套肌腱滑动与伸屈腕对拉，能给腕管腾出空间并润滑腱鞘滑液。",
    howToSteps: [
      "合十与反向屈伸：胸前双手合十缓慢下压手腕（拉伸小臂内侧），再手背相对轻压（放松小臂外侧）。",
      "五指肌腱滑动：依次完成『直指 → 钩拳 → 握拳 → 完全张开五指』，让屈指肌腱在腱鞘内顺滑滑动。",
      "绕腕与神经滑动：慢速画圆活动腕关节；进阶模式配合手臂侧展与头颈轻倾滑动正中神经。",
    ],
    cautions: [
      "手腕拉伸到『温和酸胀』即可，切忌暴力掰手腕引发关节囊损伤。",
    ],
    modes: [
      {
        id: "wrist-carpal",
        name: "48 秒腕管减压与肌腱滑动",
        badge: "免费开放",
        proOnly: false,
        summary: "合十伸腕 12s → 手背屈腕 12s → 五指肌腱开合 12s → 慢速绕腕 12s",
        cycles: 1,
        phases: [
          {
            label: "胸前合十下压伸腕",
            privacyLabel: "内侧舒展",
            hint: "掌心相对合十于胸前，手腕缓缓下移，拉伸小臂内侧屈肌",
            privacyHint: "温和保持手腕舒展",
            durationSecs: 12,
            cue: "contract",
          },
          {
            label: "手背相对温和屈腕",
            privacyLabel: "外侧舒展",
            hint: "双手指尖朝下、手背轻贴，放松长期悬空敲键盘的腕伸肌",
            privacyHint: "双肩下沉，轻柔屈腕",
            durationSecs: 12,
            cue: "hold",
          },
          {
            label: "五指握拳与扇形张开",
            privacyLabel: "指节律动",
            hint: "先握紧拳头再最大限度张开五指，反复 5 次润滑指屈肌腱鞘",
            privacyHint: "跟随节拍张合手指",
            durationSecs: 12,
            cue: "focus",
          },
          {
            label: "十指交扣慢速绕腕",
            privacyLabel: "关节环绕",
            hint: "双手十指轻轻交扣，顺时针、逆时针柔和画大圆",
            privacyHint: "轻柔环绕放松腕关节",
            durationSecs: 12,
            cue: "relax",
          },
        ],
      },
      {
        id: "wrist-nerve",
        name: "正中神经滑动松解操",
        badge: "Pro 进阶",
        proOnly: true,
        summary: "侧平举勾腕展指 4s · 垂腕收指 4s × 6 组（深度缓解手指发麻与小臂酸胀）",
        cycles: 6,
        phases: [
          {
            label: "展臂立掌伸腕",
            privacyLabel: "远端舒展",
            hint: "手臂向侧方微展，掌心向外勾起手腕，感受小臂温和牵拉感",
            privacyHint: "动作柔和，不追求强烈麻感",
            durationSecs: 4,
            cue: "contract",
          },
          {
            label: "屈肘垂腕回松",
            privacyLabel: "近端回松",
            hint: "微微屈肘、手腕自然垂落放松，让正中神经顺滑回位",
            privacyHint: "彻底卸除手臂张力",
            durationSecs: 4,
            cue: "relax",
          },
        ],
      },
    ],
  },

  upper_back: {
    kind: "upper_back",
    name: "W 字夹背 & 胸椎打开",
    privacyTitle: "肩背舒展",
    tagline: "告别圆肩驼背与后背『膏肓痛』 · 40 秒把内扣的肩膀拉回正位",
    whyItMatters:
      "全天双手前伸操作键鼠，会让胸小肌持续缩短、后背菱形肌与中下斜方肌被拉长『罢工』，形成圆肩驼背、呼吸变浅以及肩胛骨内侧缝隙顽固酸痛。坐姿『W 字外旋夹肩胛』能精准激活背肌、撑开胸廓。",
    howToSteps: [
      "坐直沉肩：坐在椅子前 1/2 处，腰背立直，不要耸肩。",
      "W 字外旋夹背：双臂屈肘抬起呈英文字母『W』，大拇指朝后，向后向下夹紧两片肩胛骨（想象后背夹住一支笔）。",
      "顶峰微停回放：感受后背肩胛骨缝微热收紧 3 秒，再吸气轻柔回放。",
    ],
    cautions: [
      "夹背时脖子保持修长，切忌把肩膀耸到耳朵边（用上斜方肌代偿）。",
      "腰部保持稳定，不要靠猛挺肚子（腰椎超伸）代替胸椎打开。",
    ],
    modes: [
      {
        id: "upper-w-squeeze",
        name: "坐姿 W 字外旋夹肩胛",
        badge: "免费开放",
        proOnly: false,
        summary: "W 字后夹保持 3s · 舒缓回放 2s × 8 组（40 秒消除后背僵硬酸痛）",
        cycles: 8,
        phases: [
          {
            label: "W 字外旋夹紧肩胛",
            privacyLabel: "向后收拢",
            hint: "屈肘成 W 形，大拇指朝后，向后向下夹紧两片肩胛骨缝",
            privacyHint: "沉肩夹背，打开胸口",
            durationSecs: 3,
            cue: "contract",
          },
          {
            label: "放松回正吸气",
            privacyLabel: "舒缓回正",
            hint: "双臂柔和回位，顺畅吸气准备下一次",
            privacyHint: "松开后背紧绷感",
            durationSecs: 2,
            cue: "relax",
          },
        ],
      },
      {
        id: "upper-catcow",
        name: "坐姿猫牛式脊柱波浪",
        badge: "Pro 进阶",
        proOnly: true,
        summary: "吸气挺胸展肩 4s · 呼气含胸松肩胛 4s × 6 组（逐节唤醒僵死胸椎）",
        cycles: 6,
        phases: [
          {
            label: "吸气开胸（牛式延展）",
            privacyLabel: "吸气展胸",
            hint: "双手扶膝，吸气胸口向前上方打开，肩胛骨温和内收",
            privacyHint: "深吸气舒展胸廓前侧",
            durationSecs: 4,
            cue: "contract",
          },
          {
            label: "呼气拱背（猫式松解）",
            privacyLabel: "呼气松背",
            hint: "缓慢呼气，含胸微低头，把两片肩胛骨向两侧宽宽拉开",
            privacyHint: "呼气拉开后背筋膜",
            durationSecs: 4,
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
    name: "腰椎减压 & 起身臀肌唤醒",
    privacyTitle: "起身舒展",
    tagline: "释放坐姿 1.5 倍腰椎间盘负荷 · 告别腰酸背痛与『死臀综合征』",
    whyItMatters:
      "瘫坐或前倾办公时，第 4、5 腰椎间盘承受的压力高达站立位的 150%~185%，同时臀大肌长期被压迫缺血失活、髋屈肌缩短，起身时容易腰部僵硬酸痛。每小时起身做一次麦肯基托腰后伸与夹臀唤醒，是腰椎最好的『减压阀』。",
    howToSteps: [
      "起身托腰温和后伸：双脚与肩同宽站立，双手掌根托住后腰，骨盆微向前推、胸口向上温和舒展。",
      "臀肌等长唤醒：站立或扶椅背向后轻抬腿，主动收紧臀部 3~5 秒唤醒休眠臀大肌。",
      "不便起身时可选『坐姿模式』：在椅面上做骨盆前后滚动与 4 字翘腿拉伸梨状肌。",
    ],
    cautions: [
      "托腰后伸重在胸腰段温和延展，不要过度折腰或屏住呼吸。",
    ],
    modes: [
      {
        id: "lumbar-standing",
        name: "45 秒起身托腰减压 & 臀肌唤醒",
        badge: "免费开放",
        proOnly: false,
        summary: "起身托腰后伸 15s → 站立夹臀唤醒 15s → 举臂展髋深呼吸 15s",
        cycles: 1,
        phases: [
          {
            label: "起身双手托腰温和后伸",
            privacyLabel: "起身延展",
            hint: "离开座椅站稳，双手托住后腰，温和挺胸后展释放椎间盘压力",
            privacyHint: "自然起身，温和舒展腰背",
            durationSecs: 15,
            cue: "contract",
          },
          {
            label: "站姿收臀展髋唤醒",
            privacyLabel: "核心稳态",
            hint: "扶桌沿交替向后轻摆腿并主动收紧臀肌，唤醒久坐麻木的臀部",
            privacyHint: "激活下肢与髋部微循环",
            durationSecs: 15,
            cue: "hold",
          },
          {
            label: "高举双臂全身拔高",
            privacyLabel: "深吸舒展",
            hint: "双手向上伸懒腰拉长侧腰肋间肌，深呼吸两次后轻松落座",
            privacyHint: "深长呼吸，全身舒展放松",
            durationSecs: 15,
            cue: "relax",
          },
        ],
      },
      {
        id: "lumbar-seated",
        name: "坐姿骨盆泵水 & 4 字梨状肌拉伸",
        badge: "Pro 进阶",
        proOnly: true,
        summary: "坐姿骨盆前后倾 15s → 左侧 4 字拉臀 15s → 右侧 4 字拉臀 15s（专治臀深层酸麻）",
        cycles: 1,
        phases: [
          {
            label: "坐姿骨盆前后滚动",
            privacyLabel: "腰骶微动",
            hint: "坐在椅面上缓慢做『立腰挺腹 ↔ 放松平腰』交替，润滑腰椎间盘",
            privacyHint: "轻柔活动骨盆与下背部",
            durationSecs: 15,
            cue: "contract",
          },
          {
            label: "左腿 4 字梨状肌拉伸",
            privacyLabel: "左侧舒缓",
            hint: "左脚踝搭在右膝上，保持腰背挺直微微前倾，松解左臀深层紧绷",
            privacyHint: "保持挺腰微前倾，深慢呼吸",
            durationSecs: 15,
            cue: "hold",
          },
          {
            label: "右腿 4 字梨状肌拉伸",
            privacyLabel: "右侧舒缓",
            hint: "换右脚踝搭在左膝上，挺直腰背微前倾，缓解久坐坐骨压迫感",
            privacyHint: "均匀呼气，彻底放松臀髋",
            durationSecs: 15,
            cue: "hold",
          },
        ],
      },
    ],
  },

  breathing: {
    kind: "breathing",
    name: "45 秒生理叹息 & 专注呼吸",
    privacyTitle: "呼吸节律",
    tagline: "斯坦福神经科学实验室验证 · 消除『盯屏憋气缺氧』最快平复心率与脑雾",
    whyItMatters:
      "研究发现超过 80% 的人在专注回消息、改代码时会无意识陷入『屏幕呼吸暂停（Screen Apnea）』——呼吸变浅甚至短暂屏气，导致血液二氧化碳升高、午后头昏脑胀与莫名烦躁。只需 5 次『双吸一长呼』生理叹息，45 秒即可重启副交感神经。",
    howToSteps: [
      "生理叹息法：先用鼻子深吸气到 80% 满 → 不呼出，紧接着用鼻子快速再短促『补吸一口』撑开微小肺泡 → 用嘴细长缓慢呼气 6 秒排空。",
      "4-4-4-4 箱式呼吸：吸气 4s → 屏息 4s → 呼气 4s → 屏息 4s，适合重要会议或深度编码前进入心流。",
    ],
    cautions: [
      "呼气越细长柔和效果越好；如感到轻微头晕，恢复自然呼吸幅度即可。",
    ],
    modes: [
      {
        id: "breath-sigh",
        name: "斯坦福「生理叹息」极速减压",
        badge: "免费开放",
        proOnly: false,
        summary: "鼻吸 2s + 短促补吸 1s → 细长慢呼 6s × 5 轮（45 秒清空焦虑与缺氧脑雾）",
        cycles: 5,
        phases: [
          {
            label: "第一段：鼻子深吸气",
            privacyLabel: "深吸充盈",
            hint: "用鼻子平稳深吸气至胸腹 80% 充盈",
            privacyHint: "平稳吸气",
            durationSecs: 2,
            cue: "contract",
          },
          {
            label: "第二段：再短促补吸一口！",
            privacyLabel: "峰值补吸",
            hint: "不呼气，紧接着再用鼻子快速补吸一小口到顶！",
            privacyHint: "再轻吸一小口到顶",
            durationSecs: 1,
            cue: "hold",
          },
          {
            label: "细长缓慢呼气到底",
            privacyLabel: "悠长慢呼",
            hint: "像吹蜡烛火苗不灭一样，用嘴细长缓慢呼气 6 秒，双肩彻底沉下来",
            privacyHint: "细长缓慢呼气，释放紧绷",
            durationSecs: 6,
            cue: "relax",
          },
        ],
      },
      {
        id: "breath-box",
        name: "4-4-4-4 箱式心流专注呼吸",
        badge: "Pro 进阶",
        proOnly: true,
        summary: "吸气 4s → 屏息 4s → 呼气 4s → 屏息 4s × 4 轮（快速平定思绪进入深度专注）",
        cycles: 4,
        phases: [
          {
            label: "平稳鼻吸 4s",
            privacyLabel: "吸气上行",
            hint: "跟随光点沿方框上边匀速吸气",
            privacyHint: "匀速吸气 4 秒",
            durationSecs: 4,
            cue: "contract",
          },
          {
            label: "轻柔屏息 4s",
            privacyLabel: "满盈停留",
            hint: "保持肺部充盈，放松喉咙不紧绷",
            privacyHint: "轻柔停留 4 秒",
            durationSecs: 4,
            cue: "hold",
          },
          {
            label: "匀速慢呼 4s",
            privacyLabel: "呼气下行",
            hint: "缓慢均匀吐尽气息",
            privacyHint: "匀速呼气 4 秒",
            durationSecs: 4,
            cue: "relax",
          },
          {
            label: "空肺静息 4s",
            privacyLabel: "静谧停留",
            hint: "安静停留 4 秒，感受心率平稳回落",
            privacyHint: "平静等待下一轮",
            durationSecs: 4,
            cue: "focus",
          },
        ],
      },
    ],
  },

  micro_check: {
    kind: "micro_check",
    name: "18 秒睑板腺润眼 & 松牙关",
    privacyTitle: "微姿态自查",
    tagline: "只需 18 秒的超爽微习惯 · 挤出锁水睑板腺油脂 + 松开紧咬的后槽牙",
    whyItMatters:
      "眼科临床发现许多『干眼症』滴再多人工泪液也没用，根源是盯屏幕时只做『半眨眼』，眼睑边缘的睑板腺油脂排不出来，泪液瞬间蒸发；同时专注时人会无意识紧咬后槽牙、耸肩皱眉，引发太阳穴胀痛与咬肌僵硬。",
    howToSteps: [
      "完全闭眼挤压：轻轻闭眼后，再稍微用力『紧闭眼皮 3 秒』，把温润的睑板腺锁水脂质挤到眼球表面，再自然睁开。",
      "松牙关三连自查：舌尖轻抵上颚，让上下后槽牙自然分开 2 毫米缝隙，眉头舒展，双肩沉下来。",
    ],
    cautions: [
      "是用眼轮匝肌用力闭紧上下眼皮，切勿用手去揉搓按压眼球。",
    ],
    modes: [
      {
        id: "micro-blink-jaw",
        name: "18 秒润眼挤脂 & 松牙关三连检",
        badge: "免费开放",
        proOnly: false,
        summary: "用力闭眼挤脂 3s · 睁眼铺膜 3s × 2 次 → 松后槽牙沉肩坐正 6s（短平快极度舒适）",
        cycles: 1,
        phases: [
          {
            label: "第 1 次：用力紧闭双眼",
            privacyLabel: "轻闭润泽",
            hint: "上下眼皮完全闭合再微微用力紧闭 3 秒，挤出睑板腺锁水油脂",
            privacyHint: "完全闭上双眼保持 3 秒",
            durationSecs: 3,
            cue: "contract",
          },
          {
            label: "自然睁开轻眨铺匀",
            privacyLabel: "柔和睁眼",
            hint: "放松睁开眼睛，轻眨两下让脂质泪膜铺满角膜",
            privacyHint: "放松眼周肌群",
            durationSecs: 3,
            cue: "relax",
          },
          {
            label: "第 2 次：再次紧闭润眼",
            privacyLabel: "二次润泽",
            hint: "再做一次完全紧闭双眼 3 秒，缓解眼干酸涩",
            privacyHint: "再次轻闭双眼 3 秒",
            durationSecs: 3,
            cue: "contract",
          },
          {
            label: "自然睁开舒展眉头",
            privacyLabel: "眉眼舒展",
            hint: "柔和睁眼，松开紧锁的眉心",
            privacyHint: "舒展眉心与眼周",
            durationSecs: 3,
            cue: "relax",
          },
          {
            label: "松开后槽牙 · 沉肩坐满椅面",
            privacyLabel: "松颌沉肩",
            hint: "舌尖轻顶上颚，让上下后槽牙分开留出缝隙！双肩下沉，臀部坐回椅面深处",
            privacyHint: "松开牙关与双肩，端正坐姿",
            durationSecs: 6,
            cue: "focus",
          },
        ],
      },
    ],
  },
};

/** One-click scenario-based custom reminder presets for sedentary office workers */
export const OFFICE_SCENE_PRESETS: OfficePresetSpec[] = [
  {
    presetId: "preset-sit-stand-desk",
    badge: "升降桌党必备",
    emoji: "🪑",
    title: "升降桌：坐 / 站交替节拍",
    subtitle: "已连续坐满 45 分钟啦！把升降桌升起来站立办公 15 分钟，护腰又清醒",
    scheduleSummary: "每隔 45 分钟循环（空闲自动重置）",
    sound: "chime",
    trigger: {
      type: "interval",
      every_minutes: 45,
      reset_on_idle: true,
    },
  },
  {
    presetId: "preset-post-lunch-glucose",
    badge: "告别下午食困",
    emoji: "🍱",
    title: "餐后黄金抗食困：散步 / 提踵",
    subtitle: "午饭后 15~30 分钟是血糖峰值期，起身走动 3 分钟或在桌下做组提踵，下午不犯困",
    scheduleSummary: "工作日 12:45 定点提醒",
    sound: "woodblock",
    trigger: {
      type: "fixed_time",
      times: ["12:45"],
      weekdays: [1, 2, 3, 4, 5],
    },
  },
  {
    presetId: "preset-posture-legs",
    badge: "防骨盆歪斜",
    emoji: "🦵",
    title: "二郎腿 & 瘫坐姿态自查",
    subtitle: "抓包检查：现在是不是又翘二郎腿或半瘫在椅子上啦？双脚平踩地面、臀部坐满椅深～",
    scheduleSummary: "每隔 35 分钟循环",
    sound: "drop",
    trigger: {
      type: "interval",
      every_minutes: 35,
      reset_on_idle: true,
    },
  },
  {
    presetId: "preset-walk-restroom",
    badge: "打断久坐憋尿",
    emoji: "🚶",
    title: "去接水走动 & 别憋尿提醒",
    subtitle: "已经连续忙了快两小时，真正离开工位去趟茶水间或洗手间，走够 100 步再回来！",
    scheduleSummary: "每隔 100 分钟循环",
    sound: "bowl",
    trigger: {
      type: "interval",
      every_minutes: 100,
      reset_on_idle: true,
    },
  },
];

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
