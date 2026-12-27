import { en as cardEn } from './card.en.js'
import { zh as cardZh } from './card.zh.js'
import { UI_EN } from './page.en.js'
import { UI_ZH } from './page.zh.js'
export const NS = 'skill-mcp-panel'
export { UI_EN, UI_ZH, cardEn, cardZh }
export const en = { ...cardEn, ...UI_EN }
export const zh = { ...cardZh, ...UI_ZH }
export const pageKeys = Object.keys(UI_EN)
