# 技能表复选框视觉重构规范（checkbox-restyle）

> 作者：ui-designer（task-26）· 日期：2026-12-27 · 树：tree-02820df63560ef10（P2 收敛与 1.15.0 发布）· 目标构建：下一版 1.15.0（前端实现 task-27）。
> 输入：用户反馈「左边小方框太丑了」（当前原生 24×24 方框，见 `.sandbox/reports/checkbox/user-ugly-crop.webp`）；PM 验收标准（18px 左右、圆角 4–5、边框 1.5px、三处一致、三态/悬停/焦点/禁用/只读/暗色、仅 Host tokens、保留原生 input 语义与 28×28 / 44×44 命中、不改行高）。
> 范围：技能表格**行复选**、**表头全选**、**390 compact 全选**三处；不改其他页面复选框（`.skn_checkbox`、`.skn_entryOption input` 等）本轮保持原状。不改实现/测试；本规范由 frontend-arch 实现，冻结后 ui-designer 视觉复验。

## 1. 现状与问题（构建 335,844B @10:01:29 实测）

- 三处均为原生 `<input type="checkbox">`：`appearance:auto`、24×24、圆角 0、浏览器默认深灰粗边/方块（勾选时系统蓝或黑色块）；与 Host tokens 和技能管理台的圆角/线条语言不一致。
- 命中：`.skn_checkHit` 为 28×28（fine）/44×44（coarse）的 label；input 居中 24×24；390 compact label 44×44、input 当前 24–26（文字已隐藏）。行高：1440 83/63/63/83px；390 fine 首行 90；coarse 110；表顶 390 fine 202 / coarse 218。
- 当前 DOM 锚点：行 `data-skn-row-select={name}`；表头 `data-skn-select-all="true"`；compact `data-skn-select-all-compact-input="true"`（label 上 `data-skn-select-all-compact="true"`、input aria-label「全选当前筛选结果（N 个）」）；`aria-checked`（mixed/true/false）与 `indeterminate` 属性/property 由现有逻辑维护。
- 目标：统一为 **18×18 圆角方框**（轻量描边 + 品牌填充 + 白色勾/横线），仍由原生 input 承载语义与键盘/读屏；命中区与行高不变。

## 2. 视觉规格

| 属性 | 值 | 说明 |
|---|---|---|
| 视觉框 `.skn_checkBox` | **18×18px**、`box-sizing:border-box`、`border-radius:5px` | 行/表头/390 compact 三处完全一致；18px 在 28×28 中心留 5px 呼吸圈 |
| 描边（未选） | `1.5px solid color-mix(in srgb, var(--dsw-alias-label-primary) 46%, transparent)` | 亮≈#919191（白底对比≈3.2:1）、暗≈#858586（#232324 底对比≈4.2:1）；比 `border-l4` 更清晰，又不抢文字 |
| 底（未选） | `var(--dsw-alias-bg-layer-1)` | 亮白 / 暗 #232324；在选中行蓝底上仍为实底，避免透色 |
| 勾选填充 | `var(--dsw-alias-brand-primary)`，边框同色 | 亮 = rgb(15,17,21)（黑）；暗 = rgb(249,250,251)（白）——与开关/主按钮同 token，自动翻转，**不硬编码白/黑** |
| 勾选标记 | `::after` 用 2px `border-left` + `border-bottom`，颜色 `currentColor = var(--dsw-alias-label-primary-foreground)`；约 9×4.5px、`rotate(-45deg)`、圆角 1px、居中 | 亮底上为白勾（rgb(255,255,255)），暗底上为深勾（rgb(15,17,21)）；**无 SVG/无硬编码颜色** |
| 半选（indeterminate） | 同勾选填充/边框；`::before` 9×2px、圆角 1px、`background: currentColor` 居中；隐藏 `::after` | 与原生 `:indeterminate` 伪类同步；`aria-checked="mixed"` 不变 |
| 悬停（hover:hover & 未禁用） | 未选：边框 `color-mix(label-primary 68%, transparent)`、底 `var(--dsw-alias-interactive-bg-hover)`；已选/半选：底 `color-mix(in srgb, var(--dsw-alias-brand-primary) 88%, var(--dsw-alias-label-primary-foreground))`、边框 brand | 不新增阴影/不位移；仅颜色过渡 |
| 焦点环（focus-visible） | `outline: var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary)); outline-offset:2px` 画在 `.skn_checkBox` | 外径 26px，完全落在 28×28 label 内（coarse 44 更宽松）；**实测亮色 = rgb(65,118,230) 2px（回退 state-business-primary；与输入框/按钮一致）**；暗色同逻辑回退 rgb(122,170,255)；**不裁剪**（label `overflow:visible`） |
| 禁用/只读 | `.skn_checkBox { opacity:.5 }`；label/input `cursor:not-allowed`；无 hover 变化 | `:disabled`（只读 `writable=false`、无结果）与 `[aria-disabled="true"]`（锁/忙碌）同视觉；勾选/半选状态保留 |
| 过渡 | `background-color 120ms ease, border-color 120ms ease`；`prefers-reduced-motion:reduce` 关闭 | 与开关/按钮节奏一致 |

**亮/暗 tokens 实测（335,844 解析值，供验收核对）**

| Token | 亮色 | 暗色 |
|---|---|---|
| `--dsw-alias-brand-primary` / `--dsw-alias-button-primary-fill` | rgb(15,17,21) | rgb(249,250,251) |
| `--dsw-alias-label-primary-foreground` | rgb(255,255,255) | rgb(15,17,21) |
| `--dsw-alias-label-primary` | rgb(15,17,21) | rgb(249,250,251) |
| `--dsw-alias-bg-layer-1` | rgb(255,255,255) | rgb(35,35,36) |
| `--dsw-alias-interactive-bg-hover` | rgba(38,49,72,.06) | rgba(255,255,255,.08) |
| `--dsw-alias-state-business-primary` | rgb(65,118,230) | rgb(122,170,255) |
| `--dsw-focus-ring-width` / 回退 `--dsw-alias-state-business-primary` | 2px / rgb(65,118,230)（实测 outline） | 2px / rgb(122,170,255) |
| `--dsw-alias-border-l4`（参考） | rgba(0,0,0,.16) | rgba(255,255,255,.20) |

> 仅上表 Host token（及基于 token 的 `color-mix`）可用于颜色；尺寸/圆角（18px、5px、1.5px、2px、9px 等）为几何常量。**新 CSS 不允许出现颜色字面量（#hex/rgb()/white/black）。**

## 3. DOM 结构（三处统一：原生 input 透明覆盖 + `.skn_checkBox`）

```html
<!-- 行复选（SkillsListView SkillRow） -->
<label class="skn_checkHit">
  <input type="checkbox" class="skn_rowCheck" data-skn-row-select={name}
    aria-label="选择「{name}」" checked disabled? aria-disabled? />
  <span class="skn_checkBox" aria-hidden="true"></span>
</label>

<!-- 表头全选（SkillsListView thead） -->
<label class="skn_checkHit skn_checkHitHead">
  <input type="checkbox" class="skn_selectAll" data-skn-select-all="true" ref={selectAllRef}
    aria-checked={someSelected ? "mixed" : allSelected} checked disabled? aria-disabled? />
  <span class="skn_checkBox" aria-hidden="true"></span>
</label>

<!-- 390 紧凑全选（SkillsToolBand） -->
<label class="skn_compactSelectAll" data-skn-select-all-compact="true" title="全选当前筛选结果（N 个）">
  <input type="checkbox" class="skn_selectAll" data-skn-select-all-compact-input="true" ref={compactRef}
    aria-checked={someSelected ? "mixed" : allSelected} checked disabled? aria-disabled? />
  <span class="skn_checkBox" aria-hidden="true"></span>
  <span>全选当前筛选结果（N 个）</span> <!-- 保留或移除均可；若保留，必须只隐藏它，不能隐藏 .skn_checkBox -->
</label>
```

**硬性要求**
1. **input 仍是真正的原生 checkbox**：不可 `display:none` / `visibility:hidden` / `tabindex=-1`；用 `position:absolute; inset:0; width:100%; height:100%; opacity:0; appearance:none;` 覆盖整个 label。键盘 Space、Tab 聚焦、读屏、`aria-checked`、`indeterminate`（property + 伪类）全部保持。
2. **锚点/属性不变**：`data-skn-row-select`、`data-skn-select-all`、`data-skn-select-all-compact-input`、`data-skn-select-all-compact`、`skn_rowCheck`/`skn_selectAll`、refs/effects/onChange/aria-label/disabled/aria-disabled 均保留；label 内“input + span”结构不要破坏现有测试（`label .skn_checkHit`、`input` 在 label 内）。
3. **compact 文字隐藏选择器必须改**：现有 `.skn_compactSelectAll > span{display:none}` 会把新增的 `.skn_checkBox` 一起隐藏！改为 `.skn_compactSelectAll > span:not(.skn_checkBox){display:none}`，或直接移除文字 span（aria-label/title 已足够，label innerText 仍为空）。
4. **不改变布局/行高**：`.skn_checkHit` 保持 `width:28px;height:28px`（coarse 44×44）；compact label 44×44；`position:relative` 仅用于 input 覆盖；不要改 td/th padding、table grid 列宽、行内边距。
5. **input 覆盖命中**：新 input 尺寸 = label 命中（fine 28×28 / coarse 44×44），比旧 24 更好；`label` 内 span 设 `pointer-events:none`，点击由 input/label 原生触发，无双重切换。

## 4. CSS 参考实现（可调整选择器组织，但值与状态必须一致）

```css
/* 命中容器：保留 28×28 / coarse 44×44 */
.skn_checkHit{position:relative;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;flex:none;cursor:pointer;vertical-align:middle}
.skn_checkHit:has(input:disabled),.skn_checkHit:has(input[aria-disabled="true"]){cursor:not-allowed}

/* 原生 input 透明铺满 label（保留语义/键盘/读屏/indeterminate） */
.skn_checkHit .skn_rowCheck,.skn_checkHit .skn_selectAll,.skn_compactSelectAll .skn_selectAll{position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;opacity:0;cursor:pointer;appearance:none;-webkit-appearance:none;z-index:1}
.skn_checkHit .skn_rowCheck:disabled,.skn_checkHit .skn_selectAll:disabled,.skn_compactSelectAll .skn_selectAll:disabled{cursor:not-allowed}
.skn_compactSelectAll{position:relative}
.skn_compactSelectAll > span:not(.skn_checkBox){display:none} /* 保留 44×44 仅图标；若删文字 span 则不需要 */

/* 视觉框 18×18 */
.skn_checkBox{position:relative;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;box-sizing:border-box;flex:none;border:1.5px solid color-mix(in srgb,var(--dsw-alias-label-primary) 46%,transparent);border-radius:5px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary-foreground);pointer-events:none;transition:background-color 120ms ease,border-color 120ms ease}

/* 已选 / 半选：品牌填充 */
.skn_rowCheck:checked + .skn_checkBox,.skn_selectAll:checked + .skn_checkBox,.skn_rowCheck:indeterminate + .skn_checkBox,.skn_selectAll:indeterminate + .skn_checkBox{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary)}

/* 勾 */
.skn_checkBox::after{content:"";position:absolute;left:50%;top:50%;width:9px;height:4.5px;border-left:2px solid currentColor;border-bottom:2px solid currentColor;border-radius:1px;transform:translate(-50%,-62%) rotate(-45deg);opacity:0}
.skn_rowCheck:checked + .skn_checkBox::after,.skn_selectAll:checked + .skn_checkBox::after{opacity:1}

/* 横线 */
.skn_checkBox::before{content:"";position:absolute;left:50%;top:50%;width:9px;height:2px;border-radius:1px;background:currentColor;transform:translate(-50%,-50%);opacity:0}
.skn_rowCheck:indeterminate + .skn_checkBox::before,.skn_selectAll:indeterminate + .skn_checkBox::before{opacity:1}
.skn_rowCheck:indeterminate + .skn_checkBox::after,.skn_selectAll:indeterminate + .skn_checkBox::after{opacity:0}

/* hover（仅 hover 设备、未禁用） */
@media (hover:hover){
  .skn_checkHit:hover .skn_rowCheck:not(:disabled):not([aria-disabled="true"]) + .skn_checkBox,
  .skn_checkHit:hover .skn_selectAll:not(:disabled):not([aria-disabled="true"]) + .skn_checkBox,
  .skn_compactSelectAll:hover .skn_selectAll:not(:disabled):not([aria-disabled="true"]) + .skn_checkBox{border-color:color-mix(in srgb,var(--dsw-alias-label-primary) 68%,transparent);background:var(--dsw-alias-interactive-bg-hover)}
  .skn_checkHit:hover .skn_rowCheck:checked:not(:disabled) + .skn_checkBox,
  .skn_checkHit:hover .skn_selectAll:checked:not(:disabled) + .skn_checkBox,
  .skn_compactSelectAll:hover .skn_selectAll:checked:not(:disabled) + .skn_checkBox,
  .skn_checkHit:hover .skn_rowCheck:indeterminate:not(:disabled) + .skn_checkBox,
  .skn_checkHit:hover .skn_selectAll:indeterminate:not(:disabled) + .skn_checkBox,
  .skn_compactSelectAll:hover .skn_selectAll:indeterminate:not(:disabled) + .skn_checkBox{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 88%,var(--dsw-alias-label-primary-foreground));border-color:var(--dsw-alias-brand-primary)}
}

/* 焦点环（画在视觉框，26px 外径落在 28/44 label 内） */
.skn_rowCheck:focus-visible + .skn_checkBox,.skn_selectAll:focus-visible + .skn_checkBox{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}

/* 禁用/只读/忙碌 */
.skn_rowCheck:disabled + .skn_checkBox,.skn_selectAll:disabled + .skn_checkBox,.skn_rowCheck[aria-disabled="true"] + .skn_checkBox,.skn_selectAll[aria-disabled="true"] + .skn_checkBox{opacity:.5}

@media (prefers-reduced-motion:reduce){.skn_checkBox{transition:none}}
```

**必须清理的旧规则（否则会拉伸/隐藏新 input）**
- `.skn_rowCheck,.skn_selectAll{width:16px…}`、`{width:24px;height:24px;margin:0}`、coarse 的 `{width:22px…}` / `{width:26px;height:26px;padding:9px;box-sizing:content-box}`（client.css 约 359/360/434–436/452/472 行）。
- `.skn_checkHit .skn_rowCheck,.skn_checkHit .skn_selectAll{width:24px…}`（约 486/489 行）。
- `.skn_compactSelectAll .skn_selectAll{margin:0}` 可保留但无意义；`.skn_compactSelectAll > span{display:none}` 必须按 §3.3 修改。
- 保留 `.skn_rowCheck:disabled,.skn_selectAll:disabled` 的禁用行为（新规则接管 cursor/opacity 到 span；input 本身可保留 not-allowed）。

## 5. 兼容/可访问性/测试注意

- **键盘**：Tab 聚焦 input（`opacity:0` 原生可聚焦），Space 切换；focus-visible 时焦点环画在 `.skn_checkBox`；焦点进入/离开不改变布局。
- **读屏**：input `role=checkbox`（原生）、`aria-label` 不变；表头/compact 的 `aria-checked=mixed` 保留；`indeterminate` 仍由 ref effect 设置（React 设置 `el.indeterminate`，CSS `:indeterminate` 即匹配；**不要**用 `aria-checked` 替代 property）。
- **原生行为**：`label` 点击、`input.click()`、Playwright `check()/uncheck()` 仍有效（opacity:0 元素可交互）；无需 JS 改动。建议 DOM 单测断言：三处 label 内存在 `.skn_checkBox` 且 `aria-hidden=true`；row/header/compact anchor 不变；compact label 文本为空/隐藏但 `.skn_checkBox` 可见 18×18。
- **`:has()`**：仅用于 label 的 not-allowed 光标；宿主 Chromium 支持；若需完全保守可去掉 `:has`（非关键）。
- **不改变行高/表顶**：`.skn_checkHit` 28/44、td/th padding、card grid 均不动；预期 1440 行高 83/63/63/83、390 fine 90/91、coarse 110/111、表顶 202/218 与 335,844 完全一致。
- **compact**：`.skn_compactSelectAll` 44×44、仅 `.skn_checkBox` 18×18 可见（文字隐藏），aria-label/title 保留；不得因 `> span` 规则误隐藏 `.skn_checkBox`。
- **范围**：其他复选框（`.skn_checkbox`、`.skn_entryOption input`）本轮不改；后续可复用同一组 token/尺寸。

## 6. 验收清单（复验结果见 §9）

1. **视觉**：1440 亮色表格左列不再是原生方框——18×18、圆角 5px、1.5px 轻描边；未选/checked（黑底白勾）/indeterminate（黑底白横线）/hover/focus-visible/disabled/选中行高亮/表头全选三态；三处（行/表头/compact）一致。
2. **亮暗**：亮色 checked = rgb(15,17,21) 底 + rgb(255,255,255) 勾；暗色 checked = rgb(249,250,251) 底 + rgb(15,17,21) 勾；暗色未选描边/底可见；focus ring 亮黑/暗白；无硬编码颜色（新 CSS grep `#`/`rgb`/`white`/`black` 不得出现在颜色属性）。
3. **尺寸/命中**：`.skn_checkHit` 28×28 fine / 44×44 coarse；新 input 覆盖整个 label（28/44）；compact 44×44；`.skn_checkBox` 18×18。
4. **不变**：1440 行高 83/63/63/83 不变；390 fine 表顶 202、首行高 90、首屏 6@844/7@900；390 coarse 表顶 218、行高 ~110、首屏 5；compact 44×44、status 151.8/139.8、Row1 无重叠；无横向溢出/无裁切。
5. **交互**：键盘 Tab 到表头/行/compact 可见 2px 焦点环；Space 切换行；全选/半选/清空三态同步（compact + 隐藏表头 + 行）；`aria-checked=mixed/true/false`、`indeterminate`、`data-skn-*` 锚点全部保持；`/` 清空选择不受影响；行 selected 高亮下仍清晰。
6. **disabled/只读**：禁用 checkbox 可见但变淡（box opacity .5），不可点；读屏仍报告 disabled；只读/无结果/锁状态不报错。
7. **对比截图**：before/after 1440 亮/暗、390 fine/coarse、三态；保存 `.sandbox/reports/checkbox/`（`before-*` 已抓：原生基线；实现冻结后抓 `after-*` 并生成并排对比）。

## 7. 附带评估（lead 问询）

### 7.1 390 coarse 首屏 5 整行是否可微调达标
- 现状（335,844）：390×900 coarse 表顶 218；前 6 行高 110+111+111+137+111+111 = **691px** → 第 6 行底 = **909px**，超出 900 仅 **9px**；390×844 只显示 5 整行（第 6 部分）。
- 可行微调（若要求 coarse 390×900 ≥6 整行）：仅 coarse 下把 `tr.skn_skillRow` 的上下 padding 由 10px 降到 **8px**（每行 −4px → 6 行 −24px → 第 6 行底 **885px**，余 15px），或降到 9px（−12px → 897px，余 3px）；44px 命中区（复选 label/名称/开关/图表）不受影响，行高变 106/107/133→约 106（仅 coarse），fine/桌面不变。
- 但 390×844 coarse 仍只能 5 整行（要 6 整行需 6 行总和 ≤626，即均高 ≤104，需更激进压缩/改 chrome）；fine 390 已满足 6@844、7@900。
- **最终处理（已实现并复验，见 §9）**：Lead 决定收敛——coarse 且容器 ≤520 时行 `padding:10px 4px → 8px 4px`（仅 coarse 窄屏）；实测行高 110/111/137 → **106/107/133**、表顶仍 218、390×900 第 6 行底 **885px**（6 整行）、390×844 仍 5 整行；44px 命中（行复选 label/input、名称、开关、compact、筛选）全部保持。fine/桌面行高不变。

### 7.2 390 设置来源行是否需改
- 现状：`@container ≤520` 下 `.skn_sourceRow` 为 `20px minmax(0,1fr)` 两列，操作区 `.skn_sourceActions{grid-column:2;justify-content:flex-start;flex-wrap:wrap}`；长路径（fixtures/skills-a、skills-b）`overflow-wrap:anywhere` 折 2 行，操作按钮折到路径下方；coarse 按钮 44×44；实测无横向溢出、无重叠、无裁切，路径完整可读。
- **建议**：不改布局（PM 已接受并写入 release 已知项）。可选后续打磨（非本轮）：操作区 `justify-content:flex-end`（视觉与短路径行右侧对齐）或给 `.skn_sourceActions` 统一最小高度；当前不影响功能/可读性/触控。

## 8. 证据与基线

- 基线（原生 24px）：`.sandbox/reports/checkbox/before-1440-light-full.png`、`before-1440-light-crop.png`、`before-1440-hover-crop.png`、`before-1440-focus-crop.png`、`before-1440-checked-crop.png`、`before-1440-indeterminate-crop.png`、`before-1440-disabled-crop.png`、`before-1440-dark-crop.png`、`before-1440-dark-checked-crop.png`、`before-390-fine-crop.png`、`before-390-fine-checked-crop.png`、`before-390-coarse-crop.png`、`before-390-coarse-partial-crop.png`；指标 `before-metrics.json`；抓取脚本 `checkbox-before.mjs`（构建 335,844B @10:01:29）。
- 实现复验（最终构建 337,762B @10:41:46，md5 6b1ba4284c4be3d2a33c3aea4a37ca76）：`after-*` 截图、`after-metrics.json`、`after-css-block.txt`（新 CSS 块，0 颜色字面量）、`compare-*.png`（11 张并排对比）与 `checkbox-review.md`（复验记录），见 §9。

## 9. 实现复验结果（最终构建 337,762B @10:41:46）

> 复验人：ui-designer · 时间：2026-12-27 10:38–10:46 · 构建：`lib/client.js` 337,762B @10:41:46（md5 `6b1ba4284c4be3d2a33c3aea4a37ca76`；sha256 `a31c8d07c738453010cbe055269e6e9f7dea8e9b43ec7aa72de7d3ac80b36068`；frontend 10:48 确认冻结）；基线 before 为 335,844B @10:01:29。证据：`.sandbox/reports/checkbox/`（`after-metrics.json`、`checkbox-review.md`、`after-*.png`、`compare-*.png`、`after-css-block.txt`）。

**结论：P0=0 / P1=0；通过，可随 1.15.0 交付。** 唯一遗留为观察项（不改不阻塞）：① 1440 首行行高 82.5px（基线 83px，−0.5px 子像素；其余 63/83 不变）；② Chromium 将 CSS `1.5px` 边框取整为 computed/绘制 1px（DPR1/2 实测相同；CSS 声明 1.5px，视觉轻量清晰；若强制像素 1.5px 可改 inset box-shadow，不必要）。

- **DOM/语义**：50 行 + 表头 + compact 共 **52 个 `.skn_checkBox`**（全部 `aria-hidden=true`）；原生 input 保留 `data-skn-row-select={name}`、`data-skn-select-all="true"`、`data-skn-select-all-compact-input="true"`、`data-skn-select-all-compact="true"`、aria-label、aria-checked、indeterminate、refs；input `opacity:0; position:absolute; inset:0` 覆盖整个 label（实测行/表头 input rect = label 28×28；coarse 44×44；compact 44×44）。
- **尺寸/布局**：视觉框实测 **18×18**、圆角 5px、label/命中 28×28（1440/390 fine）与 44×44（coarse）；1440 表顶 128、chrome 108 不变；行高 82.5/63/63/83/63/83（基线 83/63/63/83/63/83）；390 fine 表顶 202、行高 90/91/91/117、首屏 6@844/7@900；390 coarse 行 padding 8px、行高 106/107/107/133、表顶 218、390×844 5 整行（第 6 行底 885）、**390×900 6 整行**（第 6 行底 885≤900）、coarse 44 命中 7/7 全过（行 label/input、名称、开关、compact label/input、筛选）；390 status 151.8（fine）/139.8（coarse）、Row1 tabs/subnav/actions 无重叠；docSW=390、0 横向溢出。
- **亮色状态**：未选 bg rgb(255,255,255)、border `color(srgb 0.0588 0.0667 0.0824 / 0.46)`；hover border alpha 0.68、bg rgba(38,49,72,.06)；checked bg/border rgb(15,17,21)、勾 rgb(255,255,255) 2px（`::after` opacity 1）；indeterminate 同填充、横线 9×2 白色（`::before` opacity 1、`::after` opacity 0）；focus-visible outline **rgb(65,118,230) solid 2px、offset 2px**（header 与 row 均可见；画在 .skn_checkBox 上，26px 外径落在 28 label 内）；disabled 与 `[aria-disabled=true]` → box opacity 0.5、cursor not-allowed；只读（writable=false）：50/50 行 disabled、box opacity 0.5、点击不改变选择；selected 行（8% business 蓝底）下 box = rgb(15,17,21) + 白勾，清晰。
- **暗色状态**：未选 bg rgb(35,35,36)、border `color(srgb 0.976 0.980 0.984 / 0.46)`；checked bg/border rgb(249,250,251)、勾 rgb(15,17,21)；selected 行蓝底；无硬编码颜色。
- **键盘/读屏**：Tab 到表头→焦点环可见；**Space** 表头全选 206（50 行选中、aria-checked=true）→ Space 取消（0、false）；Tab 到首行→Space 选中 1 行（header/compact 均 `indeterminate=true`、`aria-checked=mixed`）→ Space 取消；390 compact 点击全选后 **Space 取消全选**（aria=false、0 行）。
- **compact**：文字隐藏（innerText=""）、title/aria-label「全选当前筛选结果（206 个）」保留；44×44 label/input + 18×18 box；三态 mixed/true/false 与表头同步；`.skn_compactSelectAll > span:not(.skn_checkBox)` 生效，.skn_checkBox 可见。
- **token 审计**：新 CSS 块 28 行，**0 颜色字面量**（`after-css-block.txt`）；引用 `--dsw-alias-bg-layer-1`、`--dsw-alias-brand-primary`、`--dsw-alias-interactive-bg-hover`、`--dsw-alias-label-primary`、`--dsw-alias-label-primary-foreground`、`--dsw-alias-state-business-primary`、`--dsw-focus-ring-width`、`--dsw-focus-ring-color`；旧 `skn_rowCheck/skn_selectAll` 24/22/26 尺寸与 padding:9 规则已清理。
- **附带**：清除筛选按钮 aria-label 已补（桌面「清除筛选」实测 aria="清除筛选"）；构建运行期无 pageerror/console.error（1440 + 390 coarse + 只读）；对比图 11 张（默认/hover/focus/checked/indeterminate/disabled/暗色/暗色 checked/390 fine/390 coarse/390 coarse partial）。

