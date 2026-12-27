/* Built from src/client by scripts/build-client.mjs — do not edit directly. */
window.__ModuleLoader__.load({
  id: "@lstions/dsh-skill-mcp-panel",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.js
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);
var import_react10 = __toESM(require("react"), 1);

// src/client/styles/client.css
var client_default = `/* @lstions/dsh-skill-mcp-panel — client styles. Host tokens only; single style tag injected by src/client/index.js. */
.skn_page{container:skn-page / inline-size;display:flex;flex-direction:column;gap:16px;color:var(--dsw-alias-label-primary);font-size:14px;line-height:22px}
.skn_page,.skn_page *{box-sizing:border-box}
.skn_pagePanel{flex:1 1 auto;min-height:0;width:100%;max-width:960px;margin:0 auto;padding:28px clamp(24px,4vw,48px) 80px;gap:20px;overflow-y:auto;overscroll-behavior:contain}
.skn_pageSettings{padding:4px 0 24px}
.skn_pageDetail{margin-top:24px;border-top:.5px solid var(--dsw-alias-border-l3);padding-top:24px}
.skn_pageRowDetail{padding-bottom:16px}
.skn_pageTab{padding-bottom:24px}
.skn_pageHead{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap}
.skn_pageHeadDetail{border-bottom:0;padding-bottom:0}
.skn_pageHeadDetail .skn_pageTitle{font-size:14px;line-height:20px;font-weight:500}
.skn_pageHeading{display:flex;flex-direction:column;gap:4px;min-width:0}
.skn_pageTitle{margin:0;font-size:20px;line-height:28px;font-weight:600;color:var(--dsw-alias-label-primary)}
.skn_pagePanel .skn_pageTitle{font-size:20px;line-height:28px}
.skn_subtitle{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
.skn_toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;min-width:0}
.skn_toolbar .skn_input{width:auto;flex:1 1 160px;max-width:320px;min-width:0}
.skn_toolbar .skn_select{flex:0 1 180px;min-width:0;width:auto}
.skn_tabToolbar{padding-bottom:4px}
.skn_content{display:flex;flex-direction:column;gap:16px}
.skn_panes{display:flex;flex-direction:column;gap:16px}
.skn_pane{display:flex;flex-direction:column;gap:16px;min-width:0}
.skn_pane[hidden],.skn_subpanel[hidden],.skn_configBlock[hidden]{display:none}
.skn_sectionTitle{margin:0;font-size:14px;line-height:20px;font-weight:600;color:var(--dsw-alias-label-primary)}
.skn_groupTitle{margin:0 0 4px;font-size:13px;line-height:18px;font-weight:600;color:var(--dsw-alias-label-secondary)}
.skn_muted{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.skn_hint{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.skn_error{margin:0;color:color-mix(in srgb,var(--dsw-alias-label-primary) 50%,var(--dsw-alias-state-error-primary));font-size:13px;line-height:18px}
.skn_warnText{color:color-mix(in srgb,var(--dsw-alias-label-primary) 50%,var(--dsw-alias-state-warn-primary))}
.skn_invalid{margin:0;color:color-mix(in srgb,var(--dsw-alias-label-primary) 50%,var(--dsw-alias-state-error-primary));font-size:12px;line-height:18px}
.skn_readOnly{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.skn_srOnly{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.skn_tabs{display:flex;align-items:center;gap:22px;border-bottom:.5px solid var(--dsw-alias-border-l3);margin-bottom:4px;overflow-x:auto}
.skn_tab{appearance:none;border:0;border-bottom:2px solid transparent;background:0 0;color:var(--dsw-alias-label-secondary);cursor:pointer;padding:8px 2px;font:inherit;font-size:15px;line-height:22px;font-weight:400;white-space:nowrap}
.skn_tab:hover{color:var(--dsw-alias-label-primary)}
.skn_tabActive{color:var(--dsw-alias-label-primary);font-weight:500;border-bottom-color:var(--dsw-alias-label-primary)}
.skn_subnav{display:flex;align-items:center;gap:18px;border-bottom:.5px solid var(--dsw-alias-border-l3);overflow-x:auto;white-space:nowrap}
.skn_subnavButton{appearance:none;border:0;border-bottom:2px solid transparent;background:0 0;color:var(--dsw-alias-label-secondary);cursor:pointer;padding:6px 0;font:inherit;font-size:13px;line-height:18px;font-weight:500;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.skn_subnavButton:hover{color:var(--dsw-alias-label-primary)}
.skn_subnavActive{color:var(--dsw-alias-label-primary);font-weight:600;border-bottom-color:var(--dsw-alias-label-primary)}
.skn_subnavCount{display:inline-flex;align-items:center;padding:0 6px;border-radius:999px;background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px}
.skn_subpanel{display:flex;flex-direction:column;gap:12px;min-width:0}
.skn_filters{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.skn_searchInput{flex:1 1 220px;max-width:320px;min-width:160px;width:auto}
.skn_filters .skn_input{width:auto}
.skn_filters .skn_select{flex:0 1 220px;min-width:160px}
.skn_count{margin-left:auto;white-space:nowrap}
.skn_chips{display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap}
.skn_chip{appearance:none;border:.5px solid var(--dsw-alias-border-l3);background:transparent;color:var(--dsw-alias-label-secondary);border-radius:999px;padding:2px 10px;font:inherit;font-size:12px;line-height:18px;cursor:pointer}
.skn_chip:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.skn_chipActive{border-color:var(--dsw-alias-border-l4);background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-primary)}
.skn_input{box-sizing:border-box;width:100%;height:32px;border:.5px solid var(--dsw-alias-border-l4);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);border-radius:var(--dsw-radius-md);padding:0 10px;font:inherit;font-size:14px;line-height:22px;min-width:0}
.skn_input::placeholder{color:var(--dsw-alias-label-secondary)}
.skn_input:focus-visible{border-color:var(--dsw-alias-state-business-primary);outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.skn_input:disabled{opacity:.5;cursor:not-allowed}
.skn_inputInvalid{border-color:var(--dsw-alias-state-error-primary)}
.skn_textarea{height:auto;min-height:80px;resize:vertical;padding:8px 10px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;line-height:18px}
.skn_select{appearance:auto;cursor:pointer}
.skn_checkbox{width:16px;height:16px;flex:none;margin:0;accent-color:var(--dsw-alias-button-primary-fill)}
.skn_checkRow{display:flex;align-items:center;gap:8px}
.skn_checkText{font-size:14px;line-height:20px;color:var(--dsw-alias-label-primary)}
.skn_button{height:36px;font:inherit;font-size:14px;line-height:22px;cursor:pointer;border-radius:var(--dsw-radius-md);padding:0 14px;border:0;background:transparent;color:var(--dsw-alias-label-primary);box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l3);display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap}
.skn_button:disabled{cursor:not-allowed;opacity:.45}
.skn_button:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
@media (hover:hover){.skn_button:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}
.skn_button:active:not(:disabled){background:var(--dsw-alias-interactive-bg-active)}
.skn_buttonSmall{height:28px;border-radius:var(--dsw-radius-sm);padding:0 10px;font-size:12px;line-height:18px}
.skn_buttonPrimary{background:var(--dsw-alias-button-primary-fill);box-shadow:none;color:var(--dsw-alias-label-primary-foreground)}
@media (hover:hover){.skn_buttonPrimary:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover)}}
.skn_buttonPrimary:disabled{color:var(--dsw-alias-label-primary-foreground);opacity:.45}
.skn_buttonGhost{box-shadow:none;color:var(--dsw-alias-label-secondary);background:transparent}
@media (hover:hover){.skn_buttonGhost:hover:not(:disabled){color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover)}}
.skn_buttonDanger{box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--dsw-alias-state-error-primary) 30%,transparent);color:color-mix(in srgb,var(--dsw-alias-label-primary) 50%,var(--dsw-alias-state-error-primary))}
@media (hover:hover){.skn_buttonDanger:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-danger)}}
.skn_linkButton{appearance:none;border:0;background:0 0;padding:2px 4px;margin:0;font:inherit;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);cursor:pointer;text-decoration:underline;text-underline-offset:2px;border-radius:var(--dsw-radius-xs)}
@media (hover:hover){.skn_linkButton:hover{color:var(--dsw-alias-label-primary)}}
.skn_linkButton:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.skn_iconButton{appearance:none;border:0;background:0 0;width:24px;height:24px;display:inline-flex;align-items:center;justify-content:center;color:var(--dsw-alias-label-secondary);cursor:pointer;border-radius:var(--dsw-radius-xs);padding:0;font:inherit;font-size:14px;line-height:1}
@media (hover:hover){.skn_iconButton:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.skn_iconButton:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.skn_reset{appearance:none;font:inherit;color:var(--dsw-alias-label-secondary);cursor:pointer;background:0 0;border:none;padding:2px 4px;font-size:12px;line-height:18px;border-radius:var(--dsw-radius-xs)}
@media (hover:hover){.skn_reset:hover:not(:disabled){color:var(--dsw-alias-label-primary)}}
.skn_reset:disabled{cursor:not-allowed;opacity:.45}
.skn_reset:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.skn_badge{display:inline-flex;align-items:center;gap:4px;border:0;border-radius:999px;padding:0 8px;min-height:20px;font-size:11px;line-height:16px;font-weight:500;white-space:nowrap;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-module-platform)}
.skn_badge-on{background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-secondary)}
.skn_badge-off{background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-secondary)}
.skn_badge-muted{background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-secondary)}
.skn_badge-ok{background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 10%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--dsw-alias-state-success-primary) 20%,transparent);color:color-mix(in srgb,var(--dsw-alias-label-primary) 50%,var(--dsw-alias-state-success-primary))}
.skn_badge-warn{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--dsw-alias-state-warn-primary) 20%,transparent);color:color-mix(in srgb,var(--dsw-alias-label-primary) 50%,var(--dsw-alias-state-warn-primary))}
.skn_badge-bad{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--dsw-alias-state-error-primary) 20%,transparent);color:color-mix(in srgb,var(--dsw-alias-label-primary) 50%,var(--dsw-alias-state-error-primary))}
.skn_badge-info{background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 10%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--dsw-alias-state-business-primary) 20%,transparent);color:color-mix(in srgb,var(--dsw-alias-label-primary) 50%,var(--dsw-alias-state-business-primary))}
.skn_badges{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap}
.skn_groups,.skn_rows,.skn_conflicts,.skn_servers,.skn_importReport,.skn_rootsList{list-style:none;margin:0;padding:0}
.skn_groups,.skn_conflicts,.skn_servers{display:flex;flex-direction:column;gap:8px}
.skn_group{border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-bg-layer-2);overflow:hidden}
.skn_groupHead{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 8px 4px 10px;background:var(--dsw-alias-bg-module-platform);border-bottom:.5px solid transparent}
.skn_groupHead:has(+ .skn_rows){border-bottom-color:var(--dsw-alias-border-l2)}
.skn_groupToggle{appearance:none;flex:1;min-width:0;border:0;background:0 0;display:flex;align-items:center;gap:8px;text-align:left;cursor:pointer;padding:6px 4px;font:inherit;font-size:13px;line-height:18px;color:var(--dsw-alias-label-primary);border-radius:var(--dsw-radius-sm)}
@media (hover:hover){.skn_groupToggle:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.skn_groupToggle:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
.skn_groupName{font-weight:500;overflow-wrap:anywhere}
.skn_groupCount{flex:none}
.skn_bulkTrigger{flex:none}
.skn_chevron{color:var(--dsw-alias-label-tertiary);flex:none;transition:transform 120ms;display:inline-block;font-size:12px;line-height:1;transform:rotate(-90deg)}
.skn_chevronOpen{transform:rotate(0deg)}
.skn_rows{display:flex;flex-direction:column}
.skn_row{display:flex;align-items:flex-start;gap:12px;padding:10px 12px;border-top:1px solid var(--dsw-alias-border-l1);min-height:44px}
.skn_row:first-child{border-top:0}
.skn_rowMain{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.skn_rowHead{display:flex;align-items:center;gap:8px;min-width:0}
.skn_rowToggle{appearance:none;border:0;background:0 0;padding:2px 4px;margin:0;display:flex;align-items:center;gap:8px;flex-wrap:wrap;text-align:left;cursor:pointer;font:inherit;color:inherit;border-radius:var(--dsw-radius-sm);min-width:0}
@media (hover:hover){.skn_rowToggle:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.skn_rowToggle:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.skn_rowName{font-size:13px;line-height:18px;font-weight:500;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.skn_rowDesc{font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.skn_rowToggle[aria-expanded=true] ~ .skn_rowDesc{display:block;-webkit-line-clamp:unset;overflow:visible}
.skn_rowStatus{display:flex;flex-direction:column;gap:2px}
.skn_inlineActions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.skn_rowBusy{display:inline-flex;align-items:center}
.skn_facts{display:grid;grid-template-columns:96px minmax(0,1fr);gap:4px 12px;margin:6px 0 0}
.skn_facts dt{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.skn_facts dd{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere;min-width:0;white-space:pre-wrap}
.skn_facts dd .skn_iconButton{vertical-align:middle;margin-left:4px}
.skn_code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-module-platform);border-radius:var(--dsw-radius-xs);padding:1px 5px;overflow-wrap:anywhere}
.skn_preWrap{white-space:pre-wrap;overflow-wrap:anywhere}
.skn_switch{position:relative;display:inline-flex;align-items:center;justify-content:center;flex:none;width:44px;height:32px;vertical-align:middle}
.skn_switchInput{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer;z-index:1}
.skn_switchInput:disabled{cursor:not-allowed}
.skn_switchTrack{position:relative;width:36px;height:20px;border-radius:999px;background:transparent;box-shadow:inset 0 0 0 1px var(--dsw-alias-border-l3);transition:background 120ms,box-shadow 120ms;display:inline-block;pointer-events:none}
.skn_switchThumb{position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:999px;background:var(--dsw-alias-switch-thumb);transition:transform 120ms,background 120ms}
.skn_switchInput:checked + .skn_switchTrack{background:var(--dsw-alias-brand-primary);box-shadow:none}
.skn_switchInput:checked + .skn_switchTrack .skn_switchThumb{transform:translateX(16px);background:var(--dsw-alias-label-primary-foreground)}
.skn_switchInput:focus-visible + .skn_switchTrack{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
.skn_switchInput:disabled + .skn_switchTrack{opacity:.45}
.skn_switch[aria-busy=true] .skn_switchTrack{opacity:.7}
.skn_conflicts{display:flex;flex-direction:column;gap:12px}
.skn_conflict{border:.5px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-2);border-radius:var(--dsw-radius-lg);padding:14px 16px;display:flex;flex-direction:column;gap:8px}
.skn_conflictHighlight{border-color:var(--dsw-alias-state-business-primary);box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-state-business-primary) 30%,transparent)}
.skn_conflictHead{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.skn_conflictName{font-size:14px;line-height:18px;font-weight:600}
.skn_conflictRow{display:flex;align-items:baseline;gap:6px 8px;flex-wrap:wrap}
.skn_conflictRow code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.skn_conflictRowHead{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.skn_conflictPath{flex:1 1 100%;min-width:0}
.skn_conflictMeta{display:inline-flex;align-items:center;gap:4px;flex-wrap:nowrap;margin-left:auto;min-width:0}
.skn_empty{display:flex;flex-direction:column;align-items:flex-start;gap:8px;border:.5px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-2);border-radius:var(--dsw-radius-lg);padding:24px}
.skn_emptyIcon{font-size:20px;line-height:1;color:var(--dsw-alias-label-tertiary)}
.skn_emptyTitle{margin:0;font-size:14px;line-height:20px;font-weight:500;color:var(--dsw-alias-label-primary)}
.skn_emptyActions{display:flex;gap:8px;flex-wrap:wrap}
.skn_notice{display:flex;align-items:flex-start;gap:8px;border-radius:var(--dsw-radius-md);padding:8px 10px;font-size:13px;line-height:18px;border:.5px solid transparent}
.skn_notice-ok{background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 10%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 20%,transparent);color:color-mix(in srgb,var(--dsw-alias-label-primary) 50%,var(--dsw-alias-state-success-primary))}
.skn_notice-warn{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 20%,transparent);color:color-mix(in srgb,var(--dsw-alias-label-primary) 50%,var(--dsw-alias-state-warn-primary))}
.skn_notice-bad{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 20%,transparent);color:color-mix(in srgb,var(--dsw-alias-label-primary) 50%,var(--dsw-alias-state-error-primary))}
.skn_notice-muted{background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-secondary)}
.skn_noticeIcon{flex:none;font-weight:600}
.skn_noticeBody{flex:1;min-width:0;overflow-wrap:anywhere}
.skn_noticeDetail{opacity:.9}
.skn_noticeClose{flex:none;width:20px;height:20px;font-size:14px}
.skn_banner{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:0;padding:8px 10px;border-radius:var(--dsw-radius-md);font-size:12px;line-height:18px;border:.5px solid transparent}
.skn_bannerWarn{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 20%,transparent);color:color-mix(in srgb,var(--dsw-alias-label-primary) 50%,var(--dsw-alias-state-warn-primary))}
.skn_bannerBad{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 20%,transparent);color:color-mix(in srgb,var(--dsw-alias-label-primary) 50%,var(--dsw-alias-state-error-primary))}
.skn_bannerInfo{background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 10%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 20%,transparent);color:var(--dsw-alias-label-secondary)}
.skn_errorCard{display:flex;flex-direction:column;align-items:flex-start;gap:8px;border:.5px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 30%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 6%,transparent);border-radius:var(--dsw-radius-lg);padding:16px}
.skn_errorCard:focus{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
.skn_discovery{display:flex;flex-direction:column;gap:4px}
.skn_errors{margin:0;padding-left:18px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.skn_entryMode{border:.5px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-2);border-radius:var(--dsw-radius-lg);padding:14px 16px;display:flex;flex-direction:column;gap:8px}
.skn_entryModeControls{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.skn_entryModeControls select{min-width:180px}
.skn_mcpPage{display:flex;flex-direction:column;gap:12px;min-width:0}
.skn_mcpToolbar{justify-content:flex-start}
.skn_servers{display:flex;flex-direction:column;gap:8px}
.skn_server{border:.5px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-2);border-radius:var(--dsw-radius-lg);padding:12px 14px;display:flex;flex-direction:column;gap:8px}
.skn_serverHead{display:grid;grid-template-columns:minmax(0,1fr) auto auto;grid-template-areas:'title actions switch';align-items:center;gap:8px 12px;min-width:0}
.skn_serverActions,.skn_confirmBar{min-width:0}
.skn_serverTitle{grid-area:title;display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.skn_serverName{font-size:13px;line-height:18px;font-weight:600;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.skn_transport{font-size:12px;line-height:18px}
.skn_serverActions{grid-area:actions;display:flex;align-items:center;justify-content:flex-end;gap:6px;flex-wrap:wrap}
.skn_serverHead > .skn_switch{grid-area:switch}
.skn_confirmBar{grid-area:actions;display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap}
.skn_confirmText{margin:0;font-size:13px;line-height:18px;font-weight:500;color:color-mix(in srgb,var(--dsw-alias-label-primary) 50%,var(--dsw-alias-state-error-primary))}
.skn_serverTargetRow{display:flex;align-items:center;gap:4px;min-width:0}
.skn_serverTarget{min-width:0;overflow-wrap:anywhere}
.skn_note{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.skn_serverMeta{display:flex;align-items:center;gap:12px;flex-wrap:wrap;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.skn_statusHint{border-left:2px solid var(--dsw-alias-state-warn-primary);padding-left:8px;display:flex;flex-direction:column;gap:2px}
.skn_statusHintBad{border-left-color:var(--dsw-alias-state-error-primary)}
.skn_statusHintWarn .skn_hint{color:color-mix(in srgb,var(--dsw-alias-label-primary) 50%,var(--dsw-alias-state-warn-primary))}
.skn_statusHintBad .skn_hint{color:color-mix(in srgb,var(--dsw-alias-label-primary) 50%,var(--dsw-alias-state-error-primary))}
.skn_lastError{align-self:flex-start;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-module-platform);padding:1px 5px;border-radius:var(--dsw-radius-xs);overflow-wrap:anywhere}
.skn_serverBody{border-top:.5px solid var(--dsw-alias-border-l3);padding-top:10px;display:flex;flex-direction:column;gap:10px}
.skn_serverRead{display:flex;flex-direction:column;gap:10px}
.skn_tools{display:flex;flex-direction:column;gap:6px}
.skn_toolsHead{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.skn_toolsTitle{font-weight:500;color:var(--dsw-alias-label-secondary)}
.skn_toolFilter{max-width:320px;width:100%}
.skn_toolList{max-height:300px;overflow-y:auto;overscroll-behavior:contain;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);padding:2px 8px}
.skn_toolList:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.skn_toolRow{display:flex;align-items:flex-start;gap:8px;padding:4px 0;border-top:1px solid var(--dsw-alias-border-l1);font-size:12px;line-height:18px}
.skn_toolRow:first-child{border-top:0}
.skn_toolName{flex:0 0 38%;min-width:0;overflow-wrap:anywhere}
.skn_toolRow .skn_rowDesc{flex:1;min-width:0;font-size:13px;line-height:20px;-webkit-line-clamp:2}
.skn_showMore{align-self:flex-start}
.skn_mcpFormCard{border:.5px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-2);border-radius:var(--dsw-radius-lg);padding:14px 16px;display:flex;flex-direction:column;gap:8px}
.skn_mcpForm{border:.5px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-2);border-radius:var(--dsw-radius-lg);padding:14px 16px;display:flex;flex-direction:column;gap:10px;margin:0}
.skn_formTitle{margin:0;font-size:13px;line-height:18px;font-weight:600;color:var(--dsw-alias-label-primary)}
.skn_formError{border:.5px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 30%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 8%,transparent);border-radius:var(--dsw-radius-md);padding:8px 10px;display:flex;flex-direction:column;gap:4px}
.skn_formError:focus{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.skn_formErrorTitle{margin:0;font-size:13px;line-height:18px;font-weight:600;color:color-mix(in srgb,var(--dsw-alias-label-primary) 50%,var(--dsw-alias-state-error-primary))}
.skn_formErrorDetail{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;white-space:pre-wrap}
.skn_formActions{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap}
.skn_importFields{display:flex;flex-wrap:wrap;gap:8px}
.skn_importField{flex:1 1 180px;min-width:0;display:flex;flex-direction:column;gap:4px}
.skn_importReport{display:flex;flex-direction:column;gap:6px;margin:8px 0;padding:0}
.skn_importReport li{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
.skn_advanced{display:flex;flex-direction:column;gap:6px}
.skn_advancedBody{display:flex;flex-direction:column;gap:8px}
.skn_menu{position:relative;display:flex;flex-direction:column;gap:2px;align-self:flex-end;margin:0 10px 6px;padding:4px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-layer-2);box-shadow:var(--dsw-elevation-prominent);z-index:20;min-width:180px}
.skn_menuItem{appearance:none;border:0;background:0 0;text-align:left;font:inherit;font-size:13px;line-height:18px;color:var(--dsw-alias-label-primary);cursor:pointer;padding:6px 8px;border-radius:var(--dsw-radius-xs)}
@media (hover:hover){.skn_menuItem:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}
.skn_menuItem:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
.skn_menuItem:disabled{opacity:.45;cursor:not-allowed}
.skn_configCard{border:.5px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-2);border-radius:var(--dsw-radius-lg);padding:14px 16px;gap:12px}
.skn_configBlock{display:flex;flex-direction:column;gap:12px;min-width:0}
.skn_configGroup{display:flex;flex-direction:column;gap:10px;border:.5px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-2);border-radius:var(--dsw-radius-lg);padding:14px 16px}
.skn_configRow{display:flex;flex-direction:column;gap:6px}
.skn_configRow + .skn_configRow{padding-top:10px;border-top:1px solid var(--dsw-alias-border-l1)}
.skn_configHead{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.skn_configRow[data-skn-kind=boolean] .skn_configHead{justify-content:flex-end}
.skn_configLabel{margin:0;color:var(--dsw-alias-label-primary);font-size:12px;line-height:18px;font-weight:500;min-width:0;flex:1;overflow-wrap:anywhere}
.skn_configControl{display:flex;flex-direction:column;gap:4px;min-width:0}
.skn_configControl .skn_input{width:100%}
.skn_fieldStatus{display:inline-flex;align-items:center;gap:4px}
.skn_rootsStatus{display:flex;flex-direction:column;gap:4px}
.skn_rootsList{display:flex;flex-direction:column;gap:4px}
.skn_rootsItem{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;font-size:12px;line-height:18px}
.skn_skeleton{display:flex;flex-direction:column;gap:12px}
.skn_skeletonBar{height:14px;width:40%;border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-skeleton,var(--dsw-alias-bg-module-platform))}
.skn_skeletonWide{width:55%;height:32px}
.skn_skeletonBlock{height:56px;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-skeleton,var(--dsw-alias-bg-module-platform))}
.skn_spinner{display:inline-block;width:12px;height:12px;border-radius:999px;border:1.5px solid var(--dsw-alias-border-l3);border-top-color:var(--dsw-alias-state-business-primary);animation:sknSpin .8s linear infinite;flex:none;vertical-align:middle}
@keyframes sknSpin{to{transform:rotate(360deg)}}
.skn_button:focus-visible,.skn_tab:focus-visible,.skn_subnavButton:focus-visible,.skn_chip:focus-visible,.skn_bulkTrigger:focus-visible,.skn_iconButton:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
@container skn-page (max-width:720px){
  .skn_skeletonBlock{height:48px}
  .skn_serverHead{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
  .skn_serverTitle{flex:1 1 100%}
  .skn_serverActions,.skn_confirmBar{flex:1 1 auto;justify-content:flex-start}
  .skn_serverHead>.skn_switch{margin-left:auto;flex:none}
  .skn_filters .skn_searchInput{max-width:none}
  .skn_facts{grid-template-columns:1fr;gap:2px}
  .skn_facts dt{margin-top:4px}
  .skn_toolRow{flex-wrap:wrap}
  .skn_toolName{flex:1 1 100%}
}
@container skn-page (max-width:500px){
  .skn_pageTitle{font-size:18px;line-height:24px}
  .skn_tabs{gap:16px}
  .skn_subnav{overflow-x:auto;flex-wrap:nowrap}
  .skn_filters .skn_searchInput{flex:1 1 100%;max-width:none}
  .skn_filters .skn_select{flex:1 1 140px}
  .skn_count{margin-left:0}
  .skn_row{padding:10px}
  .skn_serverActions{justify-content:flex-start}
  .skn_confirmBar{justify-content:flex-start}
  .skn_buttonSmall{min-height:34px}
  .skn_iconButton{width:32px;height:32px}
  .skn_groupHead{flex-wrap:wrap}
}
@media (max-width:767px){
  .skn_pagePanel{padding:20px 20px 48px}
  .skn_pageTitle{font-size:18px;line-height:24px}
  .skn_tabs{gap:16px}
}
@media (pointer:coarse){
  .skn_input,.skn_select,.skn_textarea{font-size:16px}
  .skn_button,.skn_tab,.skn_subnavButton{min-height:44px}
  .skn_buttonSmall{min-height:36px;min-width:44px}
  .skn_iconButton{width:40px;height:40px}
  .skn_switch{width:44px;height:44px}
}
@media (prefers-reduced-motion:reduce){
  .skn_chevron,.skn_switchTrack,.skn_switchThumb{transition:none}
  .skn_spinner{animation:none;border-top-color:var(--dsw-alias-border-l3)}
  .skn_menu{transition:none}
}

/* ── New skills workbench / settings / conflict surfaces ─────────────────── */
.skn_headActions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.skn_settingsTrigger{gap:6px}
.skn_unsavedDot{display:inline-block;width:6px;height:6px;border-radius:999px;background:var(--dsw-alias-state-warn-primary);flex:none}
.skn_settingsHeadLeft{display:flex;align-items:center;gap:10px;flex-wrap:wrap;min-width:0}
.skn_pageHeadCompact .skn_pageHeading{flex:1 1 220px}
.skn_pageHeadDetail .skn_headActions{width:100%;justify-content:flex-end}
.skn_noticeBar{position:sticky;top:0;z-index:30;align-items:center;background:var(--dsw-alias-bg-layer-2);backdrop-filter:blur(6px)}
.skn_noticeBar .skn_noticeBody{flex:1;min-width:0;display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px}
.skn_noticeTech{display:inline-flex;flex-direction:column;gap:4px;font-size:12px;min-width:0}
.skn_noticeTech summary{cursor:pointer;color:var(--dsw-alias-label-secondary)}
.skn_noticeTech code{display:block;margin-top:4px;white-space:pre-wrap}
.skn_noticeUndo{flex:none;font-weight:600}
.skn_noticeClose{flex:none}
.skn_settingsView{display:flex;flex-direction:column;gap:16px;min-width:0}
.skn_settingsSection{display:flex;flex-direction:column;gap:10px;border:.5px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-2);border-radius:var(--dsw-radius-lg);padding:14px 16px;min-width:0}
.skn_settingsTitle{margin:0;font-size:14px;line-height:20px;font-weight:600;color:var(--dsw-alias-label-primary)}
summary.skn_settingsTitle{cursor:pointer}
.skn_healthIssues{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.skn_healthIssue{display:flex;flex-direction:column;gap:4px;min-width:0}
.skn_healthIssue .skn_inlineActions{align-items:flex-start}
.skn_sourceList{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.skn_sourceRow{display:grid;grid-template-columns:24px minmax(0,1fr) auto;gap:8px;align-items:start;padding:8px 0;border-top:1px solid var(--dsw-alias-border-l1)}
.skn_sourceRow:first-child{border-top:0}
.skn_sourceIndex{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:20px;text-align:right}
.skn_sourceMain{display:flex;flex-direction:column;gap:4px;min-width:0}
.skn_sourcePath{display:block;overflow-wrap:anywhere;white-space:pre-wrap}
.skn_sourceActions{flex-wrap:nowrap}
.skn_sourceAdd{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.skn_sourceAdd .skn_input{flex:1 1 260px;width:auto;min-width:0}
.skn_sourcesSaveBar{display:flex;flex-direction:column;gap:8px;border-top:1px solid var(--dsw-alias-border-l2);padding-top:10px}
.skn_sourcesSaveRow{align-items:center}
.skn_sourcesSaveRow .skn_muted{margin-right:auto}
.skn_serverChanged{align-items:center;justify-content:space-between}
.skn_entryOptions{display:flex;flex-direction:column;gap:6px}
.skn_entryOption{display:flex;align-items:center;gap:8px;font-size:13px;line-height:20px;min-height:32px;cursor:pointer}
.skn_entryOption input{margin:0;accent-color:var(--dsw-alias-button-primary-fill)}
.skn_advancedSettings>summary{list-style:none}
.skn_advancedSettings>summary::-webkit-details-marker{display:none}
.skn_advancedSettings>summary::before{content:"▸";display:inline-block;margin-right:6px;color:var(--dsw-alias-label-tertiary);transition:transform 120ms}
.skn_advancedSettings[open]>summary::before{transform:rotate(90deg)}
.skn_listView{display:flex;flex-direction:column;gap:12px;min-width:0}
.skn_health{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-width:0}
.skn_statusGroup{display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap;border:.5px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-2);border-radius:999px;padding:3px}
.skn_statusChip{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:18px;border-radius:999px;padding:3px 10px;cursor:pointer;min-height:28px;white-space:nowrap}
.skn_statusChipActive{background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-primary);font-weight:600}
.skn_statusChip:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.skn_healthAlerts{display:flex;flex-wrap:wrap;gap:6px}
.skn_alertChip{appearance:none;border:.5px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 35%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,transparent);color:color-mix(in srgb,var(--dsw-alias-label-primary) 55%,var(--dsw-alias-state-warn-primary));font:inherit;font-size:12px;line-height:18px;border-radius:999px;padding:3px 10px;cursor:pointer;min-height:28px}
.skn_alertChip:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.skn_skillsToolbar{justify-content:flex-start}
.skn_skillsToolbar .skn_searchInput{flex:1 1 240px;max-width:360px}
.skn_skillsToolbar .skn_select{flex:0 1 190px;max-width:230px}
.skn_bulkBar{position:sticky;top:0;z-index:12;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;border:.5px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-2);border-radius:var(--dsw-radius-md);padding:8px 10px;min-width:0;box-shadow:var(--dsw-elevation-prominent)}
.skn_bulkConfirm{flex-direction:column;align-items:stretch}
.skn_bulkTitle{margin:0;font-size:13px;line-height:20px;font-weight:600}
.skn_bulkCount{font-size:13px;line-height:20px}
.skn_skillTable{width:100%;border-collapse:collapse;table-layout:auto;font-size:13px;line-height:20px;min-width:0}
.skn_skillTable .skn_colCheck{width:44px;text-align:center;padding:0 4px}
.skn_skillTable tbody td.skn_colCheck{vertical-align:middle}
.skn_skillTable .skn_colStatus{width:118px}
.skn_skillTable .skn_colSource{width:170px}
.skn_skillTable .skn_colToggle{width:56px;text-align:center}
.skn_skillTable thead th{font-size:12px;line-height:18px;font-weight:500;color:var(--dsw-alias-label-secondary);text-align:left;padding:6px 8px;border-bottom:.5px solid var(--dsw-alias-border-l3);white-space:nowrap}
.skn_skillTable thead th.skn_colCheck,.skn_skillTable thead th.skn_colToggle{text-align:center;padding:6px 4px}
.skn_skillTable tbody th,.skn_skillTable tbody td{padding:8px;vertical-align:top;border-top:1px solid var(--dsw-alias-border-l1);font:inherit;font-weight:400;text-align:left;min-width:0}
.skn_skillTable tbody tr:first-child th,.skn_skillTable tbody tr:first-child td{border-top:0}
.skn_skillRow{background:transparent}
@media (hover:hover){.skn_skillRow:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.skn_skillRowSelected{background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 8%,transparent)}
.skn_skillMain{display:flex;flex-direction:column;gap:2px;min-width:0}
.skn_skillNameLine{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.skn_skillNameButton{appearance:none;border:0;background:0 0;padding:1px 2px;margin:0;font:inherit;font-size:14px;line-height:20px;font-weight:600;color:var(--dsw-alias-label-primary);text-align:left;cursor:pointer;border-radius:var(--dsw-radius-xs);min-width:0;overflow-wrap:anywhere}
@media (hover:hover){.skn_skillNameButton:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.skn_skillNameButton:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.skn_skillName{overflow-wrap:anywhere}
.skn_rowDesc{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.skn_rowInlineStatus{display:none}
.skn_rowInlineSource{display:none;font-size:12px;line-height:18px;overflow-wrap:anywhere}
.skn_sourceShort{display:block;font-size:12px;line-height:18px;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.skn_categoryLabel{display:block;overflow-wrap:anywhere}
.skn_colStatus .skn_badge{white-space:nowrap}
.skn_colToggle .skn_switch{margin-top:-4px}
.skn_detailRow td{background:var(--dsw-alias-bg-layer-2);padding:10px 12px 12px 44px}
.skn_detailGrid{display:flex;flex-direction:column;gap:8px;min-width:0}
.skn_detailFacts{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) minmax(0,1fr);gap:8px 16px;margin:0}
.skn_detailField{display:flex;flex-direction:column;gap:2px;min-width:0}
.skn_detailFieldWide{grid-column:1/-1}
.skn_detailField dt{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.skn_detailField dd{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere;min-width:0}
.skn_detailPath{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.skn_detailExplain,.skn_detailConflict{margin:0}
.skn_detailConflict{display:flex;flex-direction:column;gap:2px;align-items:flex-start}
.skn_detailConflict .skn_linkButton{padding-left:0}
.skn_mark{background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 16%,transparent);color:var(--dsw-alias-label-primary);border-radius:2px;padding:0 1px}
.skn_listFooter{display:flex;align-items:center;gap:10px;flex-wrap:wrap;min-height:28px}
.skn_conflictsView{display:flex;flex-direction:column;gap:12px;min-width:0}
.skn_conflictsToolbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.skn_conflictsToolbar .skn_searchInput{flex:1 1 220px;max-width:360px}
.skn_conflictList{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px}
.skn_conflictCard{border:.5px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-2);border-radius:var(--dsw-radius-lg);padding:14px 16px;display:flex;flex-direction:column;gap:8px;min-width:0}
.skn_conflictHighlight{border-color:var(--dsw-alias-state-business-primary);box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-state-business-primary) 30%,transparent)}
.skn_conflictHead{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.skn_conflictName{font-size:14px;line-height:20px;font-weight:600}
.skn_conflictSettingsLink{margin-left:auto}
.skn_conflictCandidates{display:flex;flex-direction:column;gap:6px}
.skn_conflictCandidateWrap{display:flex;flex-direction:column;gap:6px}
.skn_conflictCandidate{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;min-width:0}
.skn_conflictRoot{font-size:12px}
.skn_conflictPath{flex:1 1 220px;min-width:0;padding:1px 5px;white-space:normal}
.skn_conflictPreview{display:flex;flex-direction:column;gap:6px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md);padding:10px 12px;background:var(--dsw-alias-bg-module-platform);min-width:0}
.skn_conflictPreview .skn_inlineActions{margin-top:4px}
@media (hover:hover){.skn_alertChip:hover,.skn_statusChip:hover,.skn_bulkBar button:hover:not([aria-disabled=true]){filter:brightness(1.03)}}
@container skn-page (max-width:760px){
  .skn_colSource{display:none}
  .skn_rowInlineSource{display:block}
  .skn_detailFacts{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
  .skn_detailFieldWide{grid-column:1/-1}
  .skn_skillsToolbar .skn_searchInput{max-width:none}
}
@container skn-page (max-width:520px){
  .skn_skillTable thead{display:none}
  .skn_skillTable,.skn_skillTable tbody{display:block;width:100%}
  .skn_skillTable tbody tr.skn_skillRow{display:grid;grid-template-columns:40px minmax(0,1fr) 48px;grid-template-areas:"check skill toggle" "check desc toggle";align-items:start;gap:4px 8px;padding:10px 4px;border-top:1px solid var(--dsw-alias-border-l1)}
  .skn_skillTable tbody tr.skn_skillRow:first-child{border-top:0}
  .skn_skillTable tbody tr.skn_skillRow>th,.skn_skillTable tbody tr.skn_skillRow>td{padding:0;border:0;display:block}
  .skn_skillTable tbody tr.skn_skillRow>.skn_colCheck{grid-area:check;align-self:center}
  .skn_skillTable tbody tr.skn_skillRow>.skn_colSkill{grid-area:skill}
  .skn_skillTable tbody tr.skn_skillRow>.skn_colToggle{grid-area:toggle;justify-self:center}
  .skn_skillTable tbody tr.skn_skillRow>.skn_colStatus,.skn_skillTable tbody tr.skn_skillRow>.skn_colSource{display:none}
  .skn_rowInlineStatus{display:inline-flex}
  .skn_colToggle .skn_switch{margin-top:0}
  .skn_skillTable tbody tr.skn_detailRow{display:block}
  .skn_skillTable tbody tr.skn_detailRow>td{display:block;padding:8px 4px 12px}
  .skn_detailFacts{grid-template-columns:minmax(0,1fr)}
  .skn_bulkBar{position:sticky;bottom:0;top:auto;padding-bottom:calc(8px + env(safe-area-inset-bottom,0px))}
  .skn_skillsToolbar .skn_select{flex:1 1 140px;max-width:none}
  .skn_sourceRow{grid-template-columns:20px minmax(0,1fr);}
  .skn_sourceActions{grid-column:2;justify-content:flex-start;flex-wrap:wrap}
  .skn_entryOptions{gap:8px}
  .skn_conflictSettingsLink{margin-left:0}
  .skn_pageTitle{font-size:18px;line-height:24px}
  .skn_headActions{gap:6px}
}
@media (pointer:coarse){
  .skn_statusChip,.skn_alertChip{min-height:40px;padding:6px 12px}
  .skn_skillNameButton{min-height:36px}
  .skn_sourceActions .skn_button{min-width:40px}
  .skn_sourceRow .skn_button{min-height:40px}
  .skn_entryOption{min-height:44px}
  .skn_bulkBar .skn_button{min-height:40px}
  .skn_noticeUndo,.skn_noticeClose{min-height:40px;min-width:40px}
}
@media (prefers-reduced-motion:reduce){
  .skn_advancedSettings>summary::before{transition:none}
  .skn_noticeBar{backdrop-filter:none}
}


/* ── Visual review fixes: hit targets, compact select-all, mobile card rows, switch contrast ── */
.skn_skillNameButton{min-height:24px;display:inline-flex;align-items:center;padding:2px 3px}
.skn_iconButton{width:28px;height:28px}
.skn_noticeUndo{min-height:24px;min-width:44px;padding:2px 8px;display:inline-flex;align-items:center;justify-content:center}
.skn_noticeClose{width:28px;height:28px}
.skn_linkButton{min-height:24px;display:inline-flex;align-items:center}
.skn_switchTrack{background:color-mix(in srgb,var(--dsw-alias-label-primary) 18%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--dsw-alias-label-primary) 42%,transparent)}
.skn_switchInput:checked + .skn_switchTrack{background:var(--dsw-alias-brand-primary);box-shadow:none}
@media (hover:hover){.skn_skillRowSelected:hover{background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 12%,transparent)}}
.skn_compactSelectAll{display:none}
.skn_noticeDetail{overflow-wrap:anywhere}
@container skn-page (max-width:520px){
  .skn_rowInlineSource{display:none}
  .skn_compactSelectAll{display:flex;align-items:center;gap:8px;min-height:36px;padding:0 4px}
  .skn_compactSelectAll .skn_selectAll{margin:0}
  .skn_skillTable tbody tr.skn_skillRow{grid-template-columns:44px minmax(0,1fr) 56px}
  .skn_bulkBar{position:fixed;left:0;right:0;bottom:0;top:auto;z-index:40;border-radius:0;border-left:0;border-right:0;border-bottom:0;padding:10px 12px calc(10px + env(safe-area-inset-bottom,0px));box-shadow:var(--dsw-elevation-prominent)}
  .skn_bulkConfirm{max-height:60vh;overflow:auto}
}
@media (pointer:coarse){
  .skn_skillNameButton{min-height:44px}
  .skn_statusChip,.skn_alertChip{min-height:44px;padding:8px 14px}
  .skn_buttonSmall{min-height:44px;min-width:44px}
  .skn_iconButton{width:44px;height:44px}
  .skn_noticeUndo,.skn_noticeClose{min-height:44px;min-width:44px}
  .skn_bulkBar .skn_button{min-height:44px}
  .skn_sourceActions .skn_button,.skn_sourceRow .skn_button{min-height:44px;min-width:44px}
  .skn_linkButton{min-height:44px}
  .skn_compactSelectAll{min-height:44px}
  .skn_switch{width:44px;height:44px}
}


/* ── Workbench chrome: two-row nav band (Row1) + tool band (Row2) ───────── */
.skn_page{gap:12px}
.skn_pagePanel{gap:12px;padding-top:20px}
.skn_content,.skn_panes,.skn_pane{gap:12px}
.skn_chrome{position:relative;display:flex;flex-direction:column;gap:8px;min-width:0;margin:0;padding:0}
.skn_navBand{display:flex;align-items:center;gap:8px;min-height:44px;min-width:0;flex-wrap:nowrap}
.skn_chromeTitle{margin:0;font-size:18px;line-height:24px;font-weight:600;color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:220px;min-width:0}
.skn_chrome .skn_chromeTitle{flex:0 0 auto;max-width:none;min-width:auto;font-size:17px;line-height:24px;font-weight:600;white-space:nowrap;overflow:visible;text-overflow:clip}
.skn_chromeDivider{width:1px;height:16px;background:var(--dsw-alias-border-l3);flex:none;margin:0}
.skn_chromeSpacer{flex:1 1 0;min-width:0}
.skn_primaryTabs{display:inline-flex;align-items:center;gap:2px;flex:none}
.skn_primaryTab{appearance:none;border:0;border-bottom:2px solid transparent;background:0 0;color:var(--dsw-alias-label-secondary);cursor:pointer;height:32px;padding:0 7px;border-radius:var(--dsw-radius-sm) var(--dsw-radius-sm) 0 0;font:inherit;font-size:13px;line-height:20px;font-weight:500;white-space:nowrap}
.skn_primaryTab:hover{color:var(--dsw-alias-label-primary)}
.skn_primaryTabActive{color:var(--dsw-alias-label-primary);font-weight:600;border-bottom-color:var(--dsw-alias-label-primary)}
.skn_chrome .skn_chromeSubnav{border-bottom:0;gap:8px;overflow:visible;flex:none;min-width:0}
.skn_chrome .skn_subnavButton{height:32px;min-height:32px;padding:0 4px;font-size:13px;line-height:20px}
.skn_chrome .skn_statusGroup{gap:2px;padding:2px;flex-wrap:nowrap}
.skn_chrome .skn_statusChip{padding:3px 7px;min-height:24px;font-size:12px;line-height:18px}
.skn_headActions{display:inline-flex;align-items:center;gap:6px;flex:none;margin-left:0}
.skn_settingsTrigger,.skn_refresh{gap:3px;height:32px;padding:0 8px}
.skn_settingsTrigger::before{content:'⚙' / '';font-size:13px;line-height:1}
.skn_refresh::before{content:'↻' / '';font-size:14px;line-height:1}
.skn_toolBand{display:flex;align-items:center;gap:8px;min-height:44px;min-width:0}
.skn_bandItems{display:contents}
.skn_chromeSearch{flex:1 1 auto;min-width:176px;max-width:none;width:auto;height:32px;font-size:13px;line-height:20px}
.skn_chromeSelect{flex:none;width:128px;height:32px;font-size:13px;line-height:20px;padding:0 6px}
.skn_chromeSelect[data-skn-filter-root="true"]{width:146px}
.skn_chrome .skn_clearFilters{flex:none;height:28px;min-height:28px;padding:0 8px;font-size:12px}
.skn_chrome .skn_count{flex:none;margin-left:0;white-space:nowrap}
.skn_alertButton{appearance:none;flex:none;display:inline-flex;align-items:center;gap:4px;height:28px;padding:0 9px;border-radius:999px;border:.5px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 35%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,transparent);color:color-mix(in srgb,var(--dsw-alias-label-primary) 55%,var(--dsw-alias-state-warn-primary));font:inherit;font-size:12px;line-height:18px;cursor:pointer;white-space:nowrap}
.skn_alertButton:hover{filter:brightness(1.03)}
.skn_primaryTab:focus-visible,.skn_chrome .skn_subnavButton:focus-visible,.skn_alertButton:focus-visible,.skn_filterButton:focus-visible,.skn_popoverItem:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
.skn_popover{position:absolute;top:calc(100% + 4px);left:0;z-index:60;min-width:260px;max-width:340px;max-height:340px;overflow:auto;display:flex;flex-direction:column;gap:2px;padding:6px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);box-shadow:var(--dsw-elevation-prominent)}
.skn_popoverItem{appearance:none;border:0;background:0 0;display:flex;align-items:center;gap:8px;min-height:32px;padding:4px 8px;border-radius:var(--dsw-radius-sm);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:18px;text-align:left;cursor:pointer;white-space:normal}
.skn_popoverItem:hover{background:var(--dsw-alias-interactive-bg-hover)}
.skn_popoverItem .skn_alertIcon{flex:none}
.skn_filterButton{display:none;appearance:none;align-items:center;justify-content:center;gap:4px;min-width:44px;height:36px;padding:0 8px;border-radius:var(--dsw-radius-md);border:.5px solid var(--dsw-alias-border-l3);background:0 0;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:18px;cursor:pointer;white-space:nowrap}
.skn_filterBadge{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-inverted,var(--dsw-alias-label-primary));font-size:11px;line-height:16px}
.skn_filtersPanel{display:none;flex-direction:column;gap:8px;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);min-width:0}
.skn_filtersField{display:flex;align-items:center;gap:8px;min-width:0}
.skn_filtersLabel{flex:none;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);min-width:64px}
.skn_filtersField .skn_select{flex:1 1 auto;min-width:0;width:auto}
.skn_filtersActions{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap}
.skn_mcpActions{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-bottom:12px}
.skn_listView > [data-skn-bulk="true"]{margin-top:-4px}
@container skn-page (max-width:859px){
  .skn_chrome:not(.skn_chrome-settings) .skn_chromeTitle{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
}
@container skn-page (max-width:699px){
  .skn_chrome .skn_settingsTrigger,.skn_chrome .skn_refresh{width:36px;min-width:36px;height:36px;padding:0;justify-content:center;gap:0}
  .skn_chrome .skn_settingsTrigger .skn_btnLabel,.skn_chrome .skn_refresh .skn_btnLabel{display:none}
  .skn_chrome .skn_primaryTab{padding:0 7px;font-size:12px}
  .skn_chrome .skn_chromeSubnav{gap:8px}
  .skn_chrome .skn_subnavButton{padding:0 3px;gap:4px;font-size:12px}
  .skn_chrome-mcp .skn_toolBandMcp .skn_bandItems{display:flex;flex-wrap:wrap;align-items:center;gap:8px;width:100%}
  .skn_chrome-mcp .skn_toolBandMcp .skn_statusGroup{flex-wrap:nowrap;overflow-x:auto;max-width:100%}
  .skn_chrome-mcp .skn_toolBandMcp .skn_chromeSearch{flex:1 1 220px}
}
@container skn-page (max-width:639px){
  .skn_chrome-skills{display:grid;grid-template-columns:minmax(0,1fr) auto auto;grid-template-areas:"tabs subnav actions" "search search alert" "status compact filter" "panel panel panel";align-items:center;gap:6px;min-width:0}
  .skn_chrome-skills .skn_navBand,.skn_chrome-skills .skn_toolBand,.skn_chrome-skills .skn_bandItems{display:contents}
  .skn_chrome-skills .skn_primaryTabs{grid-area:tabs;min-width:0;overflow-x:auto}
  .skn_chrome-skills .skn_chromeSubnav{grid-area:subnav;min-width:0}
  .skn_chrome-skills .skn_headActions{grid-area:actions;display:inline-flex;gap:4px}
  .skn_chrome-skills .skn_chromeSearch{grid-area:search;min-width:0;width:100%}
  .skn_chrome-skills .skn_alertButton{grid-area:alert}
  .skn_chrome-skills .skn_statusGroup{grid-area:status;min-width:0;max-width:100%;overflow-x:auto;flex-wrap:nowrap;justify-content:flex-start}
  .skn_chrome-skills .skn_compactSelectAll{grid-area:compact;display:flex;align-items:center;gap:4px;min-height:36px;padding:0 2px;font-size:11px;line-height:16px;white-space:nowrap}
  .skn_chrome-skills .skn_filterButton{grid-area:filter;display:inline-flex}
  .skn_chrome-skills .skn_filtersPanel{grid-area:panel;display:flex}
  .skn_chrome-skills .skn_clearFilters,.skn_chrome-skills .skn_chromeSelect{display:none}
  .skn_chrome-skills .skn_chromeSpacer,.skn_chrome-skills .skn_chromeDivider{display:none}
  .skn_chrome-skills .skn_statusChip{min-height:32px}
  .skn_chrome .skn_primaryTab{padding:0 5px;font-size:12px}
  .skn_chrome .skn_chromeSubnav{gap:4px}
  .skn_chrome .skn_subnavButton{padding:0 3px;gap:4px;font-size:12px}
  .skn_chrome-conflicts .skn_toolBandConflicts .skn_bandItems{display:flex;align-items:center;gap:8px;width:100%}
  .skn_chrome-mcp .skn_toolBandMcp .skn_chromeCount,.skn_chrome-conflicts .skn_toolBandConflicts .skn_chromeCount{margin-left:auto}
  .skn_chrome-skills .skn_alertButton{justify-self:end}
  .skn_chrome-skills .skn_filterButton{justify-self:end}
  .skn_chrome-skills .skn_compactSelectAll{justify-self:end}
  .skn_chrome-skills .skn_chromeSubnav{justify-self:start}
  .skn_chrome-skills .skn_primaryTabs{justify-self:start}
  .skn_chrome-skills .skn_headActions{justify-self:end}
  .skn_chrome-skills .skn_compactSelectAll{width:44px;min-width:44px;height:44px;min-height:44px;padding:0;gap:0;justify-content:center}
  .skn_chrome-skills .skn_compactSelectAll > span:not(.skn_checkBox){display:none}
}
@media (max-width:767px){
  .skn_pagePanel{padding-top:12px}
}
@media (pointer:coarse){
  .skn_chrome .skn_statusChip{min-height:44px;padding:8px 10px}
  .skn_chrome .skn_statusGroup .skn_statusChip{min-height:44px;padding:8px 10px}
  .skn_chrome .skn_primaryTab,.skn_chrome .skn_subnavButton{min-height:44px;height:44px;min-width:44px}
  .skn_chrome .skn_settingsTrigger,.skn_chrome .skn_refresh{width:44px;min-width:44px;height:44px;min-height:44px}
  .skn_chrome .skn_compactSelectAll{min-height:44px}
  .skn_filtersPanel .skn_select{height:44px}
  .skn_alertButton{min-height:44px;padding:0 12px;min-width:44px}
  .skn_filterButton{min-height:44px;min-width:44px}
  .skn_chromeSearch,.skn_chromeSelect{height:44px}
  .skn_chrome .skn_clearFilters{min-height:44px}
  .skn_popoverItem{min-height:44px}
}
@container skn-page (max-width:639px){
  @media (pointer:coarse){
    .skn_chrome-skills{gap:4px}
    .skn_chrome-skills .skn_statusGroup{padding:0}
  }
}
@media (prefers-reduced-motion:reduce){
  .skn_alertButton,.skn_filterButton{transition:none}
}


/* ── checkbox restyle (docs/design/checkbox-restyle.md): custom visual box over native input ── */
.skn_checkHit{position:relative;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;flex:none;cursor:pointer;vertical-align:middle}
@media (pointer:coarse){.skn_checkHit{width:44px;height:44px}}
.skn_checkHit:has(input:disabled),.skn_checkHit:has(input[aria-disabled="true"]){cursor:not-allowed}
.skn_compactSelectAll{position:relative}
.skn_checkHit .skn_rowCheck,.skn_checkHit .skn_selectAll,.skn_compactSelectAll .skn_selectAll{position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;opacity:0;cursor:pointer;appearance:none;-webkit-appearance:none;z-index:1;box-sizing:border-box}
.skn_checkHit .skn_rowCheck:disabled,.skn_checkHit .skn_selectAll:disabled,.skn_compactSelectAll .skn_selectAll:disabled,.skn_checkHit .skn_rowCheck[aria-disabled="true"],.skn_checkHit .skn_selectAll[aria-disabled="true"],.skn_compactSelectAll .skn_selectAll[aria-disabled="true"]{cursor:not-allowed}
.skn_checkBox{position:relative;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;box-sizing:border-box;flex:none;border:1.5px solid color-mix(in srgb,var(--dsw-alias-label-primary) 46%,transparent);border-radius:5px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary-foreground);pointer-events:none;transition:background-color 120ms ease,border-color 120ms ease}
.skn_rowCheck:checked + .skn_checkBox,.skn_selectAll:checked + .skn_checkBox,.skn_rowCheck:indeterminate + .skn_checkBox,.skn_selectAll:indeterminate + .skn_checkBox{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary)}
.skn_checkBox::after{content:"";position:absolute;left:50%;top:50%;width:9px;height:4.5px;border-left:2px solid currentColor;border-bottom:2px solid currentColor;border-radius:1px;transform:translate(-50%,-62%) rotate(-45deg);opacity:0}
.skn_rowCheck:checked + .skn_checkBox::after,.skn_selectAll:checked + .skn_checkBox::after{opacity:1}
.skn_checkBox::before{content:"";position:absolute;left:50%;top:50%;width:9px;height:2px;border-radius:1px;background:currentColor;transform:translate(-50%,-50%);opacity:0}
.skn_rowCheck:indeterminate + .skn_checkBox::before,.skn_selectAll:indeterminate + .skn_checkBox::before{opacity:1}
.skn_rowCheck:indeterminate + .skn_checkBox::after,.skn_selectAll:indeterminate + .skn_checkBox::after{opacity:0}
@media (hover:hover){
  .skn_checkHit:hover .skn_rowCheck:not(:disabled):not([aria-disabled="true"]) + .skn_checkBox,
  .skn_checkHit:hover .skn_selectAll:not(:disabled):not([aria-disabled="true"]) + .skn_checkBox,
  .skn_compactSelectAll:hover .skn_selectAll:not(:disabled):not([aria-disabled="true"]) + .skn_checkBox{border-color:color-mix(in srgb,var(--dsw-alias-label-primary) 68%,transparent);background:var(--dsw-alias-interactive-bg-hover)}
  .skn_checkHit:hover .skn_rowCheck:checked:not(:disabled):not([aria-disabled="true"]) + .skn_checkBox,
  .skn_checkHit:hover .skn_selectAll:checked:not(:disabled):not([aria-disabled="true"]) + .skn_checkBox,
  .skn_compactSelectAll:hover .skn_selectAll:checked:not(:disabled):not([aria-disabled="true"]) + .skn_checkBox,
  .skn_checkHit:hover .skn_rowCheck:indeterminate:not(:disabled):not([aria-disabled="true"]) + .skn_checkBox,
  .skn_checkHit:hover .skn_selectAll:indeterminate:not(:disabled):not([aria-disabled="true"]) + .skn_checkBox,
  .skn_compactSelectAll:hover .skn_selectAll:indeterminate:not(:disabled):not([aria-disabled="true"]) + .skn_checkBox{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 88%,var(--dsw-alias-label-primary-foreground));border-color:var(--dsw-alias-brand-primary)}
}
.skn_rowCheck:focus-visible + .skn_checkBox,.skn_selectAll:focus-visible + .skn_checkBox{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
.skn_rowCheck:disabled + .skn_checkBox,.skn_selectAll:disabled + .skn_checkBox,.skn_rowCheck[aria-disabled="true"] + .skn_checkBox,.skn_selectAll[aria-disabled="true"] + .skn_checkBox{opacity:.5}
@media (prefers-reduced-motion:reduce){.skn_checkBox{transition:none}}

/* coarse narrow rows: keep 44px hit targets and fit 6 full rows at 390x900 */
@container skn-page (max-width:520px){
  @media (pointer:coarse){
    .skn_skillTable tbody tr.skn_skillRow{padding:8px 4px}
  }
}

/* DSH plugin detail settings: the host renders an empty plugins.bundle.settings slot before its
   components block, so .components:first-child cannot trim the top spacing. Trim it here instead. */
[data-plugin-detail="@lstions/dsh-skill-mcp-panel"] [role="tabpanel"][id$="-settings-panel"] > [data-slot="plugins.bundle.settings"]:first-child:not(:has([data-slot-item]:not(:empty))) + div:has(> [data-plugin-rows="true"]){margin-top:0;border-top:0;padding-top:0}
`;

// src/client/dom.js
var import_react = __toESM(require("react"), 1);
var h = import_react.default.createElement;
function cx(...parts) {
  return parts.filter(Boolean).join(" ");
}
async function copyText(text) {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(String(text ?? ""));
      return true;
    }
  } catch {
  }
  try {
    if (typeof document !== "undefined" && document.createElement) {
      const area = document.createElement("textarea");
      area.value = String(text ?? "");
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(area);
      return ok === true;
    }
  } catch {
  }
  return false;
}
function safeToken(value) {
  return String(value ?? "").replace(/[^A-Za-z0-9_-]/g, "_");
}
function focusElementById(id) {
  try {
    if (id === void 0 || id === null || id === "") return false;
    if (typeof document === "undefined" || !document || typeof document.getElementById !== "function") return false;
    const el = document.getElementById(String(id));
    if (el && typeof el.focus === "function") {
      el.focus();
      return true;
    }
  } catch {
  }
  return false;
}

// src/client/components/ErrorBoundary.js
var import_react2 = __toESM(require("react"), 1);
var BaseComponent = import_react2.default.Component ?? class {
  constructor(props) {
    this.props = props;
    this.state = {};
  }
  setState(next) {
    const patch = typeof next === "function" ? next(this.state) : next;
    this.state = { ...this.state ?? {}, ...patch ?? {} };
  }
};
var ErrorBoundary = class extends BaseComponent {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    try {
      console.error("[skill-mcp-panel] section render failed:", error);
    } catch {
    }
  }
  render() {
    if (this.state && this.state.failed) {
      const t = typeof this.props.t === "function" ? this.props.t : (key) => key;
      return h(
        "div",
        { className: "skn_errorCard", role: "alert", "data-skn-error-boundary": "true" },
        h("h3", { className: "skn_sectionTitle" }, t("page.crash")),
        h("p", { className: "skn_hint" }, t("page.crashHint")),
        h("button", {
          type: "button",
          className: "skn_button skn_buttonPrimary",
          onClick: () => {
            if (typeof window !== "undefined" && typeof window.location?.reload === "function") window.location.reload();
            this.setState({ failed: false });
          }
        }, t("page.reload"))
      );
    }
    return this.props.children;
  }
};

// src/client/components/PanelPage.js
var import_react9 = __toESM(require("react"), 1);

// lib/contract.js
var ROUTE_STATE = "/skill-mcp-panel/state";
var ROUTE_APPLY = "/skill-mcp-panel/apply";
var STATE_VERSION = 1;
var OP = {
  /** Enable or disable one skill by name. */
  SKILL_TOGGLE: "skill.toggle",
  /** Enable or disable many skills in one write. */
  SKILL_BULK: "skill.bulk",
  /** Set baseline configuration fields (roots, maxDepth, duplicatePolicy, ...). */
  CONFIG_SET: "config.set",
  /** Remove a baseline configuration override, restoring the row default. */
  CONFIG_UNSET: "config.unset",
  /** Enable or disable a mounted MCP server row. */
  MCP_TOGGLE: "mcp.toggle",
  /** Reconnect one server and register its tools again, without a host restart. */
  MCP_REREGISTER: "mcp.reregister",
  /** Rewrite one server's connection configuration. */
  MCP_CONFIGURE: "mcp.configure",
  /** Declare a new MCP server owned by this plugin. */
  MCP_ADD: "mcp.add",
  /** Parse a pasted `mcpServers` document for review without importing it. */
  MCP_PREVIEW: "mcp.preview",
  /** Declare servers from a pasted `mcpServers` JSON document (one result per server). */
  MCP_IMPORT: "mcp.import",
  /** Remove a server declared by this plugin. */
  MCP_REMOVE: "mcp.remove"
};

// src/client/api/errors.js
var PanelError = class extends Error {
  constructor(message, { kind = "http", status, body, phase, cause } = {}) {
    super(message);
    this.name = "PanelError";
    this.kind = kind;
    this.status = status;
    this.body = body;
    this.phase = phase;
    if (cause !== void 0) this.cause = cause;
  }
};
function isAbort(error) {
  return error && (error.name === "AbortError" || error.code === "ABORT_ERR");
}
function normalizeError(error, phase = "load") {
  if (error instanceof PanelError) {
    const first = error.body?.results?.[0];
    const detail = typeof first?.detail === "string" ? first.detail : void 0;
    return {
      message: error.message,
      kind: error.kind,
      status: error.status,
      body: error.body,
      detail,
      detailCode: typeof first?.detailCode === "string" ? first.detailCode : void 0,
      detailParams: first?.detailParams && typeof first.detailParams === "object" ? first.detailParams : void 0,
      reason: detail ?? error.message,
      phase
    };
  }
  const message = String(error?.message ?? error);
  const offline = /Failed to fetch|NetworkError|fetch failed|Load failed|network/i.test(message);
  return {
    message,
    kind: offline ? "network" : "invalid",
    reason: message,
    phase
  };
}
function errorNotice(error, phase = "write") {
  const status = error?.status;
  if (phase === "load") {
    if (status === 404 || status === 405) return { key: "error.unavailable", tone: "bad", params: {} };
    if (error?.kind === "network") return { key: "error.network", tone: "bad", params: {} };
    if (error?.kind === "version") return { key: "error.version", tone: "bad", params: { version: error?.version ?? "" } };
    return { key: "error.loadDetail", tone: "bad", params: { reason: error?.reason ?? error?.message ?? "" } };
  }
  if (status === 409) return { key: "error.stale", tone: "warn", params: {} };
  if (error?.kind === "conflict") return { key: "error.stale", tone: "warn", params: {} };
  if (error?.kind === "network") return { key: "error.writeUnknown", tone: "bad", params: {} };
  return { key: "error.write", tone: "bad", params: { reason: error?.reason ?? error?.message ?? "" } };
}

// src/client/api/panel-api.js
async function safeJson(response) {
  try {
    return await response.json();
  } catch {
    return void 0;
  }
}
var PanelApi = class {
  constructor(fetchImpl) {
    this.fetch = fetchImpl ?? ((input, init) => {
      if (typeof fetch !== "function") return Promise.reject(new PanelError("fetch is unavailable", { kind: "network" }));
      return fetch(input, init);
    });
    this.revision = void 0;
  }
  async read({ signal } = {}) {
    let response;
    try {
      response = await this.fetch(ROUTE_STATE, { headers: { accept: "application/json" }, ...signal === void 0 ? {} : { signal } });
    } catch (problem) {
      if (problem instanceof PanelError) throw problem;
      throw new PanelError(String(problem?.message ?? problem), { kind: "network", phase: "load", cause: problem });
    }
    if (!response.ok) {
      const body = await safeJson(response);
      throw new PanelError("HTTP " + response.status, { kind: "http", status: response.status, body, phase: "load" });
    }
    const state = await safeJson(response);
    if (state === void 0) throw new PanelError("invalid JSON from state endpoint", { kind: "invalid", phase: "load" });
    if (state?.version !== STATE_VERSION) {
      throw new PanelError("unsupported state version " + String(state?.version), { kind: "version", body: state, phase: "load" });
    }
    this.revision = state.revision;
    return state;
  }
  async apply(ops, { signal } = {}) {
    if (this.revision === void 0) await this.read({ signal });
    let response = await this.#post(ops, this.revision, signal);
    let retried = false;
    if (response.status === 409) {
      const stale = await safeJson(response);
      if (stale?.state !== void 0 && stale.state?.version === STATE_VERSION) {
        this.revision = stale.state.revision;
      } else {
        this.revision = (await this.read({ signal })).revision;
      }
      response = await this.#post(ops, this.revision, signal);
      retried = true;
    }
    if (!response.ok) {
      const body2 = await safeJson(response);
      if (body2?.state !== void 0 && body2.state?.version === STATE_VERSION) this.revision = body2.state.revision;
      throw new PanelError("HTTP " + response.status, {
        kind: response.status === 409 ? "conflict" : "http",
        status: response.status,
        body: body2,
        phase: "write"
      });
    }
    const body = await safeJson(response);
    if (body === void 0) throw new PanelError("invalid JSON from apply endpoint", { kind: "invalid", phase: "write" });
    this.revision = body?.state?.revision ?? this.revision;
    return { results: body?.results ?? [], state: body?.state, retried };
  }
  #post(ops, revision, signal) {
    return this.fetch(ROUTE_APPLY, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ revision, ops }),
      ...signal === void 0 ? {} : { signal }
    });
  }
};

// src/client/store/panel-store.js
function createStore(initial) {
  let state = initial;
  const listeners = /* @__PURE__ */ new Set();
  return {
    getState() {
      return state;
    },
    setState(updater) {
      const patch = typeof updater === "function" ? updater(state) : updater;
      if (patch === void 0 || patch === null) return;
      const next = patch && patch.__replace === true ? patch.value : { ...state, ...patch };
      if (next === state) return;
      state = next;
      for (const listener of [...listeners]) {
        try {
          listener();
        } catch {
        }
      }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
  };
}

// src/client/store/selectors/skills.js
var SKILL_STATE_KEYS = Object.freeze({
  enabled: "skills.state.enabled",
  disabled: "skills.state.disabled",
  ineffective: "skills.state.ineffective"
});
function skillState(skill) {
  if (skill?.enabled === false) return skill?.effective === false ? "ineffective" : "disabled";
  return "enabled";
}
function stateLabelKey(skill) {
  return SKILL_STATE_KEYS[skillState(skill)];
}
var skillStateLabelKey = stateLabelKey;
function toggleLabelKey(skill) {
  const state = skillState(skill);
  if (state === "enabled") return "skills.toggle.disable";
  if (state === "ineffective") return "skills.toggle.cancelDisable";
  return "skills.toggle.enable";
}
function countByStatus(skills) {
  const counts = { all: 0, enabled: 0, disabled: 0, ineffective: 0 };
  for (const skill of Array.isArray(skills) ? skills : []) {
    counts.all += 1;
    counts[skillState(skill)] += 1;
  }
  return counts;
}
function normalizeQuery(query) {
  return String(query ?? "").trim().toLowerCase().split(/\s+/).filter(Boolean);
}
function fieldValues(skill) {
  return [
    skill?.name,
    skill?.description,
    skill?.category,
    skill?.provider,
    skill?.root,
    skill?.path
  ].map((value) => String(value ?? "").toLowerCase());
}
function skillMatches(skill, terms) {
  if (!Array.isArray(terms) || terms.length === 0) return true;
  const fields = fieldValues(skill);
  return terms.every((term) => fields.some((field) => field.includes(term)));
}
function scopeSkills(skills, { query = "", category = "", root = "" } = {}) {
  const terms = normalizeQuery(query);
  const list = Array.isArray(skills) ? skills : [];
  return list.filter((skill) => {
    if (category !== void 0 && category !== null && category !== "") {
      if (category === "__uncategorized__") {
        if (String(skill?.category ?? "") !== "") return false;
      } else if (String(skill?.category ?? "") !== String(category)) return false;
    }
    if (root !== void 0 && root !== null && root !== "") {
      if (String(skill?.root ?? "") !== String(root)) return false;
    }
    return skillMatches(skill, terms);
  });
}
function scoreSkill(skill, terms) {
  if (!Array.isArray(terms) || terms.length === 0) return 0;
  const name = String(skill?.name ?? "").toLowerCase();
  const category = String(skill?.category ?? "").toLowerCase();
  const provider = String(skill?.provider ?? "").toLowerCase();
  const root = String(skill?.root ?? "").toLowerCase();
  const path = String(skill?.path ?? "").toLowerCase();
  const description = String(skill?.description ?? "").toLowerCase();
  let total = 0;
  for (const term of terms) {
    let candidate = 0;
    if (name === term) candidate = 1e3;
    else if (name.startsWith(term)) candidate = 800;
    else if (name.includes(term)) candidate = 600;
    if (candidate === 0) {
      const shortRoot = String(shortRootLabel(skill?.root)).toLowerCase();
      const sourceHit = category.includes(term) || provider.includes(term) || root.includes(term) || path.includes(term) || shortRoot !== "" && shortRoot.includes(term);
      if (sourceHit) candidate = 300;
      else if (description.includes(term)) candidate = 200;
    }
    total += candidate;
  }
  return total;
}
function compareNames(left, right) {
  const a = String(left?.name ?? left ?? "");
  const b = String(right?.name ?? right ?? "");
  return a.localeCompare(b, void 0, { sensitivity: "base", numeric: true });
}
function sortSkills(list, { query = "" } = {}) {
  const terms = normalizeQuery(query);
  const rows = Array.isArray(list) ? [...list] : [];
  if (terms.length === 0) {
    return rows.sort((a, b) => {
      const byName = compareNames(a, b);
      if (byName !== 0) return byName;
      return String(a?.root ?? "").localeCompare(String(b?.root ?? "")) || String(a?.path ?? "").localeCompare(String(b?.path ?? ""));
    });
  }
  const scored = rows.map((skill, index) => ({ skill, index, score: scoreSkill(skill, terms) }));
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const byName = compareNames(a.skill, b.skill);
    if (byName !== 0) return byName;
    return a.index - b.index;
  });
  return scored.map((entry) => entry.skill);
}
function filterByStatus(list, status = "all") {
  const rows = Array.isArray(list) ? list : [];
  if (status !== "enabled" && status !== "disabled" && status !== "ineffective") return rows;
  return rows.filter((skill) => skillState(skill) === status);
}
function shortRootLabel(rootPath) {
  const text = String(rootPath ?? "").trim().replace(/\\/g, "/");
  if (text === "") return "";
  const parts = text.split("/").filter((part) => part !== "");
  if (parts.length === 0) return "/";
  return parts.slice(-2).join("/");
}
function highlightSegments(text, terms) {
  const source = String(text ?? "");
  if (source === "") return [];
  const needles = (Array.isArray(terms) ? terms : []).map((term) => String(term ?? "").toLowerCase()).filter((term) => term !== "");
  if (needles.length === 0) return [{ text: source, mark: false }];
  const lower = source.toLowerCase();
  const ranges = [];
  for (const needle of needles) {
    let from = 0;
    while (from <= lower.length - needle.length) {
      const at = lower.indexOf(needle, from);
      if (at < 0) break;
      ranges.push([at, at + needle.length]);
      from = at + Math.max(1, needle.length);
    }
  }
  if (ranges.length === 0) return [{ text: source, mark: false }];
  ranges.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const merged = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (last !== void 0 && range[0] <= last[1]) {
      if (range[1] > last[1]) last[1] = range[1];
    } else merged.push([range[0], range[1]]);
  }
  const out = [];
  let cursor = 0;
  for (const [start, end] of merged) {
    if (start > cursor) out.push({ text: source.slice(cursor, start), mark: false });
    if (end > start) out.push({ text: source.slice(start, end), mark: true });
    cursor = Math.max(cursor, end);
  }
  if (cursor < source.length) out.push({ text: source.slice(cursor), mark: false });
  return out;
}
function categoryOptions(skills, t) {
  const counts = /* @__PURE__ */ new Map();
  for (const skill of Array.isArray(skills) ? skills : []) {
    const key = String(skill?.category ?? "");
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()].map(([value, count]) => ({ value, count, label: value === "" ? t("skills.uncategorised") : value })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, void 0, { sensitivity: "base", numeric: true }));
}
function sourceOptions(doc, t) {
  const skills = Array.isArray(doc?.skills) ? doc.skills : [];
  const roots = [];
  for (const path of Array.isArray(doc?.config?.roots) ? doc.config.roots : []) if (!roots.includes(path)) roots.push(path);
  for (const entry of Array.isArray(doc?.roots) ? doc.roots : []) {
    const path = typeof entry === "string" ? entry : entry?.path;
    if (typeof path === "string" && path !== "" && !roots.includes(path)) roots.push(path);
  }
  const counts = /* @__PURE__ */ new Map();
  for (const skill of skills) {
    const key = String(skill?.root ?? "");
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return roots.map((path) => ({
    value: path,
    count: counts.get(path) ?? 0,
    label: shortRootLabel(path) || path,
    title: path
  }));
}
function sourceLabel(rootPath, t) {
  const short = shortRootLabel(rootPath);
  if (short !== "") return short;
  return t("skills.source.builtin");
}
function deriveSkillsView(doc, ui, t) {
  const skills = Array.isArray(doc?.skills) ? doc.skills : [];
  const query = ui?.query ?? "";
  const terms = normalizeQuery(query);
  const category = ui?.categoryFilter ?? "";
  const root = ui?.rootFilter ?? "";
  const status = ui?.statusFilter ?? "all";
  const scope = scopeSkills(skills, { query, category, root });
  const counts = countByStatus(scope);
  const filtered = filterByStatus(scope, status);
  const sorted = sortSkills(filtered, { query });
  const limit = Number.isFinite(ui?.limit) && ui.limit > 0 ? Math.floor(ui.limit) : 50;
  const items = sorted.slice(0, limit);
  const total = sorted.length;
  const conflictNames = new Set((Array.isArray(doc?.conflicts) ? doc.conflicts : []).map((conflict) => conflict?.name).filter((name) => typeof name === "string"));
  const filtering = String(query ?? "").trim() !== "" || category !== "" || root !== "" || status !== "all";
  const broad = terms.length === 1 && String(query ?? "").trim().length <= 1 && total > 100;
  const labels = typeof t === "function" ? t : (key) => key;
  return {
    allSkills: skills,
    scope,
    counts,
    filtered,
    sorted,
    items,
    total,
    shown: items.length,
    limit,
    hasMore: total > items.length,
    remaining: Math.max(0, total - items.length),
    tokens: terms,
    conflictNames,
    filtering,
    searchBroadHint: broad,
    categoryOptions: categoryOptions(skills, labels),
    sourceOptions: sourceOptions(doc, labels)
  };
}

// src/client/store/selectors/conflict.js
function candidateList(conflict) {
  const out = [];
  const winner = conflict?.winner;
  if (winner !== void 0 && winner !== null) out.push(winner);
  for (const loser of Array.isArray(conflict?.losers) ? conflict.losers : []) if (loser !== void 0 && loser !== null) out.push(loser);
  return out;
}
function rootOf(candidate) {
  const root = candidate?.root;
  if (typeof root === "string") return root;
  if (root && typeof root === "object" && typeof root.path === "string") return root.path;
  return "";
}
function policyOf(conflict, config) {
  return typeof conflict?.policy === "string" ? conflict.policy : typeof config?.duplicatePolicy === "string" ? config.duplicatePolicy : "first-wins";
}
function rootsOf(input) {
  if (Array.isArray(input?.config?.roots)) return input.config.roots.filter((root) => typeof root === "string");
  if (Array.isArray(input?.roots)) return input.roots.map((entry) => typeof entry === "string" ? entry : entry?.path).filter((root) => typeof root === "string");
  return [];
}
function classReason(conflict, config, roots) {
  if (conflict?.resolvable !== true) return "conflicts.unresolvableHint";
  if (policyOf(conflict, config) !== "first-wins") return "conflicts.errorPolicyHint";
  const candidates = candidateList(conflict);
  if (candidates.length === 0) return "conflicts.externalHint";
  const providerName = config?.providerName;
  if (providerName !== void 0 && candidates.some((candidate) => candidate?.provider !== providerName)) return "conflicts.externalHint";
  const firstRank = candidates[0]?.rank;
  if (candidates.some((candidate) => candidate?.rank !== firstRank)) return "conflicts.externalHint";
  const winnerRoot = rootOf(candidates[0]);
  if (winnerRoot === "" || !roots.includes(winnerRoot)) return "conflicts.externalHint";
  for (const candidate of candidates.slice(1)) {
    const root = rootOf(candidate);
    if (root === "" || !roots.includes(root)) return "conflicts.externalHint";
  }
  return void 0;
}
function simulateWinner(conflict, roots) {
  const candidates = candidateList(conflict);
  if (candidates.length === 0) return void 0;
  const order = Array.isArray(roots) ? roots : [];
  let best;
  let bestIndex = Number.POSITIVE_INFINITY;
  for (const candidate of candidates) {
    const index = order.indexOf(rootOf(candidate));
    if (index < 0) continue;
    if (index < bestIndex) {
      best = candidate;
      bestIndex = index;
    }
  }
  if (best === void 0) return conflict?.winner?.path;
  return best?.path;
}
function rootsAfterMove(roots, root) {
  const list = Array.isArray(roots) ? roots.filter((value) => typeof value === "string") : [];
  if (!list.includes(root)) return list.slice();
  return [root, ...list.filter((value) => value !== root)];
}
function previewRootsMove(conflicts, config, root, { excludeName } = {}) {
  const roots = Array.isArray(config?.roots) ? config.roots : [];
  const nextRoots = rootsAfterMove(roots, root);
  const affected = [];
  for (const conflict of Array.isArray(conflicts) ? conflicts : []) {
    if (conflict?.name === excludeName) continue;
    if (classReason(conflict, config, roots) !== void 0) continue;
    const nextWinner = simulateWinner(conflict, nextRoots);
    const currentWinner = conflict?.winner?.path;
    if (typeof nextWinner === "string" && typeof currentWinner === "string" && nextWinner !== currentWinner) {
      affected.push(conflict.name);
    }
  }
  affected.sort((a, b) => String(a).localeCompare(String(b)));
  return { nextRoots, affected };
}
function conflictQuickFix(conflict, { config, conflicts, roots } = {}) {
  const configLike = { ...config ?? {}, roots: Array.isArray(roots) ? roots : Array.isArray(config?.roots) ? config.roots : [] };
  const rootsList = rootsOf({ config: configLike });
  const baseReason = classReason(conflict, configLike, rootsList);
  const winnerRoot = rootOf(conflict?.winner);
  const losers = [];
  for (const loser of Array.isArray(conflict?.losers) ? conflict.losers : []) {
    const root = rootOf(loser);
    let reasonKey = baseReason;
    if (reasonKey === void 0) {
      if (root === "" || root === winnerRoot || !rootsList.includes(root) || rootsList.indexOf(root) === 0) reasonKey = "conflicts.externalHint";
    }
    if (reasonKey !== void 0) {
      losers.push({ path: loser?.path, root, eligible: false, reasonKey, affected: [] });
      continue;
    }
    const index = rootsList.indexOf(root);
    const nextRoots = rootsAfterMove(rootsList, root);
    const preview = previewRootsMove(conflicts ?? [], { ...configLike, roots: rootsList }, root, { excludeName: conflict.name });
    losers.push({
      path: loser?.path,
      root,
      eligible: true,
      reasonKey: void 0,
      index,
      nextRoots,
      newWinnerPath: loser?.path,
      affected: preview.affected,
      previewRoots: preview.nextRoots
    });
  }
  const firstEligible = losers.find((entry) => entry.eligible);
  const firstReason = losers.find((entry) => !entry.eligible)?.reasonKey;
  return {
    eligible: firstEligible !== void 0,
    reasonKey: firstEligible !== void 0 ? void 0 : firstReason ?? baseReason,
    root: firstEligible?.root,
    index: firstEligible?.index,
    nextRoots: firstEligible?.nextRoots,
    newWinnerPath: firstEligible?.newWinnerPath,
    affected: firstEligible?.affected ?? [],
    previewRoots: firstEligible?.previewRoots,
    losers
  };
}
function policyView(conflict, doc) {
  const policy = policyOf(conflict, doc?.config);
  const error = policy === "error";
  return {
    policy,
    policyKey: error ? "conflicts.policy.error" : "conflicts.policy.firstWins",
    explainKey: error ? "conflicts.explain.error" : "conflicts.explain.firstWins",
    error
  };
}

// src/client/store/selectors/settings.js
var CONFIG_FIELDS = Object.freeze([
  { key: "maxDepth", kind: "number", group: "rules", min: 1, max: 12, labelKey: "config.maxDepth", hintKey: "maxDepthHint", resettable: true },
  { key: "includeHidden", kind: "boolean", group: "rules", labelKey: "config.includeHidden", hintKey: "includeHiddenHint", resettable: true },
  { key: "includeFlatRootFiles", kind: "boolean", group: "rules", labelKey: "config.includeFlatRootFiles", hintKey: "includeFlatRootFilesHint", resettable: true },
  { key: "duplicatePolicy", kind: "select", group: "conflicts", labelKey: "config.duplicatePolicy", hintKey: "config.policyHint", options: [["first-wins", "conflicts.policy.firstWins"], ["error", "conflicts.policy.error"]], resettable: true },
  { key: "watch", kind: "boolean", group: "advanced", labelKey: "config.watch", hintKey: "watchHint", resettable: true },
  { key: "watchDebounceMs", kind: "number", group: "advanced", min: 50, labelKey: "config.watchDebounceMs", hintKey: "watchDebounceMsHint", resettable: true },
  { key: "providerName", kind: "text", group: "advanced", labelKey: "config.providerName", hintKey: "providerNameHint", required: true, resettable: true },
  { key: "rank", kind: "number", group: "advanced", labelKey: "config.rank", hintKey: "rankHint", resettable: true },
  { key: "writeAccess", kind: "select", group: "advanced", labelKey: "config.writeAccess", hintKey: "config.writeAccessHint", options: [["same-origin", "writeAccessSameOrigin"], ["loopback", "writeAccessLoopback"]], resettable: true }
]);
var CONFIG_FIELD_BY_KEY = Object.fromEntries(CONFIG_FIELDS.map((field) => [field.key, field]));
function fieldsForGroup(group) {
  return CONFIG_FIELDS.filter((field) => field.group === group);
}
function validateConfigValue(spec, raw) {
  if (spec.kind === "lines") {
    const lines = String(raw ?? "").split("\n").map((line) => line.trim()).filter((line) => line !== "");
    return { ok: true, value: lines.length === 0 ? void 0 : lines };
  }
  if (spec.kind === "number") {
    const text = String(raw ?? "").trim();
    if (text === "") return { ok: false, errorKey: "config.error.number", params: {} };
    const value = Number(text);
    if (!Number.isFinite(value)) return { ok: false, errorKey: "config.error.number", params: {} };
    if (!Number.isInteger(value)) return { ok: false, errorKey: "config.error.integer", params: {} };
    if (spec.min !== void 0 && spec.max !== void 0 && (value < spec.min || value > spec.max)) return { ok: false, errorKey: "config.error.range", params: { min: spec.min, max: spec.max } };
    if (spec.min !== void 0 && value < spec.min) return { ok: false, errorKey: "config.error.min", params: { min: spec.min } };
    return { ok: true, value };
  }
  if (spec.kind === "text") {
    const value = String(raw ?? "").trim();
    if (spec.required !== false && value === "") return { ok: false, errorKey: "config.error.required", params: {} };
    return { ok: true, value };
  }
  if (spec.kind === "select") {
    const value = String(raw ?? "");
    if (Array.isArray(spec.options) && !spec.options.some(([option]) => option === value)) return { ok: false, errorKey: "config.error.invalid", params: {} };
    return { ok: true, value };
  }
  if (spec.kind === "boolean") return { ok: true, value: raw === true };
  return { ok: true, value: raw };
}
function normalizeSourcePath(value) {
  let text = String(value ?? "").trim().replace(/\\/g, "/");
  if (text === "") return "";
  while (text.length > 1 && text.endsWith("/") && !/^[A-Za-z]:\/$/.test(text)) text = text.slice(0, -1);
  return text;
}
function isAbsoluteSourcePath(value) {
  const text = String(value ?? "").trim();
  return text.startsWith("/") || /^[A-Za-z]:\//.test(text.replace(/\\/g, "/"));
}
function validateSourcePath(value, existing = []) {
  const text = String(value ?? "").trim();
  if (text === "") return "sources.error.empty";
  if (!isAbsoluteSourcePath(text)) return "sources.error.absolute";
  const normalized = normalizeSourcePath(text);
  const seen = new Set((Array.isArray(existing) ? existing : []).map((entry) => normalizeSourcePath(entry)));
  if (seen.has(normalized)) return "sources.error.duplicate";
  return void 0;
}
function validateRootsDraft(roots) {
  const list = Array.isArray(roots) ? roots : [];
  const errors = [];
  if (list.length === 0) errors.push({ index: -1, key: "sources.error.last" });
  const seen = /* @__PURE__ */ new Map();
  list.forEach((raw, index) => {
    const text = String(raw ?? "").trim();
    if (text === "") {
      errors.push({ index, key: "sources.error.empty" });
      return;
    }
    if (!isAbsoluteSourcePath(text)) {
      errors.push({ index, key: "sources.error.absolute" });
      return;
    }
    const normalized = normalizeSourcePath(text);
    if (seen.has(normalized)) errors.push({ index, key: "sources.error.duplicate" });
    else seen.set(normalized, index);
  });
  return { ok: errors.length === 0, roots: list.map((raw) => String(raw ?? "").trim()), errors };
}
function sameStringArray(left, right) {
  const a = Array.isArray(left) ? left : [];
  const b = Array.isArray(right) ? right : [];
  if (a.length !== b.length) return false;
  for (let index = 0; index < a.length; index += 1) if (a[index] !== b[index]) return false;
  return true;
}
function rootsDraftState(ui, doc) {
  const currentRoots = Array.isArray(doc?.config?.roots) ? doc.config.roots : [];
  const draft = ui?.rootsDraft ?? null;
  const present = draft !== null && typeof draft === "object";
  const baseline = present && Array.isArray(draft.baseline) ? draft.baseline : currentRoots;
  const draftRoots = present && Array.isArray(draft.roots) ? draft.roots : currentRoots;
  const validation = validateRootsDraft(draftRoots);
  return {
    present,
    dirty: present && !sameStringArray(draftRoots, currentRoots),
    serverChanged: present && !sameStringArray(baseline, currentRoots),
    valid: validation.ok,
    errors: validation.errors,
    currentRoots,
    draftRoots,
    baseline
  };
}
function moveRoot(roots, index, delta) {
  const list = Array.isArray(roots) ? [...roots] : [];
  const next = index + delta;
  if (index < 0 || index >= list.length || next < 0 || next >= list.length) return list;
  const temp = list[index];
  list[index] = list[next];
  list[next] = temp;
  return list;
}
function rootsStatusMap(doc) {
  const map = /* @__PURE__ */ new Map();
  for (const entry of Array.isArray(doc?.roots) ? doc.roots : []) {
    const path = typeof entry === "string" ? entry : entry?.path;
    if (typeof path === "string" && path !== "") map.set(path, { exists: entry?.exists !== false, skillCount: Number(entry?.skillCount ?? 0) });
  }
  return map;
}
function classifyDiscoveryErrors(errors) {
  const list = Array.isArray(errors) ? errors : [];
  return list.map((raw) => {
    const text = String(raw ?? "");
    let match = /^skipped unreadable or invalid skill file:\s*(.+)$/.exec(text);
    if (match) return { kind: "skipped-skill", path: match[1].trim(), raw };
    match = /^root\s+(.+?):\s*(.+)$/.exec(text);
    if (match) return { kind: "root-problem", path: match[1].trim(), detail: match[2].trim(), raw };
    match = /^the skill catalog could not be read:?\s*(.*)$/.exec(text);
    if (match) return { kind: "catalog", detail: match[1].trim(), raw };
    match = /^the MCP inventory could not be read:?\s*(.*)$/.exec(text);
    if (match) return { kind: "mcp-inventory", detail: match[1].trim(), raw };
    match = /^…?\s*and\s+(\d+)\s+more unreadable or invalid skill file/i.exec(text);
    if (match) return { kind: "more", count: Number(match[1]), raw };
    return { kind: "unknown", raw };
  });
}
function countClassified(errors) {
  let unreadable = 0;
  let other = 0;
  let mcp = 0;
  for (const entry of errors) {
    if (entry.kind === "skipped-skill") unreadable += 1;
    else if (entry.kind === "more") unreadable += entry.count ?? 0;
    else if (entry.kind === "mcp-inventory") mcp += 1;
    else other += 1;
  }
  return { unreadable, other, mcp };
}

// src/client/store/selectors/health.js
function buildHealthSummary(doc) {
  const conflicts = Array.isArray(doc?.conflicts) ? doc.conflicts : [];
  const skills = Array.isArray(doc?.skills) ? doc.skills : [];
  const roots = Array.isArray(doc?.roots) ? doc.roots : [];
  const errors = classifyDiscoveryErrors(doc?.errors);
  const classified = countClassified(errors);
  const counts = countByStatus(skills);
  const missingRoots = [];
  for (const entry of roots) {
    const path = typeof entry === "string" ? entry : entry?.path;
    if (typeof path === "string" && path !== "" && entry?.exists === false) missingRoots.push(path);
  }
  return {
    counts,
    conflicts: conflicts.length,
    ineffective: counts.ineffective,
    missingRoots,
    unreadableFiles: classified.unreadable,
    otherDiscoveryErrors: classified.other,
    mcpErrors: classified.mcp,
    discoveryErrors: errors,
    rawErrors: Array.isArray(doc?.errors) ? doc.errors.slice() : []
  };
}
function skillAlertItems(doc) {
  const health = buildHealthSummary(doc);
  const items = [];
  if (health.unreadableFiles > 0) items.push({ kind: "skipped-skill", key: "alerts.unreadable", params: { count: health.unreadableFiles }, count: health.unreadableFiles, target: "health" });
  if (health.otherDiscoveryErrors > 0) items.push({ kind: "other-discovery", key: "alerts.otherDiscovery", params: { count: health.otherDiscoveryErrors }, count: health.otherDiscoveryErrors, target: "health" });
  for (const path of health.missingRoots) items.push({ kind: "missing-root", key: "alerts.missingRoot", params: { path }, count: 1, target: "roots" });
  if (health.ineffective > 0) items.push({ kind: "ineffective", key: "alerts.ineffective", params: { count: health.ineffective }, count: health.ineffective, target: "ineffective" });
  return items;
}

// src/client/store/selectors/index.js
var PACKAGE_NAME = "@lstions/dsh-skill-mcp-panel";
var NS = "skill-mcp-panel";
function isOurs(subject) {
  const owner = subject?.pkg?.name;
  return owner === void 0 ? subject?.id === NS : owner === PACKAGE_NAME;
}
function statusOf(result) {
  switch (result?.status) {
    case "applied":
      return { key: "status.applied", tone: "ok" };
    case "restart-required":
      return { key: "status.restartRequired", tone: "warn" };
    case "refused":
      return { key: "status.refused", tone: "bad" };
    case "unchanged":
      return { key: "status.unchanged", tone: "muted" };
    default:
      return { key: "status.refused", tone: "bad" };
  }
}
function isPersistedResult(result) {
  return result?.status === "applied" || result?.status === "restart-required" || result?.status === "unchanged";
}
var DETAIL_CODE_LOCALE_KEYS = Object.freeze({
  "command-not-found": "mcp.error.commandNotFound",
  "credential-missing": "mcp.error.credentialMissing",
  "name-duplicate": "mcp.error.nameDuplicate",
  "import-multi": "mcp.import.multiError",
  "import-unnamed": "mcp.error.importUnnamed",
  "mcp-client-unavailable": "mcp.error.mcpClientUnavailable",
  "provider-unwritable": "mcp.error.providerUnwritable",
  "config-invalid": "mcp.error.configInvalid",
  "template-invalid": "mcp.error.templateInvalid",
  "generic": "mcp.error.generic"
});
function detailCodeKey(code) {
  if (typeof code !== "string" || code === "") return void 0;
  if (code.includes(".")) return code;
  return DETAIL_CODE_LOCALE_KEYS[code];
}
function localizedDetail(t, code, params) {
  const key = detailCodeKey(code);
  if (key === void 0) return void 0;
  const text = t(key, params ?? {});
  return typeof text === "string" && text !== key ? text : void 0;
}
function serverView(server) {
  const tools = Array.isArray(server?.tools) ? server.tools : [];
  const enabled = server?.enabled !== false;
  if (!enabled) return { disabled: true, tone: "muted", badgeKey: "skills.state.disabled" };
  const lastError = typeof server?.lastError === "string" && server.lastError !== "" ? server.lastError : typeof server?.lastError?.message === "string" ? server.lastError.message : void 0;
  if (server?.phase === "failed" || lastError !== void 0) {
    return { failed: true, tone: "bad", badgeKey: "mcp.status.failed", hintKey: "mcp.statusHint.failed", lastError };
  }
  if (server?.phase === "pending" || server?.phase === "loading") {
    return { connecting: true, tone: "info", badgeKey: "mcp.status.connecting" };
  }
  if (server?.phase === "active") {
    if (tools.length === 0) return { connected: true, noTools: true, tone: "ok", badgeKey: "mcp.status.connected", hintKey: "mcp.statusHint.noTools" };
    return { connected: true, tone: "ok", badgeKey: "mcp.status.connected" };
  }
  return { disconnected: true, tone: "warn", badgeKey: "mcp.status.disconnected", hintKey: "mcp.statusHint.disconnected" };
}
function filterServers(servers, query, status = "all") {
  const needle = String(query ?? "").trim().toLowerCase();
  return (Array.isArray(servers) ? servers : []).filter((server) => {
    const view = serverView(server);
    if (status === "connected" && !view.connected) return false;
    if (status === "disabled" && !view.disabled) return false;
    if (status === "problem" && !(view.failed || view.disconnected || view.noTools || view.connecting)) return false;
    if (needle === "") return true;
    const tools = Array.isArray(server?.tools) ? server.tools : [];
    const fields = [server?.serverName, server?.note, server?.target, ...tools.flatMap((tool) => [tool?.name, tool?.description])];
    return fields.some((field) => String(field ?? "").toLowerCase().includes(needle));
  });
}
function filterConflicts(conflicts, query) {
  const needle = String(query ?? "").trim().toLowerCase();
  if (needle === "") return Array.isArray(conflicts) ? conflicts : [];
  return (Array.isArray(conflicts) ? conflicts : []).filter((conflict) => {
    const fields = [conflict?.name, conflict?.winner?.path, conflict?.winner?.provider, ...Array.isArray(conflict?.losers) ? conflict.losers.flatMap((loser) => [loser?.path, loser?.provider]) : []];
    return fields.some((field) => String(field ?? "").toLowerCase().includes(needle));
  });
}
function normalizeState(raw) {
  const state = raw && typeof raw === "object" ? raw : {};
  const mcp = state.mcp && typeof state.mcp === "object" ? state.mcp : {};
  const servers = Array.isArray(mcp.servers) ? mcp.servers.map((server) => ({
    ...server,
    tools: Array.isArray(server?.tools) ? server.tools : [],
    config: server?.config && typeof server.config === "object" ? server.config : {},
    note: typeof server?.note === "string" ? server.note : "",
    declared: server?.declared === true
  })) : [];
  return {
    ...state,
    version: state.version ?? STATE_VERSION,
    revision: typeof state.revision === "number" ? state.revision : 0,
    writable: state.writable !== false,
    writeAccess: typeof state.writeAccess === "string" ? state.writeAccess : "same-origin",
    roots: Array.isArray(state.roots) ? state.roots : [],
    skills: Array.isArray(state.skills) ? state.skills : [],
    conflicts: Array.isArray(state.conflicts) ? state.conflicts : [],
    errors: Array.isArray(state.errors) ? state.errors : [],
    mcp: {
      servers,
      managerAvailable: mcp.managerAvailable !== false,
      mcpClientAvailable: mcp.mcpClientAvailable !== false
    },
    pages: Array.isArray(state.pages) ? state.pages : void 0,
    config: state.config && typeof state.config === "object" ? state.config : {}
  };
}
function pageDirectory(doc) {
  if (Array.isArray(doc?.pages)) return doc.pages;
  return [
    { id: "skills", labelKey: "page.skills", order: 10 },
    { id: "mcp", labelKey: "page.mcp", order: 20 }
  ];
}
var TOOL_FILTER_THRESHOLD = 10;
var TOOL_INITIAL_LIMIT = 20;
var TOOL_STEP = 40;
function toolView(tools, query, requestedShown) {
  const all = Array.isArray(tools) ? tools : [];
  const needle = String(query ?? "").trim().toLowerCase();
  const hasFilter = needle !== "";
  const filtered = hasFilter ? all.filter((tool) => String(tool?.name ?? "").toLowerCase().includes(needle) || String(tool?.description ?? "").toLowerCase().includes(needle)) : all;
  const total = all.length;
  const matched = filtered.length;
  const requested = Number.isFinite(requestedShown) && requestedShown > 0 ? Math.floor(requestedShown) : TOOL_INITIAL_LIMIT;
  const limit = Math.min(matched, Math.max(TOOL_INITIAL_LIMIT, requested));
  const visible = filtered.slice(0, limit);
  const shown = visible.length;
  const remaining = Math.max(0, matched - shown);
  return {
    all,
    filtered,
    total,
    matched,
    hasFilter,
    showFilter: all.length > TOOL_FILTER_THRESHOLD,
    limit,
    shown,
    items: visible,
    visible,
    hasMore: remaining > 0,
    remaining,
    step: TOOL_STEP,
    showShowing: shown < total,
    noMatch: hasFilter && matched === 0
  };
}
function dictToLines(dict, separator) {
  if (dict === null || typeof dict !== "object" || Array.isArray(dict)) return "";
  return Object.entries(dict).map(([key, value]) => key + separator + (separator === ":" ? " " : "") + String(value)).join("\n");
}
function linesToDict(text, separator) {
  const out = {};
  for (const raw of String(text ?? "").split("\n")) {
    const line = raw.trim();
    if (line === "" || line.startsWith("#")) continue;
    const at = line.indexOf(separator);
    if (at <= 0) continue;
    const key = line.slice(0, at).trim();
    const value = line.slice(at + 1).trim();
    if (key !== "") out[key] = value;
  }
  return out;
}
function nameProblem(name) {
  const value = String(name ?? "").trim();
  if (value === "") return "mcp.import.nameRequired";
  if (/^[A-Za-z0-9_-]{1,32}$/.test(value) === false) return "mcp.nameInvalid";
  return void 0;
}
function urlProblem(url) {
  const value = String(url ?? "").trim();
  if (value === "") return "mcp.urlInvalid";
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? void 0 : "mcp.urlInvalid";
  } catch {
    return "mcp.urlInvalid";
  }
}

// src/client/store/ui-prefs.js
var STORAGE_KEY = "skn.ui.v1";
var VERSION = 2;
function emptyPrefs() {
  return {
    version: VERSION,
    skills: { query: "", status: "all", category: "", root: "" },
    conflicts: { query: "" },
    activeSubnav: "skills"
  };
}
function storage() {
  try {
    if (typeof window !== "undefined" && window && window.sessionStorage && typeof window.sessionStorage.getItem === "function") return window.sessionStorage;
  } catch {
  }
  return void 0;
}
function loadPrefs() {
  const store = storage();
  if (store === void 0) return emptyPrefs();
  try {
    const raw = store.getItem(STORAGE_KEY);
    if (typeof raw !== "string" || raw === "") return emptyPrefs();
    const parsed = JSON.parse(raw);
    if (parsed === null || typeof parsed !== "object" || parsed.version !== VERSION) return emptyPrefs();
    const base = emptyPrefs();
    const status = ["all", "enabled", "disabled", "ineffective"].includes(parsed.skills?.status) ? parsed.skills.status : "all";
    return {
      ...base,
      skills: {
        query: typeof parsed.skills?.query === "string" ? parsed.skills.query : "",
        status,
        category: typeof parsed.skills?.category === "string" ? parsed.skills.category : "",
        root: typeof parsed.skills?.root === "string" ? parsed.skills.root : ""
      },
      conflicts: { query: typeof parsed.conflicts?.query === "string" ? parsed.conflicts.query : "" },
      activePage: typeof parsed.activePage === "string" ? parsed.activePage : void 0,
      activeSubnav: parsed.activeSubnav === "conflicts" || parsed.activeSubnav === "skills" ? parsed.activeSubnav : "skills"
    };
  } catch {
    return emptyPrefs();
  }
}
function savePrefs(ui) {
  const store = storage();
  if (store === void 0) return;
  try {
    const payload = {
      version: VERSION,
      skills: {
        query: typeof ui.query === "string" ? ui.query : "",
        status: typeof ui.statusFilter === "string" ? ui.statusFilter : "all",
        category: typeof ui.categoryFilter === "string" ? ui.categoryFilter : "",
        root: typeof ui.rootFilter === "string" ? ui.rootFilter : ""
      },
      conflicts: { query: typeof ui.conflictsQuery === "string" ? ui.conflictsQuery : "" },
      activePage: typeof ui.activePage === "string" ? ui.activePage : void 0,
      activeSubnav: ui.subnav === "conflicts" ? "conflicts" : "skills"
    };
    store.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
  }
}

// src/client/store/actions.js
function scopeKeyOf(ui) {
  return JSON.stringify([String(ui?.query ?? "").trim(), ui?.statusFilter ?? "all", ui?.categoryFilter ?? "", ui?.rootFilter ?? ""]);
}
function defaultUi() {
  const prefs = loadPrefs();
  return {
    query: prefs.skills?.query ?? "",
    statusFilter: prefs.skills?.status ?? "all",
    categoryFilter: prefs.skills?.category ?? "",
    rootFilter: prefs.skills?.root ?? "",
    limit: 50,
    subnav: prefs.activeSubnav ?? "skills",
    conflictsQuery: prefs.conflicts?.query ?? "",
    conflictHighlight: null,
    activePage: prefs.activePage,
    alertsOpen: false,
    filtersOpen: false,
    settingsOpen: false,
    settingsReturnPage: null,
    settingsFocus: null,
    expanded: {},
    selected: [],
    scopeKey: "",
    bulkConfirm: null,
    rootsDraft: null,
    conflictMovePreview: null,
    conflictFixError: null,
    configErrors: {},
    mcpQuery: "",
    mcpFilter: "all",
    expandedServers: {},
    editingServer: null,
    addingServer: false,
    newServerName: "",
    importOpen: false,
    importText: "",
    importName: "",
    importNote: "",
    importReport: [],
    confirmRemove: null,
    toolsShown: {},
    toolsQuery: {},
    focusField: null,
    focusToken: 0,
    focusRequest: null,
    advancedOpen: false,
    openFormCount: 0
  };
}
function initialUi() {
  const ui = defaultUi();
  ui.scopeKey = scopeKeyOf(ui);
  return ui;
}
function createInitialState() {
  return {
    doc: void 0,
    loading: true,
    error: void 0,
    refreshing: false,
    refreshError: void 0,
    stale: false,
    pending: {},
    notice: void 0,
    formError: void 0,
    lastWrite: null,
    ui: initialUi(),
    lastLoadedAt: 0
  };
}
function recomputeOpenForms(ui) {
  ui.openFormCount = (ui.addingServer ? 1 : 0) + (ui.editingServer ? 1 : 0) + (ui.importOpen ? 1 : 0) + (ui.confirmRemove ? 1 : 0) + (ui.bulkConfirm ? 1 : 0) + (ui.conflictMovePreview ? 1 : 0) + (ui.alertsOpen === true ? 1 : 0) + (ui.filtersOpen === true ? 1 : 0);
  return ui;
}
function noticeFromResult(result, targetName, retried) {
  const shown = statusOf(result);
  return {
    key: shown.key,
    tone: shown.tone,
    name: targetName,
    detail: typeof result?.detail === "string" ? result.detail : void 0,
    detailCode: typeof result?.detailCode === "string" ? result.detailCode : void 0,
    detailParams: result?.detailParams && typeof result.detailParams === "object" ? result.detailParams : void 0,
    retried: retried === true
  };
}
function noticeFromError(error, phase) {
  const spec = errorNotice(error, phase);
  return {
    key: spec.key,
    tone: spec.tone,
    params: spec.params,
    detail: error?.detail,
    detailCode: error?.detailCode ?? error?.body?.results?.[0]?.detailCode,
    detailParams: error?.detailParams ?? error?.body?.results?.[0]?.detailParams
  };
}
function isUnknownOutcome(error) {
  return error?.kind === "network" || error?.kind === "invalid" || error?.kind === "timeout";
}
function createActions({ api, store, onState }) {
  let disposed = false;
  let readSeq = 0;
  let focusSeq = 0;
  let writeSeq = 0;
  let loadInFlight;
  let queue = Promise.resolve();
  const controller = typeof AbortController === "function" ? new AbortController() : void 0;
  function nextWriteToken() {
    writeSeq += 1;
    return writeSeq;
  }
  function publishState(state) {
    const normalized = normalizeState(state);
    store.setState((prev) => {
      const nextUi = { ...prev.ui };
      if (Array.isArray(prev.ui.selected) && prev.ui.selected.length > 0) {
        const names = new Set(normalized.skills.map((skill) => skill?.name));
        nextUi.selected = prev.ui.selected.filter((name) => names.has(name));
        if (nextUi.selected.length === 0) nextUi.bulkConfirm = null;
      }
      const alertTotal = skillAlertItems(normalized).reduce((sum, item) => sum + (item.count ?? 1), 0);
      if (nextUi.alertsOpen === true && alertTotal === 0) nextUi.alertsOpen = false;
      recomputeOpenForms(nextUi);
      return {
        doc: normalized,
        loading: false,
        error: void 0,
        refreshError: void 0,
        refreshing: false,
        stale: false,
        lastLoadedAt: Date.now(),
        ui: nextUi
      };
    });
    if (typeof onState === "function") {
      try {
        onState(normalized);
      } catch {
      }
    }
    return normalized;
  }
  function setNotice(notice) {
    store.setState({ notice });
  }
  function dismissNotice() {
    store.setState({ notice: void 0, lastWrite: null });
  }
  function nextFocus(id) {
    focusSeq += 1;
    return { id, token: focusSeq };
  }
  function requestFocus(id) {
    patchUi({ focusRequest: nextFocus(id) });
  }
  function serverRemoveId(name) {
    return "skn-remove-" + safeToken(name);
  }
  function serverEditId(name) {
    return "skn-edit-" + safeToken(name);
  }
  function cancelRemoveConfirm() {
    const name = store.getState().ui.confirmRemove;
    if (name === null || name === void 0) return;
    patchUi({ confirmRemove: null, focusRequest: nextFocus(serverRemoveId(name)) });
  }
  function patchUi(patch) {
    store.setState((prev) => {
      const nextUi = { ...prev.ui, ...patch };
      const prevScope = prev.ui.scopeKey ?? scopeKeyOf(prev.ui);
      const nextScope = scopeKeyOf(nextUi);
      const scopeChanged = nextScope !== prevScope || "scopeKey" in patch && patch.scopeKey !== prevScope;
      if (scopeChanged) {
        nextUi.selected = [];
        nextUi.bulkConfirm = null;
        nextUi.limit = 50;
        nextUi.conflictMovePreview = null;
      }
      nextUi.scopeKey = nextScope;
      if ("subnav" in patch && nextUi.subnav !== "skills") {
        nextUi.selected = [];
        nextUi.bulkConfirm = null;
        nextUi.conflictMovePreview = null;
      }
      if ("settingsOpen" in patch && nextUi.settingsOpen === true) {
        nextUi.selected = [];
        nextUi.bulkConfirm = null;
        nextUi.conflictMovePreview = null;
      }
      const extra = {};
      if ("activePage" in patch && nextUi.activePage !== prev.ui.activePage || "subnav" in patch && nextUi.subnav !== prev.ui.subnav || "settingsOpen" in patch && nextUi.settingsOpen !== prev.ui.settingsOpen) {
        nextUi.alertsOpen = false;
        nextUi.filtersOpen = false;
      }
      if ("activePage" in patch && nextUi.activePage !== prev.ui.activePage) {
        nextUi.selected = [];
        nextUi.bulkConfirm = null;
        nextUi.conflictMovePreview = null;
        extra.lastWrite = null;
        extra.notice = void 0;
      }
      recomputeOpenForms(nextUi);
      savePrefs(nextUi);
      return { ui: nextUi, ...extra };
    });
  }
  function markPending(targets, value) {
    store.setState((prev) => {
      const pending = { ...prev.pending };
      for (const target of targets) {
        if (value === void 0) delete pending[target];
        else pending[target] = value;
      }
      return { pending };
    });
  }
  function hasPending() {
    return Object.keys(store.getState().pending).length > 0;
  }
  function enqueue(task) {
    const run = async () => {
      if (disposed) return { ok: false, error: new PanelError("disposed", { kind: "aborted", phase: "write" }) };
      return task();
    };
    const next = queue.then(run, run);
    queue = next.catch(() => void 0);
    return next;
  }
  async function load() {
    if (loadInFlight !== void 0) return loadInFlight;
    loadInFlight = loadOnce();
    try {
      return await loadInFlight;
    } finally {
      loadInFlight = void 0;
    }
  }
  async function loadOnce() {
    const seq = ++readSeq;
    store.setState((prev) => ({ loading: prev.doc === void 0, error: void 0 }));
    try {
      const state = await api.read(controller === void 0 ? {} : { signal: controller.signal });
      if (disposed || seq !== readSeq) return void 0;
      return publishState(state);
    } catch (problem) {
      if (isAbort(problem)) return void 0;
      const error = normalizeError(problem, "load");
      if (disposed || seq !== readSeq) return void 0;
      const doc = store.getState().doc;
      if (doc !== void 0) {
        store.setState({ refreshing: false, refreshError: error, stale: true, loading: false });
      } else {
        store.setState({ error, loading: false });
      }
      return void 0;
    }
  }
  async function refresh() {
    const seq = ++readSeq;
    store.setState({ refreshing: true, refreshError: void 0 });
    try {
      const state = await api.read(controller === void 0 ? {} : { signal: controller.signal });
      if (disposed || seq !== readSeq) return void 0;
      return publishState(state);
    } catch (problem) {
      if (isAbort(problem)) return void 0;
      const error = normalizeError(problem, "load");
      if (disposed || seq !== readSeq) return void 0;
      if (store.getState().doc !== void 0) {
        store.setState({ refreshing: false, refreshError: error, stale: true });
      } else {
        store.setState({ refreshing: false, error, loading: false });
      }
      return void 0;
    }
  }
  async function applyOps(ops, options = {}) {
    const { targets = [], noticeTarget, uiBefore, uiSuccess, onResult, keepLastWrite = false, keepNotice = false, suppressNotice = false, kind } = options;
    if (!keepNotice) setNotice(void 0);
    if (!keepLastWrite) store.setState({ lastWrite: null });
    if (uiBefore) patchUi(uiBefore);
    const pendingValue = { startedAt: Date.now(), ops, kind };
    markPending(targets, pendingValue);
    return enqueue(async () => {
      try {
        const outcome = await api.apply(ops);
        if (outcome.state !== void 0) publishState(outcome.state);
        markPending(targets, void 0);
        const results = Array.isArray(outcome.results) ? outcome.results : [];
        if (uiSuccess) patchUi(uiSuccess);
        if (onResult) onResult(outcome, results);
        if (!suppressNotice) {
          const first = results[0];
          if (first !== void 0) store.setState({ notice: noticeFromResult(first, noticeTarget, outcome.retried) });
        }
        return { ok: true, outcome, results, retried: outcome.retried === true };
      } catch (problem) {
        markPending(targets, void 0);
        if (isAbort(problem)) return { ok: false, error: normalizeError(problem, "write") };
        const error = normalizeError(problem, "write");
        if (error.body?.state !== void 0 && error.body.state?.version === 1) {
          try {
            publishState(error.body.state);
          } catch {
          }
        }
        if (onResult) onResult(void 0, [], error);
        if (!suppressNotice) store.setState({ notice: noticeFromError(error, "write") });
        return { ok: false, error };
      }
    });
  }
  async function resyncAfterUnknown() {
    try {
      await refresh();
    } catch {
    }
  }
  function writeErrorNotice(error) {
    return errorNotice(error, "write");
  }
  function openAlerts() {
    if (store.getState().ui.alertsOpen === true) return;
    patchUi({ alertsOpen: true, focusRequest: nextFocus("skn-alert-item-0") });
  }
  function closeAlerts(restoreFocus = true) {
    if (store.getState().ui.alertsOpen !== true) return;
    const patch = { alertsOpen: false };
    if (restoreFocus !== false) patch.focusRequest = nextFocus("skn-alert-button");
    patchUi(patch);
  }
  function toggleAlerts() {
    if (store.getState().ui.alertsOpen === true) closeAlerts();
    else openAlerts();
  }
  function openFilters() {
    if (store.getState().ui.filtersOpen === true) return;
    patchUi({ filtersOpen: true, focusRequest: nextFocus("skn-filters-panel-category") });
  }
  function closeFilters(restoreFocus = true) {
    if (store.getState().ui.filtersOpen !== true) return;
    const patch = { filtersOpen: false };
    if (restoreFocus !== false) patch.focusRequest = nextFocus("skn-filters-button");
    patchUi(patch);
  }
  function toggleFilters() {
    if (store.getState().ui.filtersOpen === true) closeFilters();
    else openFilters();
  }
  function setSkillsScope(patch) {
    patchUi(patch);
  }
  function setQuery(query) {
    patchUi({ query });
  }
  function setStatus(statusFilter) {
    patchUi({ statusFilter });
  }
  function setCategory(categoryFilter) {
    patchUi({ categoryFilter });
  }
  function setRoot(rootFilter) {
    patchUi({ rootFilter });
  }
  function resetFilters() {
    patchUi({ query: "", statusFilter: "all", categoryFilter: "", rootFilter: "", limit: 50, conflictHighlight: null });
  }
  function setLimit(n) {
    patchUi({ limit: Math.max(50, Math.floor(Number(n) || 50)) });
  }
  function showMore() {
    patchUi({ limit: (store.getState().ui.limit ?? 50) + 50 });
  }
  function toggleExpand(name) {
    const current = store.getState().ui.expanded ?? {};
    patchUi({ expanded: { ...current, [name]: current[name] !== true } });
  }
  function selectSkill(name, checked) {
    const ui = store.getState().ui;
    const selected = Array.isArray(ui.selected) ? ui.selected : [];
    if (pendingLocked()) return;
    let next;
    if (checked === false) next = selected.filter((entry) => entry !== name);
    else if (selected.includes(name)) next = selected;
    else next = [...selected, name];
    if (next !== selected) patchUi({ selected: next, bulkConfirm: null });
  }
  function selectAllFiltered(names) {
    if (pendingLocked()) return;
    const ui = store.getState().ui;
    const selected = Array.isArray(ui.selected) ? ui.selected : [];
    const list = Array.isArray(names) ? names : [];
    const allSelected = list.length > 0 && list.every((name) => selected.includes(name));
    patchUi({ selected: allSelected ? [] : [...list], bulkConfirm: null });
  }
  function clearSelection() {
    patchUi({ selected: [], bulkConfirm: null });
  }
  function pendingLocked() {
    const p = store.getState().pending;
    return p["bulk:skills"] !== void 0 || p["undo"] !== void 0;
  }
  function requestBulkDisable() {
    const state = store.getState();
    if (pendingLocked()) return;
    const selected = Array.isArray(state.ui.selected) ? state.ui.selected : [];
    const skills = Array.isArray(state.doc?.skills) ? state.doc.skills : [];
    const byName = new Map(skills.map((skill) => [skill.name, skill]));
    const names = selected.filter((name) => byName.get(name)?.enabled !== false);
    if (names.length === 0) return;
    patchUi({ bulkConfirm: { names }, focusRequest: nextFocus("skn-bulk-cancel") });
  }
  function cancelBulkConfirm() {
    patchUi({ bulkConfirm: null, focusRequest: nextFocus("skn-bulk-disable") });
  }
  function buildBulkNotice(resultsByTarget, targets, enabled) {
    const applied = [];
    const failed = [];
    for (const target of targets) {
      const result = resultsByTarget.get(target);
      if (result?.status === "applied") applied.push({ name: target, result });
      else if (result?.status === "refused") failed.push({ name: target, result });
    }
    const ok = applied.length;
    const ineffective = applied.filter((entry) => entry.result?.ok === false).length;
    const failedCount = failed.length;
    const firstFailed = failed[0]?.result;
    let key;
    let params;
    let tone;
    if (enabled === false) {
      if (failedCount > 0 && ineffective > 0) {
        key = "skills.bulk.resultPartialIneffective";
        params = { ok, failed: failedCount, ineffective };
        tone = "warn";
      } else if (failedCount > 0) {
        key = "skills.bulk.resultPartial";
        params = { ok, failed: failedCount };
        tone = "warn";
      } else if (ineffective > 0) {
        key = "skills.bulk.resultIneffective";
        params = { ok, ineffective };
        tone = "warn";
      } else {
        key = "skills.bulk.resultOk";
        params = { count: ok };
        tone = "ok";
      }
    } else {
      if (failedCount > 0) {
        key = "skills.bulk.resultPartialEnabled";
        params = { ok, failed: failedCount };
        tone = "warn";
      } else {
        key = "skills.bulk.resultEnabled";
        params = { count: ok };
        tone = "ok";
      }
    }
    const genericCode = firstFailed?.detailCode === "generic";
    return {
      key,
      tone,
      params,
      detail: typeof firstFailed?.detail === "string" ? firstFailed.detail : void 0,
      detailCode: !genericCode && typeof firstFailed?.detailCode === "string" ? firstFailed.detailCode : void 0,
      detailParams: !genericCode && firstFailed?.detailParams && typeof firstFailed.detailParams === "object" ? firstFailed.detailParams : void 0
    };
  }
  async function runBulk(targets, enabled) {
    const list = Array.isArray(targets) ? targets : [];
    if (list.length === 0) return { ok: false };
    const uiBefore = store.getState().ui;
    const selectedBefore = Array.isArray(uiBefore.selected) ? uiBefore.selected.slice() : [];
    const outcome = await applyOps([{ kind: OP.SKILL_BULK, names: list, enabled }], { targets: ["bulk:skills"], suppressNotice: true, kind: "skill.bulk" });
    if (!outcome.ok) {
      patchUi({ bulkConfirm: null });
      const error = outcome.error;
      if (isUnknownOutcome(error)) {
        await resyncAfterUnknown();
        store.setState({ notice: { key: "error.writeUnknown", tone: "bad", detail: error?.message, retried: false } });
      } else {
        const spec = writeErrorNotice(error);
        store.setState({ notice: { key: spec.key, tone: spec.tone, params: spec.params, detail: error?.detail, detailCode: error?.detailCode, detailParams: error?.detailParams } });
      }
      return outcome;
    }
    const results = Array.isArray(outcome.results) ? outcome.results : [];
    const byTarget = /* @__PURE__ */ new Map();
    results.forEach((result, index) => {
      const name = typeof result?.target === "string" && result.target !== "" ? result.target : list[index];
      if (name !== void 0) byTarget.set(name, result);
    });
    const processed = /* @__PURE__ */ new Set();
    for (const target of list) {
      const result = byTarget.get(target);
      if (result !== void 0 && (result.status === "applied" || result.status === "unchanged")) processed.add(target);
    }
    const appliedEntries = [];
    for (const target of list) {
      const result = byTarget.get(target);
      if (result?.status === "applied") appliedEntries.push({ name: target, enabled: !enabled });
    }
    const notice = buildBulkNotice(byTarget, list, enabled);
    const nextSelected = selectedBefore.filter((name) => !processed.has(name));
    patchUi({ selected: nextSelected, bulkConfirm: null, focusRequest: nextFocus(nextSelected.length === 0 ? appliedEntries.length > 0 ? "skn-notice-undo" : "skn-notice" : "skn-bulk-disable") });
    if (appliedEntries.length > 0) {
      const token = nextWriteToken();
      store.setState({
        lastWrite: { token, kind: "skill.bulk", entries: appliedEntries, at: Date.now() },
        notice: { ...notice, undo: { token, labelKey: "skills.undo" } }
      });
    } else {
      store.setState({ notice });
    }
    return { ok: true, outcome, results };
  }
  async function confirmBulkDisable() {
    const state = store.getState();
    const confirm = state.ui.bulkConfirm;
    if (!confirm || !Array.isArray(confirm.names) || confirm.names.length === 0 || pendingLocked()) return { ok: false };
    return runBulk(confirm.names, false);
  }
  async function bulkEnableSelected() {
    const state = store.getState();
    if (pendingLocked()) return { ok: false };
    const selected = Array.isArray(state.ui.selected) ? state.ui.selected : [];
    const skills = Array.isArray(state.doc?.skills) ? state.doc.skills : [];
    const byName = new Map(skills.map((skill) => [skill.name, skill]));
    const names = selected.filter((name) => byName.get(name)?.enabled === false);
    if (names.length === 0) return { ok: false };
    return runBulk(names, true);
  }
  async function toggleSkill(skill) {
    const name = skill?.name;
    if (typeof name !== "string" || name === "") return { ok: false };
    const state = store.getState();
    if (pendingLocked() || state.pending["skill:" + name] !== void 0) return { ok: false };
    const before = skill.enabled !== false;
    const want = !before;
    const target = "skill:" + name;
    const outcome = await applyOps([{ kind: OP.SKILL_TOGGLE, name, enabled: want }], { targets: [target], suppressNotice: true, kind: "skill.toggle" });
    if (!outcome.ok) {
      const error = outcome.error;
      if (isUnknownOutcome(error)) {
        await resyncAfterUnknown();
        store.setState({ notice: { key: "error.writeUnknown", tone: "bad", detail: error?.message, retried: false } });
      } else {
        const spec = writeErrorNotice(error);
        store.setState({ notice: { key: spec.key, tone: spec.tone, params: spec.params, detail: error?.detail, detailCode: error?.detailCode, detailParams: error?.detailParams } });
      }
      return outcome;
    }
    const result = (outcome.results ?? [])[0];
    if (result === void 0) {
      store.setState({ notice: { key: "error.writeUnknown", tone: "bad", retried: false } });
      return outcome;
    }
    const detail = typeof result.detail === "string" ? result.detail : void 0;
    const detailCode = typeof result.detailCode === "string" ? result.detailCode : void 0;
    const detailParams = result.detailParams && typeof result.detailParams === "object" ? result.detailParams : void 0;
    if (result.status === "applied") {
      const doc = store.getState().doc;
      const row = (doc?.skills ?? []).find((entry) => entry?.name === name);
      if (want === false && result.ok === false) {
        const provider = row?.shadowedBy ?? row?.provider ?? "?";
        store.setState({ notice: { key: "skills.uneffectiveNotice", tone: "warn", params: { name, provider }, detail, detailCode, detailParams, retried: outcome.retried === true } });
      } else {
        store.setState({ notice: { key: want ? "skills.toggledOn" : "skills.toggledOff", tone: "ok", params: { name }, detail, detailCode, detailParams, retried: outcome.retried === true } });
      }
      const token = nextWriteToken();
      store.setState({
        lastWrite: { token, kind: "skill.toggle", entries: [{ name, enabled: before }], at: Date.now() }
      });
      store.setState((prev) => ({ notice: prev.notice ? { ...prev.notice, undo: { token, labelKey: "skills.undo" } } : prev.notice }));
    } else if (result.status === "unchanged") {
      store.setState({ notice: { key: want ? "skills.toggledOn" : "skills.toggledOff", tone: "ok", params: { name }, detail, detailCode, detailParams, retried: outcome.retried === true } });
    } else {
      store.setState({ notice: { key: "status.refused", tone: "bad", name, detail, detailCode, detailParams } });
    }
    return outcome;
  }
  async function undoLastAction() {
    const state = store.getState();
    const last = state.lastWrite;
    if (!last) return { ok: false };
    if (state.pending["undo"] !== void 0) return { ok: false };
    let ops = [];
    if (last.kind === "skill.toggle") {
      ops = (last.entries ?? []).map((entry) => ({ kind: OP.SKILL_TOGGLE, name: entry.name, enabled: entry.enabled === true }));
    } else if (last.kind === "skill.bulk") {
      const entries = Array.isArray(last.entries) ? last.entries : [];
      const on = entries.filter((entry) => entry.enabled === true).map((entry) => entry.name);
      const off = entries.filter((entry) => entry.enabled === false).map((entry) => entry.name);
      if (on.length > 0) ops.push({ kind: OP.SKILL_BULK, names: on, enabled: true });
      if (off.length > 0) ops.push({ kind: OP.SKILL_BULK, names: off, enabled: false });
    } else if (last.kind === "roots") {
      ops = [{ kind: OP.CONFIG_SET, key: "roots", value: Array.isArray(last.roots) ? last.roots.slice() : [] }];
    }
    if (ops.length === 0) return { ok: false };
    const outcome = await applyOps(ops, { targets: ["undo"], keepLastWrite: true, keepNotice: true, suppressNotice: true, kind: "undo" });
    const results = Array.isArray(outcome.results) ? outcome.results : [];
    const refused = results.find((result) => result?.status === "refused");
    if (outcome.ok && refused === void 0) {
      patchUi({ focusRequest: nextFocus("skn-notice") });
      store.setState({ lastWrite: null, notice: { key: "skills.undone", tone: "ok" } });
      return outcome;
    }
    const error = outcome.error;
    if (outcome.ok === false && isUnknownOutcome(error)) await resyncAfterUnknown();
    const detail = refused?.detail ?? error?.detail ?? error?.message;
    const detailCode = refused?.detailCode ?? error?.detailCode ?? error?.body?.results?.[0]?.detailCode;
    const detailParams = refused?.detailParams ?? error?.detailParams ?? error?.body?.results?.[0]?.detailParams;
    store.setState({
      notice: {
        key: "skills.undoFailed",
        tone: "bad",
        params: { reason: "" },
        detail,
        detailCode,
        detailParams,
        undo: { token: last.token, labelKey: "skills.undo" },
        retried: outcome.retried === true
      }
    });
    return outcome.ok ? { ...outcome, ok: false, refused } : outcome;
  }
  async function setConfig(key, value) {
    const doc = store.getState().doc;
    if (value !== void 0 && doc?.config && JSON.stringify(doc.config[key]) === JSON.stringify(value)) {
      return { ok: true, unchanged: true, results: [] };
    }
    const target = "config:" + key;
    const ops = value === void 0 ? [{ kind: OP.CONFIG_UNSET, key }] : [{ kind: OP.CONFIG_SET, key, value }];
    const outcome = await applyOps(ops, { targets: [target], suppressNotice: true, kind: "config" });
    if (!outcome.ok) {
      const error = outcome.error;
      const spec = writeErrorNotice(error);
      const fieldError = { key: spec.key, params: spec.params, detail: error?.detail, detailCode: error?.detailCode, detailParams: error?.detailParams };
      patchUi({ configErrors: { ...store.getState().ui.configErrors, [key]: fieldError } });
      if (isUnknownOutcome(error)) {
        await resyncAfterUnknown();
        store.setState({ notice: { key: "error.writeUnknown", tone: "bad", detail: error?.message, retried: false } });
      } else {
        store.setState({ notice: noticeFromError(error, "write") });
      }
      return outcome;
    }
    const first = (outcome.results ?? [])[0];
    if (first !== void 0 && first.status === "refused") {
      const fieldError = { key: "status.refused", params: {}, detail: first.detail, detailCode: first.detailCode, detailParams: first.detailParams };
      patchUi({ configErrors: { ...store.getState().ui.configErrors, [key]: fieldError } });
      store.setState({ notice: { key: "error.write", tone: "bad", params: { reason: typeof first.detail === "string" ? first.detail : "" }, detail: first.detail, detailCode: first.detailCode, detailParams: first.detailParams } });
      return { ok: false, outcome, results: outcome.results };
    }
    const nextErrors = { ...store.getState().ui.configErrors };
    delete nextErrors[key];
    patchUi({ configErrors: nextErrors });
    return outcome;
  }
  async function resetConfig(key) {
    if (key === "roots") return { ok: false };
    return setConfig(key, void 0);
  }
  async function setEntryMode(value) {
    return setConfig("entryMode", value);
  }
  function beginRootsDraft() {
    const ui = store.getState().ui;
    if (ui.rootsDraft !== null && typeof ui.rootsDraft === "object") return ui.rootsDraft;
    const current = Array.isArray(store.getState().doc?.config?.roots) ? store.getState().doc.config.roots.slice() : [];
    const draft = { baseline: current.slice(), roots: current.slice(), error: null };
    patchUi({ rootsDraft: draft });
    return draft;
  }
  function setRootsDraft(roots) {
    const ui = store.getState().ui;
    const currentRoots = Array.isArray(store.getState().doc?.config?.roots) ? store.getState().doc.config.roots.slice() : [];
    const base = ui.rootsDraft ?? { baseline: currentRoots.slice(), roots: currentRoots.slice(), error: null };
    const next = { ...base, roots: Array.isArray(roots) ? roots.slice() : [], error: null };
    if (!Array.isArray(base.baseline)) next.baseline = currentRoots.slice();
    patchUi({ rootsDraft: next });
    return next;
  }
  function rootsDraftNow() {
    const st = store.getState();
    const info = rootsDraftState(st.ui, st.doc);
    return { info, draft: st.ui.rootsDraft };
  }
  function addRoot(path) {
    const { info } = rootsDraftNow();
    const errorKey = validateSourcePath(path, info.draftRoots);
    if (errorKey !== void 0) return { ok: false, errorKey };
    setRootsDraft([...info.draftRoots, String(path ?? "").trim()]);
    return { ok: true };
  }
  function removeRoot(target) {
    const { info } = rootsDraftNow();
    const index = typeof target === "number" ? target : info.draftRoots.indexOf(target);
    if (info.draftRoots.length <= 1) return { ok: false, errorKey: "sources.error.last" };
    if (index < 0 || index >= info.draftRoots.length) return { ok: false };
    setRootsDraft(info.draftRoots.filter((_, at) => at !== index));
    return { ok: true };
  }
  function moveRoot2(target, direction) {
    const { info } = rootsDraftNow();
    const index = typeof target === "number" ? target : info.draftRoots.indexOf(target);
    const delta = direction === "up" ? -1 : direction === "down" ? 1 : 0;
    if (delta === 0 || index < 0) return { ok: false };
    const next = moveRoot(info.draftRoots, index, delta);
    if (next === info.draftRoots) return { ok: false };
    setRootsDraft(next);
    return { ok: true };
  }
  function resetRootsDraft() {
    patchUi({ rootsDraft: null });
  }
  function reloadRootsDraft() {
    patchUi({ rootsDraft: null, focusRequest: nextFocus("skn-source-add-input") });
  }
  function keepRootsDraft() {
    const { info, draft } = rootsDraftNow();
    if (!draft) return;
    patchUi({ rootsDraft: { ...draft, baseline: info.currentRoots.slice(), error: draft.error ?? null } });
  }
  async function saveRootsDraft() {
    const st = store.getState();
    const info = rootsDraftState(st.ui, st.doc);
    if (!info.present || !info.dirty || !info.valid) return { ok: false, reason: "invalid" };
    if (st.pending["roots"] !== void 0) return { ok: false };
    const previousRoots = info.currentRoots.slice();
    const nextRoots = info.draftRoots.slice();
    const outcome = await applyOps([{ kind: OP.CONFIG_SET, key: "roots", value: nextRoots }], { targets: ["roots"], suppressNotice: true, kind: "roots" });
    const currentDraft = store.getState().ui.rootsDraft;
    const draftBase = currentDraft ?? { baseline: previousRoots.slice(), roots: nextRoots.slice(), error: null };
    if (!outcome.ok) {
      const error = outcome.error;
      const failure = { key: "sources.saveFailed", params: { reason: "" }, detail: error?.detail ?? error?.message, detailCode: error?.detailCode, detailParams: error?.detailParams, errorKey: error?.kind === "network" ? "error.writeUnknown" : void 0 };
      patchUi({ rootsDraft: { ...draftBase, error: failure }, focusRequest: nextFocus("skn-sources-error") });
      if (isUnknownOutcome(error)) await resyncAfterUnknown();
      return outcome;
    }
    const first = (outcome.results ?? [])[0];
    if (first !== void 0 && first.status === "refused") {
      const failure = { key: "sources.saveFailed", params: { reason: "" }, detail: first.detail, detailCode: first.detailCode, detailParams: first.detailParams };
      patchUi({ rootsDraft: { ...draftBase, error: failure }, focusRequest: nextFocus("skn-sources-error") });
      return { ok: false, outcome, results: outcome.results };
    }
    const token = nextWriteToken();
    patchUi({ rootsDraft: null, configErrors: {}, focusRequest: nextFocus("skn-sources") });
    store.setState({
      lastWrite: { token, kind: "roots", roots: previousRoots, entries: [], at: Date.now() },
      notice: { key: "sources.saved", tone: "ok", undo: { token, labelKey: "skills.undo" } }
    });
    return outcome;
  }
  function openSettings(focus) {
    const ui = store.getState().ui;
    const returnPage = ui.settingsOpen === true && ui.settingsReturnPage !== null ? ui.settingsReturnPage : ui.activePage ?? "skills";
    const patch = {
      settingsOpen: true,
      settingsReturnPage: returnPage,
      settingsFocus: focus ?? null,
      selected: [],
      bulkConfirm: null,
      conflictMovePreview: null,
      conflictFixError: null
    };
    if (focus === void 0 || focus === null) patch.focusRequest = nextFocus("skn-settings-back");
    patchUi(patch);
  }
  function closeSettings() {
    const st = store.getState();
    const info = rootsDraftState(st.ui, st.doc);
    const patch = { settingsOpen: false, settingsFocus: null, focusRequest: nextFocus("skn-settings-trigger") };
    patchUi(patch);
    if (info.present && info.dirty) {
      store.setState({ notice: { key: "sources.draftKept", tone: "warn" }, lastWrite: null });
    }
  }
  function leavingDirtyDraft(st) {
    if (st.ui.settingsOpen !== true) return false;
    const info = rootsDraftState(st.ui, st.doc);
    return info.present && info.dirty;
  }
  function openConflicts(name) {
    const st = store.getState();
    const draftKept = leavingDirtyDraft(st);
    patchUi({
      settingsOpen: false,
      settingsFocus: null,
      activePage: "skills",
      subnav: "conflicts",
      conflictHighlight: typeof name === "string" && name !== "" ? name : null,
      conflictMovePreview: null,
      conflictFixError: null
    });
    if (draftKept) store.setState({ notice: { key: "sources.draftKept", tone: "warn" }, lastWrite: null });
  }
  function openIneffective() {
    const st = store.getState();
    const draftKept = leavingDirtyDraft(st);
    patchUi({
      settingsOpen: false,
      settingsFocus: null,
      activePage: "skills",
      subnav: "skills",
      statusFilter: "ineffective",
      conflictMovePreview: null,
      conflictFixError: null,
      focusRequest: nextFocus("skn-status-ineffective")
    });
    if (draftKept) store.setState({ notice: { key: "sources.draftKept", tone: "warn" }, lastWrite: null });
  }
  function viewConflicts(skillName) {
    patchUi({ activePage: "skills", subnav: "conflicts", conflictHighlight: skillName ?? null, conflictMovePreview: null, conflictFixError: null });
  }
  function adjustRoots() {
    openSettings("roots");
  }
  function adjustPolicy() {
    openSettings("duplicatePolicy");
  }
  function viewConflictMove(root, name) {
    const state = store.getState();
    const doc = state.doc;
    if (doc?.writable === false) return { ok: false, reasonKey: "readOnlyDetail" };
    const conflict = (doc?.conflicts ?? []).find((entry) => entry?.name === name);
    if (!conflict) return { ok: false };
    const config = { ...doc?.config ?? {}, roots: Array.isArray(doc?.config?.roots) ? doc.config.roots : [] };
    const snapshot = conflictQuickFix(conflict, { config, conflicts: doc?.conflicts ?? [], roots: config.roots });
    const loser = snapshot.losers.find((entry) => entry.root === root);
    if (!loser || loser.eligible !== true) return { ok: false, reasonKey: loser?.reasonKey ?? snapshot.reasonKey };
    const preview = {
      name,
      root,
      nextRoots: loser.nextRoots,
      newWinnerPath: loser.newWinnerPath,
      affected: loser.affected,
      openedFromId: "skn-conflict-use-" + safeToken(name) + "-" + safeToken(root)
    };
    patchUi({ conflictMovePreview: preview, conflictFixError: null, focusRequest: nextFocus("skn-conflict-cancel") });
    return { ok: true, preview };
  }
  function cancelConflictMove() {
    const preview = store.getState().ui.conflictMovePreview;
    const id = preview?.openedFromId;
    patchUi({ conflictMovePreview: null, conflictFixError: null, ...id ? { focusRequest: nextFocus(id) } : {} });
  }
  async function confirmConflictMove() {
    const st = store.getState();
    const preview = st.ui.conflictMovePreview;
    if (!preview || pendingLocked() || st.pending["roots"] !== void 0) return { ok: false };
    const doc = st.doc;
    if (doc?.writable === false) return { ok: false, reasonKey: "readOnlyDetail" };
    const conflict = (doc?.conflicts ?? []).find((entry) => entry?.name === preview.name);
    const config = { ...doc?.config ?? {}, roots: Array.isArray(doc?.config?.roots) ? doc.config.roots : [] };
    const snapshot = conflict ? conflictQuickFix(conflict, { config, conflicts: doc?.conflicts ?? [], roots: config.roots }) : void 0;
    const loser = snapshot?.losers.find((entry) => entry.root === preview.root);
    if (!conflict || !loser || loser.eligible !== true) {
      patchUi({ conflictFixError: { name: preview.name, key: "conflicts.externalHint", params: {} }, focusRequest: nextFocus("skn-conflict-error") });
      return { ok: false };
    }
    const previousRoots = config.roots.slice();
    const nextRoots = loser.nextRoots;
    const outcome = await applyOps([{ kind: OP.CONFIG_SET, key: "roots", value: nextRoots }], { targets: ["roots"], suppressNotice: true, kind: "roots" });
    if (!outcome.ok) {
      const error = outcome.error;
      const failure = { name: preview.name, key: "conflicts.error", params: { reason: "" }, detail: error?.detail ?? error?.message, detailCode: error?.detailCode, detailParams: error?.detailParams };
      patchUi({ conflictFixError: failure, focusRequest: nextFocus("skn-conflict-error") });
      if (isUnknownOutcome(error)) await resyncAfterUnknown();
      return outcome;
    }
    const first = (outcome.results ?? [])[0];
    if (first !== void 0 && first.status === "refused") {
      const failure = { name: preview.name, key: "conflicts.error", params: { reason: "" }, detail: first.detail, detailCode: first.detailCode, detailParams: first.detailParams };
      patchUi({ conflictFixError: failure, focusRequest: nextFocus("skn-conflict-error") });
      return { ok: false, outcome, results: outcome.results };
    }
    const token = nextWriteToken();
    const rootLabel = shortRootLabel(preview.root);
    patchUi({ conflictMovePreview: null, conflictFixError: null, focusRequest: nextFocus("skn-notice-undo") });
    store.setState({
      lastWrite: { token, kind: "roots", roots: previousRoots, entries: [], at: Date.now() },
      notice: { key: "conflicts.applied", tone: "ok", params: { root: rootLabel }, undo: { token, labelKey: "skills.undo" } }
    });
    return outcome;
  }
  async function toggleServer(server) {
    const target = "server:" + server.serverName;
    return applyOps([{ kind: OP.MCP_TOGGLE, serverName: server.serverName, enabled: server.enabled === false }], {
      targets: [target],
      noticeTarget: server.serverName
    });
  }
  async function reregisterServer(server) {
    const target = "server:" + server.serverName;
    return applyOps([{ kind: OP.MCP_REREGISTER, serverName: server.serverName }], { targets: [target], noticeTarget: server.serverName });
  }
  async function removeServer(server) {
    const target = "server:" + server.serverName;
    const outcome = await applyOps([{ kind: OP.MCP_REMOVE, serverName: server.serverName }], {
      targets: [target],
      noticeTarget: server.serverName,
      uiBefore: { confirmRemove: null }
    });
    if (outcome.ok) {
      const servers = store.getState().doc?.mcp?.servers ?? [];
      patchUi({ focusRequest: nextFocus(servers.length > 0 ? "skn-mcp-list" : "skn-add-server-trigger") });
    } else {
      patchUi({ focusRequest: nextFocus(serverRemoveId(server.serverName)) });
    }
    return outcome;
  }
  function formErrorFromResult(result) {
    if (result === void 0) return { key: "mcp.error.generic", detail: void 0, detailCode: void 0, detailParams: void 0 };
    return {
      key: "status.refused",
      detail: typeof result.detail === "string" ? result.detail : void 0,
      detailCode: typeof result.detailCode === "string" ? result.detailCode : void 0,
      detailParams: result.detailParams && typeof result.detailParams === "object" ? result.detailParams : void 0,
      target: result.target
    };
  }
  async function addServer(serverName, config, note) {
    const target = "form:add";
    store.setState({ formError: void 0 });
    const outcome = await applyOps([{ kind: OP.MCP_ADD, serverName, config, note, enabled: true }], {
      targets: [target],
      noticeTarget: serverName,
      onResult: (resultOutcome, results) => {
        if (resultOutcome === void 0) return;
        const first = results[0];
        if (first !== void 0 && !isPersistedResult(first)) {
          store.setState({ formError: formErrorFromResult(first) });
        } else if (first !== void 0) {
          patchUi({ addingServer: false, newServerName: "", advancedOpen: false, formError: void 0, focusRequest: nextFocus("skn-add-server-trigger") });
          store.setState({ formError: void 0 });
        }
      }
    });
    if (!outcome.ok) {
      store.setState((prev) => ({
        formError: {
          key: errorNotice(outcome.error, "write").key,
          params: errorNotice(outcome.error, "write").params,
          detail: outcome.error?.detail,
          detailCode: outcome.error?.detailCode,
          detailParams: outcome.error?.detailParams
        }
      }));
    }
    return outcome;
  }
  async function configureServer(server, config, note) {
    const target = "form:edit";
    store.setState({ formError: void 0 });
    const outcome = await applyOps([{ kind: OP.MCP_CONFIGURE, serverName: server.serverName, config, note }], {
      targets: [target],
      noticeTarget: server.serverName,
      onResult: (resultOutcome, results) => {
        if (resultOutcome === void 0) return;
        const first = results[0];
        if (first !== void 0 && !isPersistedResult(first)) {
          store.setState({ formError: formErrorFromResult(first) });
        } else if (first !== void 0) {
          patchUi({ editingServer: null, advancedOpen: false, focusRequest: nextFocus(serverEditId(server.serverName)) });
          store.setState({ formError: void 0 });
        }
      }
    });
    if (!outcome.ok) {
      const spec = errorNotice(outcome.error, "write");
      store.setState({ formError: { key: spec.key, params: spec.params, detail: outcome.error?.detail, detailCode: outcome.error?.detailCode, detailParams: outcome.error?.detailParams } });
    }
    return outcome;
  }
  async function submitImport() {
    const ui = store.getState().ui;
    const target = "form:import";
    store.setState({ formError: void 0 });
    const outcome = await applyOps([{ kind: OP.MCP_IMPORT, json: ui.importText, name: ui.importName.trim(), note: ui.importNote }], {
      targets: [target],
      noticeTarget: ui.importName.trim(),
      onResult: (resultOutcome, results) => {
        if (resultOutcome === void 0) return;
        patchUi({ importReport: results });
        const persisted = results.some((item) => isPersistedResult(item));
        if (persisted) {
          patchUi({ importOpen: false, importText: "", importName: "", importNote: "", advancedOpen: false, importReport: results, focusRequest: nextFocus("skn-import-trigger") });
          store.setState({ formError: void 0 });
        } else {
          const first = results[0];
          store.setState({ formError: formErrorFromResult(first) });
        }
      }
    });
    if (!outcome.ok) {
      const spec = errorNotice(outcome.error, "write");
      store.setState({ formError: { key: spec.key, params: spec.params, detail: outcome.error?.detail, detailCode: outcome.error?.detailCode, detailParams: outcome.error?.detailParams } });
    }
    return outcome;
  }
  function closeImport({ restoreFocus = true } = {}) {
    patchUi({ importOpen: false, importText: "", importName: "", importNote: "", importReport: [], advancedOpen: false, ...restoreFocus ? { focusRequest: nextFocus("skn-import-trigger") } : {} });
    store.setState({ formError: void 0 });
  }
  async function copyValue(text, kind) {
    const ok = await copyText(text);
    store.setState({ notice: { key: ok ? "common.copied" : "common.copyFailed", tone: ok ? "ok" : "bad", ...kind === void 0 ? {} : { name: String(kind) } } });
    return ok;
  }
  function shouldQuietRefresh() {
    const state = store.getState();
    if (state.doc === void 0) return false;
    if (state.refreshing) return false;
    if (Object.keys(state.pending).length > 0) return false;
    const ui = state.ui;
    const openForms = (ui.addingServer ? 1 : 0) + (ui.editingServer ? 1 : 0) + (ui.importOpen ? 1 : 0) + (ui.confirmRemove ? 1 : 0) + (ui.bulkConfirm ? 1 : 0) + (ui.conflictMovePreview ? 1 : 0) + (ui.alertsOpen === true ? 1 : 0) + (ui.filtersOpen === true ? 1 : 0);
    let visible = true;
    try {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") visible = false;
    } catch {
    }
    if (!visible) return false;
    if (openForms > 0) return false;
    return Date.now() - state.lastLoadedAt > 1e4;
  }
  function quietRefresh() {
    if (!shouldQuietRefresh()) return Promise.resolve(void 0);
    return refresh().then((state) => {
      if (state === void 0 && !disposed) store.setState({ stale: true });
      return state;
    });
  }
  function dispose() {
    disposed = true;
    try {
      controller?.abort();
    } catch {
    }
  }
  return {
    load,
    refresh,
    quietRefresh,
    shouldQuietRefresh,
    dispose,
    applyOps,
    toggleSkill,
    setConfig,
    resetConfig,
    setEntryMode,
    toggleServer,
    reregisterServer,
    removeServer,
    addServer,
    configureServer,
    submitImport,
    closeImport,
    setSkillsScope,
    setQuery,
    setStatus,
    setCategory,
    setRoot,
    resetFilters,
    setLimit,
    showMore,
    toggleExpand,
    openAlerts,
    closeAlerts,
    toggleAlerts,
    openFilters,
    closeFilters,
    toggleFilters,
    selectSkill,
    selectAllFiltered,
    clearSelection,
    requestBulkDisable,
    cancelBulkConfirm,
    confirmBulkDisable,
    bulkEnableSelected,
    undoLastAction,
    dismissNotice,
    openSettings,
    closeSettings,
    openConflicts,
    openIneffective,
    viewConflicts,
    adjustRoots,
    adjustPolicy,
    beginRootsDraft,
    setRootsDraft,
    addRoot,
    removeRoot,
    moveRoot: moveRoot2,
    resetRootsDraft,
    saveRootsDraft,
    reloadRootsDraft,
    keepRootsDraft,
    viewConflictMove,
    cancelConflictMove,
    confirmConflictMove,
    copyValue,
    requestFocus,
    cancelRemoveConfirm,
    serverRemoveId,
    serverEditId,
    setUi: patchUi,
    setNotice,
    clearFormError: () => store.setState({ formError: void 0 }),
    hasPending
  };
}

// src/client/runtime.js
function createRuntime({ fetchImpl, onState } = {}) {
  const api = new PanelApi(fetchImpl);
  const store = createStore(createInitialState());
  const actions = createActions({ api, store, onState });
  return {
    api,
    store,
    actions,
    dispose() {
      actions.dispose();
    }
  };
}

// src/client/components/NoticeBar.js
function NoticeBar(props) {
  const { t, notice, lastWrite, pending, actions } = props;
  if (notice === void 0 || notice === null) return null;
  const tone = notice.tone ?? "muted";
  const role = tone === "bad" ? "alert" : "status";
  const undo = notice.undo && lastWrite && notice.undo.token === lastWrite.token ? notice.undo : void 0;
  let params = notice.params && typeof notice.params === "object" ? { ...notice.params } : {};
  if (params.provider === "nearer-layer") params.provider = t("skills.provider.nearerLayer");
  const localized = localizedDetail(t, notice.detailCode, notice.detailParams);
  if (notice.key === "skills.undoFailed" && (typeof params.reason !== "string" || params.reason === "")) {
    params.reason = localized ?? (typeof notice.detail === "string" && notice.detail !== "" ? notice.detail : "");
  }
  let text = t(notice.key, params);
  if (notice.name !== void 0 && params.name === void 0) text = text + " — " + String(notice.name);
  const undoPending = pending !== void 0 && pending["undo"] !== void 0;
  const rawDetail = typeof notice.detail === "string" && notice.detail !== "" ? notice.detail : void 0;
  const isOk = tone === "ok";
  const okDetailKey = notice.key === "status.applied" || notice.key === "status.restartRequired" || notice.key === "status.unchanged";
  const inlineDetail = isOk && okDetailKey && rawDetail !== void 0;
  const showRaw = rawDetail !== void 0 && !isOk;
  const showLocalized = localized !== void 0 && localized !== text;
  return h(
    "div",
    {
      className: "skn_notice skn_noticeBar skn_notice-" + tone,
      id: "skn-notice",
      tabIndex: -1,
      role,
      "data-skn-notice": tone,
      "aria-live": role === "alert" ? "assertive" : "polite"
    },
    h("span", { className: "skn_noticeIcon", "aria-hidden": "true" }, tone === "bad" ? "!" : tone === "warn" ? "⚠" : tone === "ok" ? "✓" : "ℹ"),
    h(
      "span",
      { className: "skn_noticeBody" },
      h("span", { className: "skn_noticeText" }, text),
      showLocalized ? h("span", { className: "skn_muted" }, " " + localized) : null,
      inlineDetail ? h("span", { className: "skn_muted skn_noticeDetail" }, " " + rawDetail) : null,
      notice.retried === true ? h("span", { className: "skn_muted" }, " " + t("status.staleRetry")) : null,
      !showRaw ? null : h(
        "details",
        { className: "skn_noticeTech" },
        h("summary", null, t("skills.notice.tech")),
        h("code", { className: "skn_code" }, rawDetail)
      )
    ),
    undo === void 0 ? null : h("button", {
      type: "button",
      id: "skn-notice-undo",
      className: "skn_linkButton skn_noticeUndo",
      "aria-label": t("skills.undoAria"),
      "aria-disabled": undoPending ? true : void 0,
      onClick: () => {
        if (!undoPending) actions.undoLastAction();
      }
    }, t("skills.undo")),
    h("button", {
      type: "button",
      className: "skn_iconButton skn_noticeClose",
      "aria-label": t("common.dismiss"),
      title: t("common.dismiss"),
      onClick: () => actions.dismissNotice()
    }, "×")
  );
}

// src/client/components/chrome/WorkbenchChrome.js
var import_react4 = __toESM(require("react"), 1);

// src/client/components/chrome/StatusSegmented.js
function skillStatusOptions(t, counts) {
  const options = [
    { value: "all", label: t("skills.filterStatus.all"), count: counts.all },
    { value: "enabled", label: t("skills.filterStatus.enabled"), count: counts.enabled },
    { value: "disabled", label: t("skills.filterStatus.disabled"), count: counts.disabled },
    { value: "ineffective", label: t("skills.filterStatus.ineffective"), count: counts.ineffective, ariaLabel: t("skills.filterStatus.ineffectiveAria") + " " + counts.ineffective }
  ];
  return options.map((option) => ({ ...option, ariaLabel: option.ariaLabel !== void 0 ? option.ariaLabel : option.label + " " + option.count }));
}
function StatusSegmented(props) {
  const { options, value, onChange, ariaLabelGroup, attr, idPrefix, groupAttr } = props;
  let current = 0;
  for (let index = 0; index < options.length; index += 1) {
    if (options[index].value === value) {
      current = index;
      break;
    }
  }
  const onKeyDown = (event, at) => {
    const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"];
    if (keys.indexOf(event.key) === -1) return;
    event.preventDefault?.();
    let next = at;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (at + 1) % options.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (at - 1 + options.length) % options.length;
    else if (event.key === "Home") next = 0;
    else next = options.length - 1;
    const option = options[next];
    onChange(option.value);
    focusElementById(idPrefix + option.value);
  };
  const groupAttrs = { className: "skn_statusGroup", role: "radiogroup", "aria-label": ariaLabelGroup };
  if (groupAttr !== void 0) groupAttrs[groupAttr] = "true";
  return h("div", groupAttrs, ...options.map((option, at) => {
    const attrs = {
      key: option.value,
      type: "button",
      role: "radio",
      id: idPrefix + option.value,
      className: at === current ? "skn_statusChip skn_statusChipActive" : "skn_statusChip",
      "aria-checked": at === current,
      "aria-label": option.ariaLabel,
      tabIndex: at === current ? 0 : -1,
      onClick: () => onChange(option.value),
      onKeyDown: (event) => onKeyDown(event, at)
    };
    if (attr !== void 0) attrs[attr] = option.value;
    return h("button", attrs, option.label + " " + option.count);
  }));
}

// src/client/components/chrome/NavBand.js
function tabLabel(t, page) {
  const label = t(page.labelKey);
  return typeof label === "string" && label !== "" && label !== page.labelKey ? label : String(page.id);
}
function NavBand(props) {
  const { t, surface, pages, currentPage, subnav, settingsOpen, backLabel, settingsDirty, refreshing, actions, statusCounts, statusFilter, conflictCount } = props;
  const refreshButton = h("button", {
    type: "button",
    className: "skn_button skn_buttonSmall skn_refresh",
    "aria-label": t("page.refresh"),
    "aria-busy": refreshing === true ? true : void 0,
    onClick: () => actions.refresh()
  }, refreshing === true ? h("span", { className: "skn_spinner", "aria-hidden": "true" }) : null, h("span", { className: "skn_btnLabel" }, t("page.refresh")));
  const subtitle = h("p", { id: "skn-page-subtitle", className: "skn_srOnly" }, t("page.subtitle"));
  if (settingsOpen === true) {
    return h(
      "div",
      { className: "skn_navBand skn_navBandSettings", "data-skn-nav-band": "true" },
      h("button", {
        type: "button",
        id: "skn-settings-back",
        className: "skn_button skn_buttonSmall skn_backButton",
        "data-skn-settings-back": "true",
        onClick: () => actions.closeSettings()
      }, "← " + backLabel),
      h("h2", { className: "skn_pageTitle skn_chromeTitle" }, t("settings.title")),
      subtitle,
      h("span", { className: "skn_chromeSpacer", "aria-hidden": "true" }),
      h("div", { className: "skn_headActions" }, refreshButton)
    );
  }
  const title = h("h1", { className: surface === "panel" ? "skn_pageTitle skn_chromeTitle" : "skn_srOnly skn_chromeTitleSr" }, t("page.title"));
  const activateTab = (id) => {
    actions.setUi({ activePage: id });
    focusElementById("skn-page-tab-" + id);
  };
  const onTabKeyDown = (event, index) => {
    if (pages.length === 0) return;
    let nextIndex = index;
    if (event.key === "ArrowRight") nextIndex = index + 1 < pages.length ? index + 1 : index;
    else if (event.key === "ArrowLeft") nextIndex = index - 1 >= 0 ? index - 1 : index;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = pages.length - 1;
    else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault?.();
      activateTab(pages[index]?.id);
      return;
    } else return;
    event.preventDefault?.();
    activateTab(pages[nextIndex]?.id);
  };
  const tabs = pages.length > 0 ? h(
    "div",
    { className: "skn_primaryTabs", role: "tablist", "aria-label": t("page.directory"), "data-skn-primary-tabs": "true" },
    ...pages.map((page, index) => h("button", {
      key: page.id,
      type: "button",
      role: "tab",
      id: "skn-page-tab-" + page.id,
      "aria-selected": currentPage === page.id,
      "aria-controls": "skn-page-panel-" + page.id,
      tabIndex: currentPage === page.id ? 0 : -1,
      className: currentPage === page.id ? "skn_primaryTab skn_primaryTabActive" : "skn_primaryTab",
      onClick: () => activateTab(page.id),
      onKeyDown: (event) => onTabKeyDown(event, index)
    }, tabLabel(t, page)))
  ) : null;
  const subnavNode = currentPage === "skills" ? h(
    "nav",
    { className: "skn_subnav skn_chromeSubnav", "aria-label": t("skills.subnav.label"), "data-skn-subnav": subnav === "conflicts" ? "conflicts" : "skills" },
    h("button", {
      type: "button",
      className: subnav !== "conflicts" ? "skn_subnavButton skn_subnavActive" : "skn_subnavButton",
      "aria-current": subnav !== "conflicts" ? "true" : void 0,
      "data-skn-subnav-item": "skills",
      onClick: () => actions.setUi({ subnav: "skills", conflictMovePreview: null, conflictFixError: null })
    }, t("skills.subnav.list")),
    h("button", {
      type: "button",
      className: subnav === "conflicts" ? "skn_subnavButton skn_subnavActive" : "skn_subnavButton",
      "aria-current": subnav === "conflicts" ? "true" : void 0,
      "data-skn-subnav-item": "conflicts",
      onClick: () => actions.setUi({ subnav: "conflicts", conflictMovePreview: null, conflictFixError: null })
    }, t("skills.subnav.conflicts"), conflictCount > 0 ? h("span", { className: "skn_subnavCount", "aria-label": t("conflicts.count", { count: conflictCount }) }, String(conflictCount)) : null)
  ) : null;
  const statusNode = currentPage === "skills" && subnav !== "conflicts" && statusCounts !== void 0 ? h(StatusSegmented, {
    options: skillStatusOptions(t, statusCounts),
    value: statusFilter ?? "all",
    onChange: actions.setStatus,
    ariaLabelGroup: t("skills.filterStatus"),
    attr: "data-skn-status",
    idPrefix: "skn-status-",
    groupAttr: "data-skn-status-group"
  }) : null;
  const settingsLabel = settingsDirty ? t("settings.triggerUnsaved") : t("settings.trigger");
  const settingsButton = h("button", {
    type: "button",
    id: "skn-settings-trigger",
    className: "skn_button skn_buttonSmall skn_settingsTrigger",
    "aria-label": settingsLabel,
    "data-skn-settings-trigger": "true",
    onClick: () => actions.openSettings()
  }, h("span", { className: "skn_btnLabel" }, t("settings.trigger")), settingsDirty ? h("span", { className: "skn_unsavedDot", "aria-hidden": "true" }, "•") : null);
  const divider = (key) => h("span", { key, className: "skn_chromeDivider", "aria-hidden": "true" });
  const children = [title, subtitle];
  if (tabs !== null) {
    if (surface === "panel") children.push(divider("d1"));
    children.push(tabs);
  }
  if (subnavNode !== null) {
    children.push(divider("d2"));
    children.push(subnavNode);
  }
  if (statusNode !== null) children.push(statusNode);
  children.push(h("span", { key: "spacer", className: "skn_chromeSpacer", "aria-hidden": "true" }));
  children.push(h("div", { key: "actions", className: "skn_headActions" }, settingsButton, refreshButton));
  return h("div", { className: "skn_navBand", "data-skn-nav-band": "true" }, ...children);
}

// src/client/components/chrome/SkillsToolBand.js
var import_react3 = __toESM(require("react"), 1);

// src/client/components/chrome/AlertButton.js
function AlertButton(props) {
  const { t, count, open, onToggle } = props;
  if (!(count > 0)) return null;
  return h(
    "button",
    {
      type: "button",
      id: "skn-alert-button",
      className: "skn_alertButton",
      "data-skn-alert-button": "true",
      "aria-haspopup": "menu",
      "aria-expanded": open === true,
      "aria-controls": open === true ? "skn-alerts-popover" : void 0,
      "aria-label": t("alerts.button", { count }),
      onClick: onToggle
    },
    h("span", { className: "skn_alertIcon", "aria-hidden": "true" }, "⚠"),
    h("span", { className: "skn_alertNum" }, String(count))
  );
}

// src/client/components/chrome/FilterButton.js
function FilterButton(props) {
  const { t, activeCount, open, onToggle } = props;
  const label = activeCount > 0 ? t("filters.buttonActive", { count: activeCount }) : t("filters.button");
  return h(
    "button",
    {
      type: "button",
      id: "skn-filters-button",
      className: "skn_filterButton",
      "data-skn-filters-button": "true",
      "aria-label": label,
      "aria-expanded": open === true,
      "aria-controls": open === true ? "skn-filters-panel" : void 0,
      onClick: onToggle
    },
    h("span", { className: "skn_btnLabel" }, t("filters.button")),
    activeCount > 0 ? h("span", { className: "skn_filterBadge", "aria-hidden": "true" }, String(activeCount)) : null
  );
}

// src/client/components/chrome/SkillsToolBand.js
function SkillsToolBand(props) {
  const { t, doc, ui, actions, pending, alertTotal, alertsOpen, filtersOpen } = props;
  const view = props.view ?? deriveSkillsView(doc, ui, t);
  const writable = doc.writable !== false;
  const filteredNames = view.filtered.map((skill) => skill.name);
  const selected = Array.isArray(ui.selected) ? ui.selected : [];
  const selectedSet = new Set(selected);
  const allSelected = filteredNames.length > 0 && filteredNames.every((name) => selectedSet.has(name));
  const someSelected = filteredNames.some((name) => selectedSet.has(name)) && !allSelected;
  const bulkPending = pending !== void 0 && pending["bulk:skills"] !== void 0;
  const undoPending = pending !== void 0 && pending["undo"] !== void 0;
  const lock = bulkPending || undoPending;
  const compactRef = import_react3.default.useRef(void 0);
  import_react3.default.useEffect(() => {
    const el = compactRef.current;
    if (el !== void 0 && el !== null) {
      try {
        el.indeterminate = someSelected;
      } catch {
      }
    }
  }, [someSelected, allSelected]);
  const activeCount = (String(ui.query ?? "").trim() !== "" ? 1 : 0) + ((ui.statusFilter ?? "all") !== "all" ? 1 : 0) + (ui.categoryFilter ? 1 : 0) + (ui.rootFilter ? 1 : 0);
  return h(
    "div",
    { className: "skn_bandItems", "data-skn-band-items": "true" },
    h(AlertButton, { key: "alert", t, count: alertTotal, open: alertsOpen === true, onToggle: () => actions.toggleAlerts() }),
    view.filtering ? h("button", {
      key: "clear",
      type: "button",
      className: "skn_button skn_buttonSmall skn_buttonGhost skn_clearFilters",
      "data-skn-clear-filters": "true",
      "aria-label": t("skills.filters.clear"),
      onClick: () => actions.resetFilters()
    }, t("skills.filters.clear")) : null,
    h("input", {
      key: "search",
      type: "search",
      id: "skn-skills-search",
      className: "skn_input skn_searchInput skn_chromeSearch",
      placeholder: t("skills.searchPlaceholder"),
      "aria-label": t("skills.search"),
      value: ui.query ?? "",
      onChange: (event) => actions.setQuery(event.target.value)
    }),
    h(
      "select",
      {
        key: "category",
        className: "skn_input skn_select skn_chromeSelect",
        "data-skn-filter-category": "true",
        "aria-label": t("skills.filterCategory"),
        value: ui.categoryFilter ?? "",
        onChange: (event) => actions.setCategory(event.target.value)
      },
      h("option", { value: "" }, t("skills.filterCategoryAll")),
      ...view.categoryOptions.map((option) => h("option", {
        key: option.value === "" ? "__uncategorized__" : option.value,
        value: option.value === "" ? "__uncategorized__" : option.value
      }, t("skills.option.count", { label: option.label, count: option.count })))
    ),
    h(
      "select",
      {
        key: "source",
        className: "skn_input skn_select skn_chromeSelect",
        "data-skn-filter-root": "true",
        "aria-label": t("skills.filterRoot"),
        value: ui.rootFilter ?? "",
        onChange: (event) => actions.setRoot(event.target.value)
      },
      h("option", { value: "" }, t("skills.filterRootAll")),
      ...view.sourceOptions.map((option) => h("option", { key: option.value, value: option.value, title: option.title }, t("skills.option.count", { label: option.label, count: option.count })))
    ),
    view.total === 0 ? null : h(
      "label",
      { key: "compact", className: "skn_compactSelectAll", "data-skn-select-all-compact": "true", title: t("skills.selectAll", { count: view.total }) },
      h("input", {
        type: "checkbox",
        className: "skn_selectAll",
        ref: compactRef,
        checked: allSelected,
        "aria-checked": someSelected ? "mixed" : allSelected === true,
        disabled: !writable || filteredNames.length === 0,
        "aria-disabled": lock ? true : void 0,
        "aria-label": t("skills.selectAll", { count: view.total }),
        "data-skn-select-all-compact-input": "true",
        onChange: () => {
          if (writable && !lock) actions.selectAllFiltered(filteredNames);
        }
      }),
      h("span", { className: "skn_checkBox", "aria-hidden": "true" }),
      h("span", null, t("skills.selectAllLabel", { count: view.total }))
    ),
    h(FilterButton, { key: "filters", t, activeCount, open: filtersOpen === true, onToggle: () => actions.toggleFilters() })
  );
}

// src/client/components/chrome/ConflictsToolBand.js
function ConflictsToolBand(props) {
  const { t, doc, ui, actions } = props;
  const conflicts = Array.isArray(doc?.conflicts) ? doc.conflicts : [];
  const filtered = filterConflicts(conflicts, ui.conflictsQuery ?? "");
  return h(
    "div",
    { className: "skn_bandItems", "data-skn-band-items": "true" },
    h("input", {
      type: "search",
      id: "skn-conflicts-search",
      className: "skn_input skn_searchInput skn_chromeSearch",
      placeholder: t("conflicts.search"),
      "aria-label": t("conflicts.search"),
      value: ui.conflictsQuery ?? "",
      onChange: (event) => actions.setUi({ conflictsQuery: event.target.value })
    }),
    h("span", { className: "skn_muted skn_count skn_chromeCount", "data-skn-conflicts-count": "true" }, t("conflicts.total", { count: filtered.length }))
  );
}

// src/client/components/chrome/McpToolBand.js
function McpToolBand(props) {
  const { t, doc, ui, actions } = props;
  const servers = Array.isArray(doc?.mcp?.servers) ? doc.mcp.servers : [];
  const counts = { all: servers.length, connected: 0, problem: 0, disabled: 0 };
  for (const server of servers) {
    const view = serverView(server);
    if (view.disabled) counts.disabled += 1;
    if (view.connected) counts.connected += 1;
    if (view.failed || view.disconnected || view.noTools || view.connecting) counts.problem += 1;
  }
  const options = [
    ["all", "mcp.filter.all"],
    ["connected", "mcp.filter.connected"],
    ["problem", "mcp.filter.problem"],
    ["disabled", "mcp.filter.disabled"]
  ].map(([value, key]) => {
    const label = t(key);
    return { value, label, count: counts[value], ariaLabel: label + " " + counts[value] };
  });
  return h(
    "div",
    { className: "skn_bandItems", "data-skn-band-items": "true" },
    h("input", {
      type: "search",
      id: "skn-mcp-search",
      className: "skn_input skn_searchInput skn_chromeSearch",
      placeholder: t("mcp.searchPlaceholder"),
      "aria-label": t("mcp.search"),
      value: ui.mcpQuery ?? "",
      onChange: (event) => actions.setUi({ mcpQuery: event.target.value })
    }),
    h(StatusSegmented, {
      t,
      options,
      value: ui.mcpFilter ?? "all",
      onChange: (value) => actions.setUi({ mcpFilter: value }),
      ariaLabelGroup: t("mcp.filter.status"),
      attr: "data-skn-mcp-status",
      idPrefix: "skn-mcp-status-",
      groupAttr: "data-skn-mcp-status-group"
    }),
    h("span", { className: "skn_muted skn_count skn_chromeCount", "data-skn-mcp-count": "true" }, t("mcp.count", { count: servers.length }))
  );
}

// src/client/components/chrome/ToolBand.js
function ToolBand(props) {
  const { context } = props;
  if (context === "skills") return h("div", { className: "skn_toolBand skn_toolBandSkills", "data-skn-tool-band": "skills" }, h(SkillsToolBand, props));
  if (context === "conflicts") return h("div", { className: "skn_toolBand skn_toolBandConflicts", "data-skn-tool-band": "conflicts" }, h(ConflictsToolBand, props));
  if (context === "mcp") return h("div", { className: "skn_toolBand skn_toolBandMcp", "data-skn-tool-band": "mcp" }, h(McpToolBand, props));
  return null;
}

// src/client/components/chrome/AlertsPopover.js
function AlertsPopover(props) {
  const { t, items, actions } = props;
  const count = items.length;
  const select = (item) => {
    if (item.target === "health") actions.openSettings("health");
    else if (item.target === "roots") actions.openSettings("roots");
    else if (item.target === "ineffective") actions.openIneffective();
    actions.setUi({ alertsOpen: false });
  };
  const currentIndex = () => {
    try {
      const active = typeof document !== "undefined" ? document.activeElement : void 0;
      if (active && typeof active.id === "string" && active.id.indexOf("skn-alert-item-") === 0) {
        const at = Number(active.id.slice("skn-alert-item-".length));
        if (Number.isFinite(at) && at >= 0 && at < count) return at;
      }
    } catch {
    }
    return 0;
  };
  const onKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault?.();
      event.stopPropagation?.();
      actions.closeAlerts();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault?.();
      focusElementById("skn-alert-item-" + (currentIndex() + 1) % count);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault?.();
      focusElementById("skn-alert-item-" + (currentIndex() - 1 + count) % count);
      return;
    }
    if (event.key === "Home") {
      event.preventDefault?.();
      focusElementById("skn-alert-item-0");
      return;
    }
    if (event.key === "End") {
      event.preventDefault?.();
      focusElementById("skn-alert-item-" + (count - 1));
    }
  };
  return h("div", {
    id: "skn-alerts-popover",
    className: "skn_popover",
    role: "menu",
    "aria-label": t("alerts.menu"),
    "data-skn-alerts-popover": "true",
    onKeyDown
  }, ...items.map((item, index) => h("button", {
    key: item.kind + ":" + index,
    type: "button",
    role: "menuitem",
    id: "skn-alert-item-" + index,
    className: "skn_popoverItem",
    "data-skn-alert-item": item.kind,
    onClick: () => select(item)
  }, h("span", { className: "skn_alertIcon", "aria-hidden": "true" }, "⚠"), h("span", null, t(item.key, item.params)))));
}

// src/client/components/chrome/FiltersPanel.js
function FiltersPanel(props) {
  const { t, doc, ui, actions } = props;
  const view = props.view ?? deriveSkillsView(doc, ui, t);
  const onKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault?.();
      event.stopPropagation?.();
      actions.closeFilters();
    }
  };
  return h(
    "div",
    {
      id: "skn-filters-panel",
      className: "skn_filtersPanel",
      role: "region",
      "aria-label": t("filters.panel"),
      "data-skn-filters-panel": "true",
      onKeyDown
    },
    h(
      "div",
      { className: "skn_filtersField" },
      h("label", { className: "skn_filtersLabel", htmlFor: "skn-filters-panel-category" }, t("skills.filterCategory")),
      h(
        "select",
        {
          id: "skn-filters-panel-category",
          className: "skn_input skn_select",
          "data-skn-filters-category": "true",
          "aria-label": t("skills.filterCategory"),
          value: ui.categoryFilter ?? "",
          onChange: (event) => actions.setCategory(event.target.value)
        },
        h("option", { value: "" }, t("skills.filterCategoryAll")),
        ...view.categoryOptions.map((option) => h("option", { key: option.value === "" ? "__uncategorized__" : option.value, value: option.value === "" ? "__uncategorized__" : option.value }, t("skills.option.count", { label: option.label, count: option.count })))
      )
    ),
    h(
      "div",
      { className: "skn_filtersField" },
      h("label", { className: "skn_filtersLabel", htmlFor: "skn-filters-panel-root" }, t("skills.filterRoot")),
      h(
        "select",
        {
          id: "skn-filters-panel-root",
          className: "skn_input skn_select",
          "data-skn-filters-root": "true",
          "aria-label": t("skills.filterRoot"),
          value: ui.rootFilter ?? "",
          onChange: (event) => actions.setRoot(event.target.value)
        },
        h("option", { value: "" }, t("skills.filterRootAll")),
        ...view.sourceOptions.map((option) => h("option", { key: option.value, value: option.value, title: option.title }, t("skills.option.count", { label: option.label, count: option.count })))
      )
    ),
    h(
      "div",
      { className: "skn_filtersActions" },
      view.filtering ? h("button", { type: "button", className: "skn_button skn_buttonSmall skn_buttonGhost", "data-skn-filters-clear": "true", "aria-label": t("skills.filters.clear"), onClick: () => {
        actions.resetFilters();
        actions.requestFocus("skn-filters-done");
      } }, t("skills.filters.clear")) : null,
      h("button", { type: "button", id: "skn-filters-done", className: "skn_button skn_buttonSmall skn_buttonPrimary", onClick: () => actions.closeFilters() }, t("filters.done"))
    )
  );
}

// src/client/components/chrome/WorkbenchChrome.js
function WorkbenchChrome(props) {
  const { t, doc, ui, actions, pending, surface, pages, currentPage, subnav, settingsOpen, backLabel, settingsDirty, refreshing } = props;
  const providedView = props.view;
  const context = settingsOpen === true ? "settings" : currentPage === "mcp" ? "mcp" : currentPage === "skills" ? subnav === "conflicts" ? "conflicts" : "skills" : "other";
  const alertItems = context === "skills" ? skillAlertItems(doc) : [];
  const alertTotal = alertItems.reduce((sum, item) => sum + (item.count ?? 1), 0);
  const alertsOpen = context === "skills" && ui.alertsOpen === true && alertTotal > 0;
  const filtersOpen = context === "skills" && ui.filtersOpen === true;
  import_react4.default.useEffect(() => {
    if (typeof document === "undefined" || typeof document.addEventListener !== "function") return void 0;
    if (!alertsOpen && !filtersOpen) return void 0;
    const onDown = (event) => {
      const target = event && event.target;
      if (!target || typeof target.closest !== "function") return;
      if (alertsOpen && !target.closest("[data-skn-alerts-popover]") && !target.closest("[data-skn-alert-button]")) actions.closeAlerts(false);
      if (filtersOpen && !target.closest("[data-skn-filters-panel]") && !target.closest("[data-skn-filters-button]")) actions.closeFilters(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => {
      try {
        document.removeEventListener("mousedown", onDown);
      } catch {
      }
    };
  }, [alertsOpen, filtersOpen]);
  import_react4.default.useEffect(() => {
    if (typeof document === "undefined" || typeof document.addEventListener !== "function") return void 0;
    if (!filtersOpen) return void 0;
    const onKey = (event) => {
      if (!event || event.key !== "Escape" || event.defaultPrevented) return;
      actions.closeFilters();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      try {
        document.removeEventListener("keydown", onKey);
      } catch {
      }
    };
  }, [filtersOpen]);
  const view = context === "skills" ? providedView ?? deriveSkillsView(doc, ui, t) : void 0;
  const statusCounts = view?.counts;
  const conflictCount = Array.isArray(doc?.conflicts) ? doc.conflicts.length : 0;
  return h(
    "header",
    { className: "skn_chrome skn_chrome-" + context, "data-skn-chrome": "true" },
    h(NavBand, { t, surface, pages, currentPage, subnav, settingsOpen, backLabel, settingsDirty, refreshing, actions, statusCounts, statusFilter: ui.statusFilter, conflictCount }),
    context !== "settings" && context !== "other" ? h(ToolBand, { t, doc, ui, actions, pending, context, alertItems, alertTotal, alertsOpen, filtersOpen, view }) : null,
    alertsOpen ? h(AlertsPopover, { t, items: alertItems, actions }) : null,
    context === "skills" && filtersOpen ? h(FiltersPanel, { t, doc, ui, actions, view }) : null
  );
}

// src/client/components/skills/SkillsListView.js
var import_react5 = __toESM(require("react"), 1);

// src/client/components/atoms.js
function Badge(props) {
  const tone = props.tone ?? "muted";
  return h("span", { className: cx("skn_badge", tone === "info" ? "skn_badge-info" : "skn_badge-" + tone), title: props.title }, props.children);
}
function Switch(props) {
  return h(
    "span",
    {
      className: cx("skn_switch", props.busy ? "skn_isBusy" : void 0),
      "aria-busy": props.busy === true ? true : void 0,
      title: props.title
    },
    h("input", {
      type: "checkbox",
      role: "switch",
      className: "skn_switchInput",
      checked: props.checked === true,
      disabled: props.disabled === true,
      "aria-label": props.label,
      "aria-checked": props.checked === true,
      "aria-busy": props.busy === true ? true : void 0,
      "aria-disabled": props.busy === true ? true : void 0,
      id: props.id,
      "data-skn-switch": props.switchName,
      onChange: props.onChange
    }),
    h("span", { className: "skn_switchTrack", "aria-hidden": "true" }, h("span", { className: "skn_switchThumb" }))
  );
}
function CopyButton(props) {
  return h("button", {
    type: "button",
    className: cx("skn_iconButton", props.className),
    "aria-label": props.label,
    title: props.label,
    onClick: (event) => {
      try {
        event?.stopPropagation?.();
      } catch {
      }
      if (props.actions && typeof props.actions.copyValue === "function") props.actions.copyValue(props.text, props.label);
    }
  }, h("span", { "aria-hidden": "true" }, "⧉"));
}
function EmptyState(props) {
  return h(
    "div",
    { className: cx("skn_empty", props.className) },
    props.icon === void 0 ? null : h("span", { className: "skn_emptyIcon", "aria-hidden": "true" }, props.icon),
    h("p", { className: "skn_emptyTitle" }, props.title),
    props.hint === void 0 ? null : h("p", { className: "skn_hint" }, props.hint),
    props.children === void 0 ? null : h("div", { className: "skn_emptyActions" }, props.children)
  );
}
function Spinner() {
  return h("span", { className: "skn_spinner", "aria-hidden": "true" });
}
function Skeleton(props) {
  return h(
    "div",
    { className: "skn_skeleton", "aria-hidden": "true", "data-skn-skeleton": props.rows ?? "4" },
    h("div", { className: "skn_skeletonBar skn_skeletonWide" }),
    h("div", { className: "skn_skeletonBar" }),
    h("div", { className: "skn_skeletonBlock" }),
    h("div", { className: "skn_skeletonBlock" }),
    h("div", { className: "skn_skeletonBlock" })
  );
}

// src/client/components/skills/HighlightText.js
function HighlightText(props) {
  const terms = (Array.isArray(props.terms) ? props.terms : []).filter((term) => String(term).length >= 2);
  const segments = highlightSegments(props.text, terms);
  if (segments.length === 0) return null;
  if (segments.length === 1 && segments[0].mark !== true) return segments[0].text;
  return segments.map((segment, index) => segment.mark === true ? h("mark", { key: "m" + index, className: "skn_mark" }, segment.text) : segment.text);
}

// src/client/components/skills/SkillsListView.js
function StatusBadge(props) {
  const { t, skill } = props;
  const state = skillState(skill);
  const tone = state === "enabled" ? "ok" : state === "ineffective" ? "warn" : "off";
  return h(Badge, { tone }, t(skillStateLabelKey(skill)));
}
function SkillRow(props) {
  const { t, skill, state, conflict, expanded, selected, pendingSkill, bulkPending, writable, actions, conflictNames, tokens } = props;
  const name = skill.name;
  const suffix = safeToken(name);
  const selectDisabled = !writable;
  const toggleLabel = t(toggleLabelKey(skill), { name });
  const rowDisabled = bulkPending;
  return h(
    "tr",
    {
      className: selected ? "skn_skillRow skn_skillRowSelected" : "skn_skillRow",
      "data-skn-skill": name,
      "data-skn-skill-state": state,
      "data-skn-skill-selected": selected ? "true" : void 0
    },
    h(
      "td",
      { className: "skn_colCheck" },
      h(
        "label",
        { className: "skn_checkHit" },
        h("input", {
          type: "checkbox",
          className: "skn_rowCheck",
          checked: selected === true,
          disabled: selectDisabled,
          "aria-disabled": rowDisabled ? true : void 0,
          "aria-label": t("skills.selectRow", { name }),
          "data-skn-row-select": name,
          onChange: (event) => {
            if (!rowDisabled && writable) actions.selectSkill(name, event.target.checked);
          }
        }),
        h("span", { className: "skn_checkBox", "aria-hidden": "true" })
      )
    ),
    h(
      "th",
      { scope: "row", className: "skn_colSkill" },
      h(
        "div",
        { className: "skn_skillMain" },
        h(
          "div",
          { className: "skn_skillNameLine" },
          h("button", {
            type: "button",
            id: "skn-skill-toggle-" + suffix,
            className: "skn_skillNameButton",
            "data-skn-skill-toggle": name,
            "aria-expanded": expanded === true,
            "aria-controls": expanded === true ? "skn-skill-detail-" + suffix : void 0,
            onClick: () => actions.toggleExpand(name)
          }, h("span", { className: "skn_skillName" }, h(HighlightText, { text: name, terms: tokens }))),
          conflictNames.has(name) ? h("span", { className: "skn_badge skn_badge-warn skn_conflictChip" }, t("skills.state.conflict")) : null,
          h("span", { className: "skn_rowInlineStatus" }, h(StatusBadge, { t, skill }))
        ),
        h("p", { className: "skn_rowDesc" }, h(HighlightText, { text: skill.description ?? "", terms: tokens })),
        h("span", { className: "skn_rowInlineSource skn_muted" }, sourceLabel(skill.root, t) + (skill.category ? " · " + skill.category : ""))
      )
    ),
    h("td", { className: "skn_colStatus" }, h(StatusBadge, { t, skill })),
    h(
      "td",
      { className: "skn_colSource" },
      h("span", { className: "skn_sourceShort", title: skill.root || void 0 }, sourceLabel(skill.root, t)),
      h("span", { className: "skn_muted skn_categoryLabel" }, skill.category && skill.category !== "" ? skill.category : t("skills.uncategorised"))
    ),
    h(
      "td",
      { className: "skn_colToggle" },
      h(Switch, {
        id: "skn-skill-switch-" + suffix,
        switchName: name,
        checked: skill.enabled !== false,
        disabled: !writable,
        busy: pendingSkill === true || rowDisabled,
        label: toggleLabel,
        title: toggleLabel,
        onChange: () => {
          if (writable && !pendingSkill && !rowDisabled) actions.toggleSkill(skill);
        }
      })
    )
  );
}
function SkillsListView(props) {
  const { t, doc, ui, actions, pending } = props;
  const view = props.view ?? deriveSkillsView(doc, ui, t);
  const writable = doc.writable !== false;
  const selected = Array.isArray(ui.selected) ? ui.selected : [];
  const selectedSet = new Set(selected);
  const byName = new Map((doc.skills ?? []).map((skill) => [skill.name, skill]));
  const selectedSkills = selected.map((name) => byName.get(name)).filter(Boolean);
  const conflictByName = new Map((doc.conflicts ?? []).map((conflict) => [conflict.name, conflict]));
  const bulkPending = pending["bulk:skills"] !== void 0;
  const undoPending = pending["undo"] !== void 0;
  const lock = bulkPending || undoPending;
  const filteredNames = view.filtered.map((skill) => skill.name);
  const allSelected = filteredNames.length > 0 && filteredNames.every((name) => selectedSet.has(name));
  const someSelected = filteredNames.some((name) => selectedSet.has(name)) && !allSelected;
  const selectAllRef = import_react5.default.useRef(void 0);
  import_react5.default.useEffect(() => {
    const el = selectAllRef.current;
    if (el !== void 0 && el !== null) {
      try {
        el.indeterminate = someSelected;
      } catch {
      }
    }
  }, [someSelected, allSelected]);
  const bulkConfirm = ui.bulkConfirm;
  const confirmNames = bulkConfirm && Array.isArray(bulkConfirm.names) ? bulkConfirm.names : [];
  const confirmCount = confirmNames.length;
  const skippedCount = Math.max(0, selected.length - confirmCount);
  const enableCount = selectedSkills.filter((skill) => skill.enabled === false).length;
  const disableCount = selectedSkills.filter((skill) => skill.enabled !== false).length;
  const emptyTitle = view.total === 0 ? String(ui.query ?? "").trim() !== "" ? t("empty.search", { query: ui.query }) : view.filtering ? t("empty.filter") : t("empty.skills") : void 0;
  const emptyHint = view.filtering ? t("empty.searchHint") : t("empty.skillsHint");
  const bulkBar = selected.length === 0 ? null : bulkConfirm ? h(
    "div",
    {
      className: "skn_bulkBar skn_bulkConfirm",
      role: "region",
      "aria-label": t("bulk.region"),
      "data-skn-bulk": "true",
      "data-skn-confirm": "true",
      "aria-busy": bulkPending ? true : void 0,
      onKeyDown: (event) => {
        if (event.key === "Escape") {
          event.preventDefault?.();
          event.stopPropagation?.();
          if (!bulkPending) actions.cancelBulkConfirm();
        }
      }
    },
    h("p", { className: "skn_bulkTitle" }, t("bulk.confirm.title", { count: confirmCount })),
    skippedCount > 0 ? h("p", { className: "skn_hint" }, t("bulk.confirm.skip", { count: skippedCount })) : null,
    h("p", { className: "skn_hint" }, t("bulk.confirm.note")),
    h(
      "div",
      { className: "skn_inlineActions" },
      h("button", {
        type: "button",
        id: "skn-bulk-confirm",
        className: "skn_button skn_buttonSmall skn_buttonPrimary",
        "data-skn-bulk-confirm": "true",
        "aria-disabled": bulkPending ? true : void 0,
        onClick: () => {
          if (!bulkPending) actions.confirmBulkDisable();
        }
      }, t("bulk.confirm.confirm", { count: confirmCount })),
      h("button", {
        type: "button",
        id: "skn-bulk-cancel",
        className: "skn_button skn_buttonSmall",
        "data-skn-bulk-cancel": "true",
        onClick: () => {
          if (!bulkPending) actions.cancelBulkConfirm();
        }
      }, t("bulk.cancel"))
    )
  ) : h(
    "div",
    {
      className: "skn_bulkBar",
      role: "region",
      "aria-label": t("bulk.region"),
      "data-skn-bulk": "true",
      "aria-busy": bulkPending ? true : void 0
    },
    h("span", { className: "skn_bulkCount", "aria-live": "polite" }, t("bulk.selectedScope", { selected: selected.length, total: view.total })),
    h(
      "div",
      { className: "skn_inlineActions" },
      h("button", {
        type: "button",
        className: "skn_button skn_buttonSmall",
        "data-skn-bulk-enable": "true",
        "aria-disabled": !writable || bulkPending || enableCount === 0 ? true : void 0,
        onClick: () => {
          if (writable && !bulkPending && enableCount > 0) actions.bulkEnableSelected();
        }
      }, t("bulk.enable", { count: enableCount })),
      h("button", {
        type: "button",
        id: "skn-bulk-disable",
        className: "skn_button skn_buttonSmall skn_buttonDanger",
        "data-skn-bulk-disable": "true",
        "aria-disabled": !writable || bulkPending || disableCount === 0 ? true : void 0,
        onClick: () => {
          if (writable && !bulkPending && disableCount > 0) actions.requestBulkDisable();
        }
      }, t("bulk.disable", { count: disableCount })),
      h("button", {
        type: "button",
        className: "skn_button skn_buttonSmall skn_buttonGhost",
        "data-skn-bulk-clear": "true",
        "aria-disabled": bulkPending ? true : void 0,
        onClick: () => {
          if (!bulkPending) actions.clearSelection();
        }
      }, t("bulk.clear"))
    )
  );
  const table = view.total === 0 ? null : h(
    "table",
    { className: "skn_skillTable", id: "skn-skills-table", "data-skn-skills-table": "true" },
    h("caption", { className: "skn_srOnly" }, t("skills.table.caption", { total: view.total, shown: view.shown })),
    h(
      "thead",
      null,
      h(
        "tr",
        null,
        h(
          "th",
          { scope: "col", className: "skn_colCheck" },
          h(
            "label",
            { className: "skn_checkHit skn_checkHitHead" },
            h("input", {
              type: "checkbox",
              className: "skn_selectAll",
              ref: selectAllRef,
              checked: allSelected,
              "aria-checked": someSelected ? "mixed" : allSelected === true,
              disabled: !writable || filteredNames.length === 0,
              "aria-disabled": lock ? true : void 0,
              "aria-label": t("skills.selectAll", { count: view.total }),
              "data-skn-select-all": "true",
              onChange: () => {
                if (writable && !lock) actions.selectAllFiltered(filteredNames);
              }
            }),
            h("span", { className: "skn_checkBox", "aria-hidden": "true" })
          )
        ),
        h("th", { scope: "col", className: "skn_colSkill" }, t("skills.table.skill")),
        h("th", { scope: "col", className: "skn_colStatus" }, t("skills.table.status")),
        h("th", { scope: "col", className: "skn_colSource" }, t("skills.table.source")),
        h("th", { scope: "col", className: "skn_colToggle" }, t("skills.table.toggle"))
      )
    ),
    h(
      "tbody",
      null,
      ...view.items.flatMap((skill) => {
        const state = skillState(skill);
        const expanded = ui.expanded?.[skill.name] === true;
        const pendingSkill = pending["skill:" + skill.name] !== void 0;
        const row = h(SkillRow, {
          key: skill.name,
          t,
          skill,
          state,
          conflict: conflictByName.get(skill.name),
          expanded,
          selected: selectedSet.has(skill.name),
          pendingSkill,
          bulkPending: lock,
          writable,
          actions,
          conflictNames: view.conflictNames,
          tokens: view.tokens
        });
        if (!expanded) return [row];
        const detailNode = h(
          "tr",
          { key: skill.name + "-detail", className: "skn_detailRow", id: "skn-skill-detail-" + safeToken(skill.name), "data-skn-skill-detail": skill.name },
          h(
            "td",
            { colSpan: 5 },
            h(
              "div",
              { className: "skn_detailGrid" },
              h(
                "dl",
                { className: "skn_detailFacts" },
                h(
                  "div",
                  { className: "skn_detailField skn_detailFieldWide" },
                  h("dt", null, t("skills.field.path")),
                  h(
                    "dd",
                    { className: "skn_detailPath" },
                    h("code", { className: "skn_code" }, skill.path || "—"),
                    skill.path ? h(CopyButton, { label: t("skills.copyPath", { name: skill.name }), text: skill.path, actions }) : null,
                    h("button", { type: "button", className: "skn_linkButton", "aria-label": t("skills.copyName", { name: skill.name }), onClick: () => actions.copyValue(skill.name, t("skills.copyName", { name: skill.name })) }, t("skills.copyNameAction"))
                  )
                ),
                h("div", { className: "skn_detailField" }, h("dt", null, t("skills.field.root")), h("dd", null, h("code", { className: "skn_code" }, skill.root || t("skills.source.builtin")))),
                h("div", { className: "skn_detailField" }, h("dt", null, t("skills.field.category")), h("dd", null, skill.category && skill.category !== "" ? skill.category : t("skills.uncategorised"))),
                h("div", { className: "skn_detailField" }, h("dt", null, t("skills.detail.advanced")), h("dd", null, t("skills.field.provider") + ": " + (skill.provider || "—") + " · " + t("skills.field.rank") + ": " + String(skill.rank ?? "—"))),
                h("div", { className: "skn_detailField" }, h("dt", null, t("skills.field.model")), h("dd", null, skill.modelInvocable === true ? t("common.yes") : t("common.no"))),
                h("div", { className: "skn_detailField" }, h("dt", null, t("skills.field.user")), h("dd", null, skill.userInvocable === true ? t("common.yes") : t("common.no")))
              ),
              state === "ineffective" ? h("p", { className: "skn_hint skn_detailExplain" }, t("skills.state.ineffectiveExplain", { provider: (skill.shadowedBy ?? skill.provider) === "nearer-layer" ? t("skills.provider.nearerLayer") : skill.shadowedBy ?? skill.provider ?? "?" })) : null,
              conflictByName.has(skill.name) ? h(
                "div",
                { className: "skn_detailConflict" },
                h("p", { className: "skn_hint" }, t("skills.detail.conflict", { count: 1 + (conflictByName.get(skill.name)?.losers ?? []).length })),
                h("button", { type: "button", className: "skn_linkButton", onClick: () => actions.viewConflicts(skill.name) }, t("skills.viewConflicts"))
              ) : null
            )
          )
        );
        return [row, detailNode];
      })
    )
  );
  const footer = view.total === 0 ? null : h(
    "div",
    { className: "skn_listFooter", "data-skn-list-footer": "true" },
    view.total > 50 || String(ui.query ?? "").trim() !== "" ? h("span", { className: "skn_muted" }, t("skills.footer.showing", { shown: view.shown, total: view.total })) : null,
    view.hasMore ? h("button", {
      type: "button",
      className: "skn_button skn_buttonSmall",
      "data-skn-show-more": "true",
      "aria-controls": "skn-skills-table",
      onClick: () => actions.showMore()
    }, t("skills.showMore", { count: view.remaining })) : null
  );
  const empty = view.total === 0 ? h(EmptyState, {
    title: emptyTitle,
    hint: emptyHint
  }, view.filtering ? h("button", { type: "button", className: "skn_button skn_buttonSmall", "data-skn-clear-filters": "true", "aria-label": t("skills.filters.clear"), onClick: () => actions.resetFilters() }, t("skills.filters.clear")) : null) : null;
  return h(
    "div",
    { className: "skn_listView", "data-skn-list-view": "true" },
    view.searchBroadHint ? h("p", { className: "skn_hint", "data-skn-search-broad": "true" }, t("skills.searchBroad", { count: view.total })) : null,
    bulkBar,
    empty,
    table,
    footer
  );
}

// src/client/components/conflicts/ConflictsView.js
function candidateRow(props) {
  const { t, conflict, candidate, role, actions, fix, preview, onUse, writable } = props;
  const root = typeof candidate?.root === "string" ? candidate.root : candidate?.root?.path ?? "";
  const label = role === "winner" ? t("conflicts.winner") : t("conflicts.loser");
  const rootLabel = root === "" ? t("skills.source.builtin") : root.split("/").filter(Boolean).slice(-2).join("/") || root;
  return h(
    "div",
    { className: "skn_conflictCandidate", "data-skn-conflict-row": role },
    h("span", { className: role === "winner" ? "skn_badge skn_badge-ok" : "skn_badge skn_badge-muted" }, label),
    h("span", { className: "skn_muted skn_conflictRoot", title: root || void 0 }, rootLabel),
    h("code", { className: "skn_code skn_conflictPath" }, candidate?.path || "—"),
    h(CopyButton, { label: t("skills.copyPath", { name: conflict.name }), text: candidate?.path, actions }),
    role === "loser" && writable !== false && fix !== void 0 && fix.eligible === true ? h("button", {
      type: "button",
      id: "skn-conflict-use-" + safeToken(conflict.name) + "-" + safeToken(root),
      className: "skn_button skn_buttonSmall",
      "data-skn-conflict-use": "true",
      "data-skn-conflict-use-root": root,
      "aria-expanded": preview === true,
      onClick: onUse
    }, t("conflicts.useThis")) : null
  );
}
function ConflictsView(props) {
  const { t, doc, ui, actions, pending } = props;
  const conflicts = Array.isArray(doc?.conflicts) ? doc.conflicts : [];
  const roots = Array.isArray(doc?.config?.roots) ? doc.config.roots : [];
  const config = { ...doc?.config ?? {}, roots, providerName: doc?.config?.providerName };
  const query = ui.conflictsQuery ?? "";
  const filtered = filterConflicts(conflicts, query);
  const preview = ui.conflictMovePreview ?? null;
  const fixError = ui.conflictFixError ?? null;
  const movePending = pending["roots"] !== void 0;
  if (conflicts.length === 0) {
    return h(
      "div",
      { className: "skn_conflictsView", "data-skn-conflicts-view": "true" },
      h(EmptyState, { title: t("empty.conflicts"), hint: t("conflicts.emptyHint") })
    );
  }
  const writable = doc?.writable !== false;
  const cards = filtered.map((conflict) => {
    const policy = policyView(conflict, { config });
    const fix = conflictQuickFix(conflict, { config, conflicts, roots });
    const highlighted = ui.conflictHighlight === conflict.name;
    const isPreview = preview !== null && preview.name === conflict.name;
    const previewLoser = isPreview ? fix.losers.find((entry) => entry.root === preview.root) : void 0;
    const previewRootLabel = isPreview ? preview.root.split("/").filter(Boolean).slice(-2).join("/") || preview.root : "";
    const error = fixError !== null && fixError.name === conflict.name ? fixError : null;
    const errorReason = error === null ? void 0 : error.key === "conflicts.error" ? t("conflicts.error", { reason: localizedDetail(t, error.detailCode, error.detailParams) ?? (typeof error.detail === "string" && error.detail !== "" ? error.detail : t("mcp.error.generic")) }) : t(error.key ?? "conflicts.externalHint", error.params ?? {});
    const reasonKey = fix.eligible === true ? void 0 : fix.reasonKey ?? (conflict.resolvable === false ? "conflicts.unresolvableHint" : policy.error ? "conflicts.errorPolicyHint" : "conflicts.externalHint");
    const showPolicyError = policy.error;
    const badge = fix.eligible === true ? { tone: "ok", key: "conflicts.resolvable" } : fix.reasonKey === "conflicts.errorPolicyHint" ? { tone: "muted", key: "conflicts.needsPolicy" } : { tone: "muted", key: "conflicts.unresolvable" };
    return h(
      "li",
      {
        key: conflict.name,
        className: highlighted ? "skn_conflictCard skn_conflictHighlight" : "skn_conflictCard",
        "data-skn-conflict": conflict.name,
        "data-skn-conflict-highlight": highlighted ? "true" : void 0
      },
      h(
        "div",
        { className: "skn_conflictHead" },
        h("strong", { className: "skn_conflictName" }, conflict.name),
        h(Badge, { tone: badge.tone }, t(badge.key)),
        h("button", { type: "button", className: "skn_linkButton skn_conflictSettingsLink", onClick: () => actions.openSettings("duplicatePolicy") }, t("conflicts.openSettings"))
      ),
      h("p", { className: "skn_muted" }, t("conflicts.policy", { policy: t(policy.policyKey) })),
      showPolicyError ? h("p", { className: "skn_hint skn_warnText" }, t("conflicts.errorPolicyHint")) : null,
      showPolicyError ? h("button", { type: "button", className: "skn_linkButton", onClick: () => actions.openSettings("duplicatePolicy") }, t("conflicts.action.policy")) : null,
      h(
        "div",
        { className: "skn_conflictCandidates" },
        candidateRow({ t, conflict, candidate: conflict.winner, role: "winner", actions, writable }),
        ...(Array.isArray(conflict.losers) ? conflict.losers : []).map((loser, index) => {
          const loserRoot = typeof loser?.root === "string" ? loser.root : loser?.root?.path ?? "";
          const fixEntry = fix.losers.find((entry) => entry.root === loserRoot);
          return h(
            "div",
            { key: "l" + index, className: "skn_conflictCandidateWrap" },
            candidateRow({
              t,
              conflict,
              candidate: loser,
              role: "loser",
              actions,
              writable,
              fix: fixEntry,
              preview: isPreview && preview.root === loserRoot,
              onUse: () => {
                if (movePending) return;
                actions.viewConflictMove(loserRoot, conflict.name);
              }
            })
          );
        })
      ),
      h("p", { className: "skn_hint" }, t(policy.explainKey)),
      writable === false ? h("p", { className: "skn_hint skn_warnText" }, t("readOnlyDetail")) : null,
      reasonKey !== void 0 && !showPolicyError ? h("p", { className: "skn_hint" }, t(reasonKey)) : null,
      isPreview ? h(
        "div",
        { className: "skn_conflictPreview", "data-skn-conflict-preview": "true", onKeyDown: (event) => {
          if (event.key === "Escape") {
            event.preventDefault?.();
            event.stopPropagation?.();
            if (!movePending) actions.cancelConflictMove();
          }
        } },
        h("h4", { className: "skn_sectionTitle" }, t("conflicts.preview.title", { root: previewRootLabel })),
        h("p", { className: "skn_hint" }, t("conflicts.preview.move", { root: previewRootLabel, index: roots.indexOf(preview.root) + 1 })),
        h("p", { className: "skn_hint" }, t("conflicts.preview.winner", { path: preview.newWinnerPath })),
        Array.isArray(preview.affected) && preview.affected.length > 0 ? h("p", { className: "skn_hint" }, t("conflicts.preview.others", { count: preview.affected.length, names: preview.affected.join("、") })) : h("p", { className: "skn_hint" }, t("conflicts.preview.noOthers")),
        h("p", { className: "skn_hint" }, t("conflicts.preview.note")),
        error === null ? null : h(
          "div",
          { className: "skn_formError", id: "skn-conflict-error", role: "alert", tabIndex: -1, "data-skn-conflict-error": "true" },
          h("p", { className: "skn_invalid" }, errorReason),
          typeof error.detail === "string" && error.detail !== "" ? h("details", { className: "skn_noticeTech" }, h("summary", null, t("skills.notice.tech")), h("code", { className: "skn_code" }, error.detail)) : null
        ),
        h(
          "div",
          { className: "skn_inlineActions" },
          h("button", {
            type: "button",
            id: "skn-conflict-confirm",
            className: "skn_button skn_buttonSmall skn_buttonPrimary",
            "data-skn-conflict-confirm": "true",
            "aria-disabled": movePending || writable === false ? true : void 0,
            "aria-busy": movePending ? true : void 0,
            onClick: () => {
              if (!movePending && writable !== false && previewLoser !== void 0) actions.confirmConflictMove();
            }
          }, t("conflicts.confirmMove")),
          h("button", {
            type: "button",
            id: "skn-conflict-cancel",
            className: "skn_button skn_buttonSmall",
            "data-skn-conflict-cancel": "true",
            onClick: () => {
              if (!movePending) actions.cancelConflictMove();
            }
          }, t("conflicts.cancel"))
        )
      ) : null
    );
  });
  return h(
    "div",
    { className: "skn_conflictsView", "data-skn-conflicts-view": "true" },
    filtered.length === 0 ? h(
      EmptyState,
      { title: t("conflicts.emptySearch"), hint: t("empty.searchHint") },
      h("button", { type: "button", className: "skn_button skn_buttonSmall", "data-skn-clear-search": "true", onClick: () => actions.setUi({ conflictsQuery: "" }) }, t("conflicts.clearSearch"))
    ) : h("ul", { className: "skn_conflictList", "data-skn-conflicts-list": "true" }, ...cards)
  );
}

// src/client/components/skills/SkillsView.js
function SkillsView(props) {
  const { t, doc, ui, actions, pending } = props;
  const subnav = ui.subnav === "conflicts" ? "conflicts" : "skills";
  return h(
    "div",
    { className: "skn_skillsView", "data-skn-skills-view": "true" },
    subnav === "conflicts" ? h(ConflictsView, { t, doc, ui, actions, pending }) : h(SkillsListView, { t, doc, ui, actions, pending, view: props.view })
  );
}

// src/client/components/settings/SettingsView.js
var import_react6 = __toESM(require("react"), 1);
function healthErrorText(t, entry) {
  switch (entry.kind) {
    case "skipped-skill":
      return t("health.unreadable", { path: entry.path ?? "" });
    case "root-problem":
      return t("health.rootProblem", { path: entry.path ?? "" });
    case "catalog":
      return t("health.catalog");
    case "mcp-inventory":
      return t("health.mcp");
    case "more":
      return t("health.more", { count: entry.count ?? 0 });
    default:
      return t("health.unknown");
  }
}
function HealthPanel(props) {
  const { t, doc, actions } = props;
  const health = buildHealthSummary(doc);
  const errors = health.discoveryErrors;
  const missing = health.missingRoots;
  const clean = errors.length === 0 && missing.length === 0 && health.conflicts === 0 && health.ineffective === 0;
  return h(
    "section",
    { className: "skn_settingsSection", id: "skn-health-panel", "data-skn-health-panel": "true", tabIndex: -1 },
    h("h3", { className: "skn_settingsTitle" }, t("settings.health")),
    clean ? h("p", { className: "skn_hint" }, t("health.ok")) : null,
    missing.length > 0 ? h(
      "ul",
      { className: "skn_healthIssues" },
      ...missing.map((path) => h(
        "li",
        { key: "m:" + path, className: "skn_healthIssue" },
        h("p", { className: "skn_invalid" }, t("health.rootMissing", { path })),
        h(
          "div",
          { className: "skn_inlineActions" },
          h("button", { type: "button", className: "skn_linkButton", onClick: () => actions.requestFocus("skn-source-add-input") }, t("health.editSources")),
          h(CopyButton, { label: t("health.copyPath"), text: path, actions })
        )
      ))
    ) : null,
    errors.length > 0 ? h(
      "ul",
      { className: "skn_healthIssues" },
      ...errors.map((entry, index) => h(
        "li",
        { key: "e:" + index, className: "skn_healthIssue", "data-skn-health-error": entry.kind },
        h("p", { className: entry.kind === "unknown" ? "skn_invalid" : "skn_muted" }, healthErrorText(t, entry)),
        entry.detail !== void 0 && entry.detail !== "" ? h("p", { className: "skn_hint" }, entry.detail) : null,
        h(
          "div",
          { className: "skn_inlineActions" },
          entry.path !== void 0 && entry.path !== "" ? h(CopyButton, { label: t("health.copyPath"), text: entry.path, actions }) : null,
          h(
            "details",
            { className: "skn_noticeTech" },
            h("summary", null, t("health.raw")),
            h("code", { className: "skn_code" }, entry.raw)
          )
        )
      ))
    ) : null,
    health.conflicts > 0 || health.ineffective > 0 ? h(
      "div",
      { className: "skn_inlineActions" },
      health.conflicts > 0 ? h("button", { type: "button", className: "skn_linkButton", onClick: () => actions.openConflicts(null) }, t("health.viewConflicts", { count: health.conflicts })) : null,
      health.ineffective > 0 ? h("button", { type: "button", className: "skn_linkButton", onClick: () => actions.openIneffective() }, t("health.viewIneffective", { count: health.ineffective })) : null
    ) : null
  );
}
function SourcesEditor(props) {
  const { t, doc, ui, pending, actions } = props;
  const info = rootsDraftState(ui, doc);
  const statusMap = rootsStatusMap(doc);
  const [addValue, setAddValue] = import_react6.default.useState("");
  const [addError, setAddError] = import_react6.default.useState(void 0);
  const saving = pending["roots"] !== void 0;
  const writable = doc.writable !== false;
  const draft = ui.rootsDraft ?? null;
  const errorByIndex = /* @__PURE__ */ new Map();
  for (const error of info.errors) if (error.index >= 0) errorByIndex.set(error.index, error.key);
  const saveError = draft?.error ?? null;
  const showSaveBar = info.dirty || saving || saveError !== null;
  const saveErrorReason = () => {
    if (saveError === null) return "";
    const localized = localizedDetail(t, saveError.detailCode, saveError.detailParams);
    if (localized !== void 0) return localized;
    if (saveError.errorKey !== void 0) return t(saveError.errorKey);
    if (typeof saveError.detail === "string" && saveError.detail !== "") return saveError.detail;
    return t("mcp.error.generic");
  };
  const onAdd = () => {
    if (!writable) return;
    const result = actions.addRoot(addValue);
    if (result?.ok === false) {
      setAddError(result.errorKey ?? "sources.error.absolute");
      return;
    }
    setAddError(void 0);
    setAddValue("");
  };
  return h(
    "section",
    { className: "skn_settingsSection", id: "skn-sources", "data-skn-sources": "true", tabIndex: -1 },
    h("h3", { className: "skn_settingsTitle" }, t("settings.sources")),
    h("p", { className: "skn_hint" }, t("sources.hint")),
    h(
      "ol",
      { className: "skn_sourceList" },
      ...info.draftRoots.map((path, index) => {
        const health = statusMap.get(path);
        const rowError = errorByIndex.get(index);
        return h(
          "li",
          { key: path + ":" + index, className: "skn_sourceRow", "data-skn-source-row": "true", "data-skn-source-path": path, id: "skn-source-row-" + index, tabIndex: -1 },
          h("span", { className: "skn_sourceIndex", "aria-hidden": "true" }, String(index + 1)),
          h(
            "div",
            { className: "skn_sourceMain" },
            h("code", { className: "skn_code skn_sourcePath" }, path),
            h("span", { className: rowError !== void 0 ? "skn_invalid" : "skn_muted" }, rowError !== void 0 ? t(rowError) : health === void 0 ? t("sources.pending") : health.exists ? t("sources.status", { count: health.skillCount }) : t("sources.missing"))
          ),
          h(
            "div",
            { className: "skn_inlineActions skn_sourceActions" },
            h("button", {
              type: "button",
              id: "skn-source-up-" + index,
              className: "skn_button skn_buttonSmall skn_buttonGhost",
              "data-skn-source-up": "true",
              "aria-label": t("sources.moveUp", { path }),
              "aria-disabled": index === 0 || saving || !writable ? true : void 0,
              onClick: () => {
                if (index > 0 && !saving && writable) {
                  actions.moveRoot(index, "up");
                  actions.requestFocus("skn-source-up-" + (index - 1));
                }
              }
            }, "↑"),
            h("button", {
              type: "button",
              id: "skn-source-down-" + index,
              className: "skn_button skn_buttonSmall skn_buttonGhost",
              "data-skn-source-down": "true",
              "aria-label": t("sources.moveDown", { path }),
              "aria-disabled": index === info.draftRoots.length - 1 || saving || !writable ? true : void 0,
              onClick: () => {
                if (index < info.draftRoots.length - 1 && !saving && writable) {
                  actions.moveRoot(index, "down");
                  actions.requestFocus("skn-source-down-" + (index + 1));
                }
              }
            }, "↓"),
            h("button", {
              type: "button",
              id: "skn-source-remove-" + index,
              className: "skn_button skn_buttonSmall skn_buttonDanger",
              "data-skn-source-remove": "true",
              "aria-label": t("sources.remove", { path }),
              "aria-disabled": info.draftRoots.length <= 1 || saving || !writable ? true : void 0,
              onClick: () => {
                if (info.draftRoots.length <= 1 || saving || !writable) return;
                const result = actions.removeRoot(index);
                if (result?.ok === false) return;
                const remaining = info.draftRoots.length - 1;
                const nextFocus = remaining > 0 ? "skn-source-remove-" + Math.min(index, remaining - 1) : "skn-source-add-input";
                actions.requestFocus(nextFocus);
              }
            }, t("sources.removeShort"))
          )
        );
      })
    ),
    h(
      "div",
      { className: "skn_sourceAdd" },
      h("input", {
        type: "text",
        id: "skn-source-add-input",
        className: addError !== void 0 ? "skn_input skn_inputInvalid" : "skn_input",
        placeholder: t("sources.addPlaceholder"),
        "aria-label": t("sources.addLabel"),
        "aria-invalid": addError !== void 0 ? true : void 0,
        disabled: writable === false,
        value: addValue,
        onChange: (event) => {
          setAddValue(event.target.value);
          if (addError !== void 0) setAddError(void 0);
        },
        onKeyDown: (event) => {
          if (event.key === "Enter") {
            event.preventDefault?.();
            if (!saving && writable) onAdd();
          }
        }
      }),
      h("button", {
        type: "button",
        id: "skn-source-add-button",
        className: "skn_button skn_buttonSmall",
        "data-skn-source-add": "true",
        "aria-disabled": saving || !writable ? true : void 0,
        onClick: () => {
          if (!saving && writable) onAdd();
        }
      }, t("sources.add"))
    ),
    addError !== void 0 ? h("p", { className: "skn_invalid", role: "alert", "data-skn-source-add-error": "true" }, t(addError)) : null,
    info.serverChanged ? h(
      "div",
      { className: "skn_banner skn_bannerWarn skn_serverChanged", "data-skn-sources-server-changed": "true" },
      h("span", null, t("sources.serverChanged")),
      h(
        "div",
        { className: "skn_inlineActions" },
        h("button", { type: "button", className: "skn_button skn_buttonSmall", "data-skn-sources-reload": "true", "aria-disabled": saving ? true : void 0, onClick: () => {
          if (!saving) actions.reloadRootsDraft();
        } }, t("sources.reload")),
        h("button", { type: "button", className: "skn_button skn_buttonSmall", "data-skn-sources-keep": "true", "aria-disabled": saving ? true : void 0, onClick: () => {
          if (!saving) actions.keepRootsDraft();
        } }, t("sources.keepMine"))
      )
    ) : null,
    showSaveBar ? h(
      "div",
      { className: "skn_sourcesSaveBar" },
      saveError === null ? null : h(
        "div",
        { className: "skn_formError", id: "skn-sources-error", role: "alert", tabIndex: -1, "data-skn-sources-error": "true" },
        h("p", { className: "skn_invalid" }, t("sources.saveFailed", { reason: saveErrorReason() })),
        typeof saveError.detail === "string" && saveError.detail !== "" ? h("details", { className: "skn_noticeTech" }, h("summary", null, t("skills.notice.tech")), h("code", { className: "skn_code" }, saveError.detail)) : null
      ),
      h(
        "div",
        { className: "skn_inlineActions skn_sourcesSaveRow" },
        h("span", { className: "skn_muted" }, t("sources.unsaved")),
        h("button", {
          type: "button",
          id: "skn-sources-save",
          className: "skn_button skn_buttonSmall skn_buttonPrimary",
          "data-skn-sources-save": "true",
          "aria-busy": saving ? true : void 0,
          "aria-disabled": !writable || !info.dirty || !info.valid || saving ? true : void 0,
          onClick: () => {
            if (writable && info.dirty && info.valid && !saving) actions.saveRootsDraft();
          }
        }, saving ? t("sources.saving") : t("sources.save")),
        h("button", {
          type: "button",
          id: "skn-sources-cancel",
          className: "skn_button skn_buttonSmall",
          "data-skn-sources-cancel": "true",
          "aria-disabled": saving ? true : void 0,
          onClick: () => {
            if (!saving) actions.resetRootsDraft();
          }
        }, t("sources.cancel"))
      )
    ) : null
  );
}
function FieldRow(props) {
  const { t, spec, current, pending, fieldError, writable, actions } = props;
  const base = "skill-mcp-panel-page-" + spec.key;
  const [draft, setDraft] = import_react6.default.useState(void 0);
  const [localError, setLocalError] = import_react6.default.useState(void 0);
  const isDraftKind = spec.kind === "number" || spec.kind === "text";
  const shown = isDraftKind ? draft === void 0 ? String(current ?? "") : draft : String(current ?? "");
  const busy = pending !== void 0;
  const error = localError !== void 0 ? { local: true, key: localError.errorKey, params: localError.params } : fieldError !== void 0 ? fieldError : void 0;
  const errorText = error === void 0 ? void 0 : error.local === true ? t(error.key, error.params ?? {}) : t("config.fieldFailed") + ": " + (localizedDetail(t, error.detailCode, error.detailParams) ?? (typeof error.detail === "string" && error.detail !== "" ? error.detail : t(error.key ?? "mcp.error.generic", error.params ?? {})));
  const commit = async (raw) => {
    const result = validateConfigValue(spec, raw);
    if (result.ok !== true) {
      setLocalError({ errorKey: result.errorKey, params: result.params ?? {} });
      return;
    }
    setLocalError(void 0);
    if (JSON.stringify(result.value) === JSON.stringify(current)) {
      setDraft(void 0);
      return;
    }
    const outcome = await actions.setConfig(spec.key, result.value);
    if (outcome?.ok === true) setDraft(void 0);
  };
  let control;
  if (spec.kind === "boolean") {
    control = h(
      "label",
      { className: "skn_checkRow", htmlFor: base },
      h("input", {
        id: base,
        className: "skn_checkbox",
        type: "checkbox",
        checked: current === true,
        disabled: writable === false,
        "aria-disabled": busy ? true : void 0,
        "aria-busy": busy ? true : void 0,
        onChange: (event) => {
          if (!busy && writable !== false && event.target.checked !== (current === true)) actions.setConfig(spec.key, event.target.checked);
        }
      }),
      h("span", { className: "skn_checkText" }, t(spec.labelKey))
    );
  } else if (spec.kind === "select") {
    control = h("select", {
      id: base,
      className: "skn_input skn_select",
      value: String(current ?? ""),
      disabled: writable === false,
      "aria-disabled": busy ? true : void 0,
      "aria-busy": busy ? true : void 0,
      onChange: (event) => {
        if (!busy && writable !== false && event.target.value !== String(current ?? "")) actions.setConfig(spec.key, event.target.value);
      }
    }, ...(spec.options ?? []).map(([value, labelKey]) => h("option", { key: value, value }, t(labelKey))));
  } else if (spec.kind === "number") {
    control = h("input", {
      id: base,
      className: error !== void 0 ? "skn_input skn_inputInvalid" : "skn_input",
      type: "number",
      value: shown,
      min: spec.min,
      max: spec.max,
      disabled: writable === false,
      "aria-invalid": error !== void 0 ? true : void 0,
      "aria-busy": busy ? true : void 0,
      "aria-disabled": busy ? true : void 0,
      onChange: (event) => {
        setDraft(event.target.value);
        if (localError !== void 0) setLocalError(void 0);
      },
      onBlur: (event) => {
        if (!busy) commit(event.target.value);
      },
      onKeyDown: (event) => {
        if (event.key === "Enter") {
          event.preventDefault?.();
          if (!busy) commit(event.currentTarget.value);
        }
        if (event.key === "Escape") {
          setDraft(void 0);
          setLocalError(void 0);
        }
      }
    });
  } else {
    control = h("input", {
      id: base,
      className: error !== void 0 ? "skn_input skn_inputInvalid" : "skn_input",
      type: "text",
      value: shown,
      disabled: writable === false,
      "aria-invalid": error !== void 0 ? true : void 0,
      "aria-busy": busy ? true : void 0,
      "aria-disabled": busy ? true : void 0,
      onChange: (event) => {
        setDraft(event.target.value);
        if (localError !== void 0) setLocalError(void 0);
      },
      onBlur: (event) => {
        if (!busy) commit(event.target.value);
      },
      onKeyDown: (event) => {
        if (event.key === "Enter") {
          event.preventDefault?.();
          if (!busy) commit(event.currentTarget.value);
        }
        if (event.key === "Escape") {
          setDraft(void 0);
          setLocalError(void 0);
        }
      }
    });
  }
  return h(
    "div",
    { className: spec.kind === "boolean" ? "skn_configRow skn_configRowBoolean" : "skn_configRow", "data-skn-field": spec.key, "data-skn-kind": spec.kind },
    h(
      "div",
      { className: "skn_configHead" },
      spec.kind === "boolean" ? null : h("label", { className: "skn_configLabel", htmlFor: base }, t(spec.labelKey)),
      busy ? h("span", { className: "skn_muted skn_fieldStatus", role: "status" }, h(Spinner), t("config.fieldSaving")) : null,
      spec.resettable ? h("button", {
        type: "button",
        className: "skn_reset",
        "data-skn-reset": spec.key,
        disabled: writable === false || busy,
        onClick: () => {
          if (busy || writable === false) return;
          setDraft(void 0);
          setLocalError(void 0);
          actions.resetConfig(spec.key);
        }
      }, t("config.reset")) : null
    ),
    control,
    spec.kind === "boolean" ? null : h("p", { className: "skn_hint", id: base + "-hint" }, t(spec.hintKey)),
    errorText === void 0 ? null : h("p", { className: "skn_invalid", id: base + "-error", role: "alert" }, errorText)
  );
}
function EntryModeField(props) {
  const { t, value, pending, error, writable, actions } = props;
  const busy = pending !== void 0;
  const current = value === "settings" ? "settings" : "sidebar";
  const option = (optionValue, labelKey) => h(
    "label",
    { className: "skn_entryOption", htmlFor: "skill-mcp-panel-entry-mode-" + optionValue },
    h("input", {
      type: "radio",
      id: "skill-mcp-panel-entry-mode-" + optionValue,
      name: "skill-mcp-panel-entry-mode",
      value: optionValue,
      checked: current === optionValue,
      disabled: writable === false,
      "aria-disabled": busy ? true : void 0,
      "aria-busy": busy ? true : void 0,
      "data-skn-entry-option": optionValue,
      onChange: () => {
        if (!busy && writable !== false && current !== optionValue) actions.setEntryMode(optionValue);
      }
    }),
    h("span", null, t(labelKey))
  );
  return h(
    "div",
    { className: "skn_settingsSection", id: "skill-mcp-panel-entry-mode", role: "radiogroup", "aria-label": t("entryMode.label"), "data-skn-entry-mode": "true" },
    h("h3", { className: "skn_settingsTitle" }, t("settings.entry")),
    h("div", { className: "skn_entryOptions" }, option("sidebar", "entryMode.sidebar"), option("settings", "entryMode.settings")),
    h("p", { className: "skn_hint" }, t("entryMode.hint")),
    busy ? h("p", { className: "skn_muted", role: "status" }, h(Spinner), t("config.fieldSaving")) : null,
    error === void 0 ? null : h("p", { className: "skn_invalid", role: "alert" }, t("config.fieldFailed") + ": " + (localizedDetail(t, error.detailCode, error.detailParams) ?? (typeof error.detail === "string" ? error.detail : t(error.key ?? "mcp.error.generic", error.params ?? {}))))
  );
}
function SettingsView(props) {
  const { t, doc, ui, actions, pending } = props;
  import_react6.default.useEffect(() => {
    if (!ui.settingsFocus) return;
    const map = { health: "skn-health-panel", roots: "skn-source-add-input", duplicatePolicy: "skill-mcp-panel-page-duplicatePolicy", entry: "skill-mcp-panel-entry-mode" };
    const id = map[ui.settingsFocus];
    if (!id) return;
    try {
      if (typeof document === "undefined" || typeof document.getElementById !== "function") return;
      const node = document.getElementById(id);
      if (node && typeof node.scrollIntoView === "function") node.scrollIntoView({ block: "nearest" });
      if (node && typeof node.focus === "function") node.focus();
    } catch {
    }
  }, [ui.settingsFocus]);
  const config = doc.config ?? {};
  const writable = doc.writable !== false;
  const configErrors = ui.configErrors ?? {};
  const renderField = (spec) => h(FieldRow, {
    key: spec.key,
    t,
    spec,
    current: config[spec.key],
    pending: pending["config:" + spec.key],
    fieldError: configErrors[spec.key],
    writable,
    actions
  });
  return h(
    "div",
    { className: "skn_settingsView", "data-skn-settings": "true" },
    h(HealthPanel, { t, doc, actions }),
    h(SourcesEditor, { t, doc, ui, pending, actions }),
    h(
      "section",
      { className: "skn_settingsSection" },
      h("h3", { className: "skn_settingsTitle" }, t("settings.discovery")),
      ...fieldsForGroup("rules").map(renderField)
    ),
    h(
      "section",
      { className: "skn_settingsSection" },
      h("h3", { className: "skn_settingsTitle" }, t("settings.conflicts")),
      ...fieldsForGroup("conflicts").map(renderField),
      (doc.conflicts ?? []).length > 0 ? h("button", { type: "button", className: "skn_linkButton", onClick: () => actions.openConflicts(null) }, t("health.viewConflicts", { count: (doc.conflicts ?? []).length })) : null
    ),
    h(EntryModeField, {
      t,
      value: config.entryMode,
      pending: pending["config:entryMode"],
      error: configErrors.entryMode,
      writable,
      actions
    }),
    h(
      "details",
      { className: "skn_settingsSection skn_advancedSettings", "data-skn-advanced": "true" },
      h("summary", { className: "skn_settingsTitle" }, t("settings.advanced")),
      h("p", { className: "skn_hint" }, t("settings.advancedHint")),
      ...fieldsForGroup("advanced").map(renderField)
    )
  );
}

// src/client/components/McpImportForm.js
var import_react7 = __toESM(require("react"), 1);
function McpImportForm(props) {
  const { t, ui, actions, busy, error } = props;
  const errorRef = import_react7.default.useRef(void 0);
  import_react7.default.useEffect(() => {
    if (error && errorRef.current && typeof errorRef.current.focus === "function") errorRef.current.focus();
  }, [error]);
  const text = ui.importText;
  const name = ui.importName;
  const missingName = text.trim() !== "" && name.trim() === "";
  const problem = name.trim() === "" ? void 0 : nameProblem(name);
  const ready = !busy && text.trim() !== "" && nameProblem(name) === void 0;
  const errorText = () => {
    if (!error) return null;
    const title = typeof error.key === "string" ? t(error.key, error.params ?? {}) : t("mcp.error.generic");
    const localizedShown = localizedDetail(t, error.detailCode, error.detailParams);
    return h(
      "div",
      { className: "skn_formError", role: "alert", tabIndex: -1, ref: errorRef },
      h("p", { className: "skn_formErrorTitle" }, title),
      localizedShown === void 0 ? null : h("p", { className: "skn_invalid" }, localizedShown),
      typeof error.detail === "string" && error.detail !== "" ? h("code", { className: "skn_code skn_formErrorDetail" }, error.detail) : null
    );
  };
  return h(
    "div",
    { className: "skn_mcpForm", "data-skn-form": "import" },
    errorText(),
    h("label", { className: "skn_configLabel", htmlFor: "skill-mcp-panel-mcp-import-json" }, t("mcp.import.title")),
    h("textarea", {
      id: "skill-mcp-panel-mcp-import-json",
      className: "skn_input skn_textarea",
      rows: 8,
      value: text,
      disabled: busy === true,
      spellCheck: false,
      placeholder: t("mcp.import.placeholder"),
      autoFocus: true,
      "aria-describedby": "skill-mcp-panel-mcp-import-hint",
      onChange: (event) => actions.setUi({ importText: event.target.value })
    }),
    h(
      "div",
      { className: "skn_importFields" },
      h(
        "label",
        { className: "skn_importField" },
        h("span", { className: "skn_hint" }, t("mcp.field.serverName")),
        h("input", {
          id: "skill-mcp-panel-mcp-import-name",
          className: cx("skn_input", missingName || problem !== void 0 ? "skn_inputInvalid" : void 0),
          type: "text",
          value: name,
          disabled: busy === true,
          placeholder: t("mcp.field.serverName"),
          "aria-label": t("mcp.field.serverName"),
          "aria-invalid": missingName || problem !== void 0 ? true : void 0,
          onChange: (event) => actions.setUi({ importName: event.target.value })
        }),
        missingName ? h("p", { className: "skn_invalid" }, t("mcp.import.nameRequired")) : null,
        problem !== void 0 && !missingName ? h("p", { className: "skn_invalid" }, t(problem)) : null
      ),
      h(
        "label",
        { className: "skn_importField" },
        h("span", { className: "skn_hint" }, t("mcp.field.note")),
        h("input", {
          id: "skill-mcp-panel-mcp-import-note",
          className: "skn_input",
          type: "text",
          value: ui.importNote,
          disabled: busy === true,
          "aria-label": t("mcp.field.note"),
          onChange: (event) => actions.setUi({ importNote: event.target.value })
        })
      )
    ),
    h("p", { className: "skn_hint", id: "skill-mcp-panel-mcp-import-hint" }, t("mcp.import.hint")),
    h(
      "div",
      { className: "skn_formActions" },
      h("button", { type: "button", className: "skn_button skn_buttonPrimary skn_buttonSmall", "data-skn-submit": "true", disabled: !ready, onClick: () => actions.submitImport() }, t("mcp.import.submit")),
      h("button", { type: "button", className: "skn_button skn_buttonSmall", disabled: busy === true, onClick: () => actions.closeImport() }, t("mcp.cancel"))
    )
  );
}

// src/client/components/McpServerForm.js
var import_react8 = __toESM(require("react"), 1);
var TRANSPORTS = ["stdio", "streamable-http"];
function McpServerForm(props) {
  const { t, initial, busy, submitLabel, onSubmit, onCancel, canSubmit, error } = props;
  const initialConfig = initial?.config ?? {};
  const [transport, setTransport] = import_react8.default.useState(String(initialConfig.transport ?? "stdio"));
  const [command, setCommand] = import_react8.default.useState(String(initialConfig.command ?? ""));
  const [args, setArgs] = import_react8.default.useState(Array.isArray(initialConfig.args) ? initialConfig.args.join("\n") : String(initialConfig.args ?? ""));
  const [url, setUrl] = import_react8.default.useState(String(initialConfig.url ?? ""));
  const [cwd, setCwd] = import_react8.default.useState(String(initialConfig.cwd ?? ""));
  const [envText, setEnvText] = import_react8.default.useState(dictToLines(initialConfig.env, "="));
  const [headerText, setHeaderText] = import_react8.default.useState(dictToLines(initialConfig.headers, ":"));
  const [note, setNote] = import_react8.default.useState(String(initial?.note ?? ""));
  const [timeoutText, setTimeoutText] = import_react8.default.useState(initialConfig.toolCallTimeoutMs === void 0 ? "" : String(initialConfig.toolCallTimeoutMs));
  const [failOnStartup, setFailOnStartup] = import_react8.default.useState(initialConfig.failOnStartupError === true);
  const [advanced, setAdvanced] = import_react8.default.useState(false);
  const [touched, setTouched] = import_react8.default.useState({});
  const [submitted, setSubmitted] = import_react8.default.useState(false);
  const errorRef = import_react8.default.useRef(void 0);
  import_react8.default.useEffect(() => {
    if (error && errorRef.current && typeof errorRef.current.focus === "function") errorRef.current.focus();
  }, [error]);
  const idBase = "skill-mcp-panel-mcp-" + (initial?.serverName ?? "new");
  const isStdio = transport === "stdio";
  const timeoutProblem = timeoutText.trim() === "" ? void 0 : /^[0-9]+$/.test(timeoutText.trim()) && Number(timeoutText) > 0 ? void 0 : "mcp.timeoutInvalid";
  const urlIssue = isStdio ? void 0 : urlProblem(url);
  const commandIssue = isStdio && command.trim() === "" ? "config.error.required" : void 0;
  const localInvalid = timeoutProblem !== void 0 || urlIssue !== void 0 || commandIssue !== void 0;
  const disabled = busy === true || canSubmit === false || localInvalid;
  const showCommandIssue = commandIssue !== void 0 && (submitted === true || touched.command === true);
  const showUrlIssue = urlIssue !== void 0 && (submitted === true || touched.url === true);
  const showTimeoutIssue = timeoutProblem !== void 0 && (submitted === true || touched.timeout === true);
  const markTouched = (field2) => setTouched((previous) => ({ ...previous, [field2]: true }));
  const submit = () => {
    setSubmitted(true);
    if (disabled) return;
    const config = { transport };
    if (isStdio) {
      config.command = command.trim();
      config.args = args.split("\n").map((line) => line.trim()).filter((line) => line !== "");
      config.env = linesToDict(envText, "=");
      if (cwd.trim() !== "") config.cwd = cwd.trim();
    } else {
      config.url = url.trim();
      config.headers = linesToDict(headerText, ":");
    }
    if (timeoutText.trim() !== "") config.toolCallTimeoutMs = Number(timeoutText.trim());
    if (initialConfig.failOnStartupError !== void 0 || failOnStartup === true) config.failOnStartupError = failOnStartup === true;
    if (initialConfig.reconnect !== void 0) config.reconnect = initialConfig.reconnect;
    if (initialConfig.expandTemplates !== void 0) config.expandTemplates = initialConfig.expandTemplates;
    onSubmit(config, note.trim());
  };
  const field = (id, labelKey, control, extra) => h(
    "div",
    { className: "skn_configRow" },
    h("label", { className: "skn_configLabel", htmlFor: id }, t(labelKey)),
    control,
    extra === void 0 ? null : extra
  );
  const errorText = () => {
    if (!error) return null;
    const title = typeof error.key === "string" && error.key !== "" ? t(error.key, error.params ?? {}) : t("mcp.error.generic");
    const localizedShown = localizedDetail(t, error.detailCode, error.detailParams);
    return h(
      "div",
      { className: "skn_formError", role: "alert", tabIndex: -1, ref: errorRef },
      h("p", { className: "skn_formErrorTitle" }, title),
      localizedShown === void 0 ? null : h("p", { className: "skn_invalid" }, localizedShown),
      typeof error.detail === "string" && error.detail !== "" ? h("code", { className: "skn_code skn_formErrorDetail" }, error.detail) : null
    );
  };
  return h(
    "div",
    { className: "skn_mcpForm", "data-skn-form": "server" },
    errorText(),
    initial?.serverName !== void 0 ? h("p", { className: "skn_formTitle" }, t("mcp.form.editTitle", { name: initial.serverName })) : null,
    field(idBase + "-transport", "mcp.field.transport", h("select", {
      id: idBase + "-transport",
      className: "skn_input skn_select",
      value: transport,
      disabled: busy === true,
      onChange: (event) => setTransport(event.target.value)
    }, ...TRANSPORTS.map((value) => h("option", { key: value, value }, value)))),
    isStdio ? field(idBase + "-command", "mcp.field.command", h("input", {
      id: idBase + "-command",
      className: cx("skn_input", showCommandIssue ? "skn_inputInvalid" : void 0),
      type: "text",
      value: command,
      disabled: busy === true,
      placeholder: "npx",
      autoFocus: initial?.serverName !== void 0,
      "aria-invalid": showCommandIssue ? true : void 0,
      onChange: (event) => setCommand(event.target.value),
      onBlur: () => markTouched("command")
    }), showCommandIssue ? h("p", { className: "skn_invalid" }, t(commandIssue)) : null) : field(idBase + "-url", "mcp.field.url", h("input", {
      id: idBase + "-url",
      className: cx("skn_input", showUrlIssue ? "skn_inputInvalid" : void 0),
      type: "text",
      value: url,
      disabled: busy === true,
      placeholder: "https://example.test/mcp",
      "aria-invalid": showUrlIssue ? true : void 0,
      onChange: (event) => setUrl(event.target.value),
      onBlur: () => markTouched("url")
    }), showUrlIssue ? h("p", { className: "skn_invalid" }, t(urlIssue)) : null),
    isStdio ? field(idBase + "-args", "mcp.field.args", h("textarea", {
      id: idBase + "-args",
      className: "skn_input skn_textarea",
      rows: 3,
      value: args,
      disabled: busy === true,
      spellCheck: false,
      onChange: (event) => setArgs(event.target.value)
    })) : field(idBase + "-headers", "mcp.field.headers", h("textarea", {
      id: idBase + "-headers",
      className: "skn_input skn_textarea",
      rows: 3,
      value: headerText,
      disabled: busy === true,
      spellCheck: false,
      onChange: (event) => setHeaderText(event.target.value)
    }), h("p", { className: "skn_hint" }, t("mcp.hint.credentials"))),
    isStdio ? field(idBase + "-env", "mcp.field.env", h("textarea", {
      id: idBase + "-env",
      className: "skn_input skn_textarea",
      rows: 3,
      value: envText,
      disabled: busy === true,
      spellCheck: false,
      onChange: (event) => setEnvText(event.target.value)
    }), h("p", { className: "skn_hint" }, t("mcp.hint.credentials"))) : null,
    isStdio ? field(idBase + "-cwd", "mcp.field.cwd", h("input", {
      id: idBase + "-cwd",
      className: "skn_input",
      type: "text",
      value: cwd,
      disabled: busy === true,
      onChange: (event) => setCwd(event.target.value)
    })) : null,
    field(idBase + "-note", "mcp.field.note", h("input", {
      id: idBase + "-note",
      className: "skn_input",
      type: "text",
      value: note,
      disabled: busy === true,
      onChange: (event) => setNote(event.target.value)
    })),
    h(
      "div",
      { className: "skn_advanced" },
      h("button", { type: "button", className: "skn_linkButton", "aria-expanded": advanced, "aria-controls": idBase + "-advanced", onClick: () => setAdvanced(!advanced) }, t("mcp.form.advanced")),
      advanced ? h(
        "div",
        { id: idBase + "-advanced", className: "skn_advancedBody" },
        h("p", { className: "skn_hint" }, t("mcp.form.advancedHint")),
        field(idBase + "-timeout", "mcp.field.timeout", h("input", {
          id: idBase + "-timeout",
          className: cx("skn_input", showTimeoutIssue ? "skn_inputInvalid" : void 0),
          type: "number",
          min: 1,
          value: timeoutText,
          disabled: busy === true,
          "aria-invalid": showTimeoutIssue ? true : void 0,
          onChange: (event) => setTimeoutText(event.target.value),
          onBlur: () => markTouched("timeout")
        }), showTimeoutIssue ? h("p", { className: "skn_invalid" }, t(timeoutProblem)) : h("p", { className: "skn_hint" }, t("mcp.field.timeoutHint"))),
        h(
          "label",
          { className: "skn_checkRow", htmlFor: idBase + "-failOnStartup" },
          h("input", { id: idBase + "-failOnStartup", type: "checkbox", className: "skn_checkbox", checked: failOnStartup, disabled: busy === true, onChange: (event) => setFailOnStartup(event.target.checked) }),
          h("span", { className: "skn_configLabel" }, t("mcp.field.failOnStartup"))
        ),
        h("p", { className: "skn_hint" }, t("mcp.field.failOnStartupHint")),
        initialConfig.reconnect !== void 0 ? h("p", { className: "skn_hint" }, t("mcp.field.reconnectPreserved")) : null
      ) : null
    ),
    h("p", { className: "skn_hint" }, t(isStdio ? "mcp.hint.stdio" : "mcp.hint.http")),
    h(
      "div",
      { className: "skn_formActions" },
      h("button", {
        type: "button",
        className: "skn_button skn_buttonPrimary skn_buttonSmall",
        "data-skn-submit": "true",
        disabled: disabled || busy === true,
        onClick: submit
      }, busy === true ? h("span", { className: "skn_spinner", "aria-hidden": "true" }) : null, t(submitLabel)),
      onCancel === void 0 ? null : h("button", { type: "button", className: "skn_button skn_buttonSmall", disabled: busy === true, onClick: onCancel }, t("mcp.cancel"))
    )
  );
}

// src/client/components/McpToolList.js
function McpToolList(props) {
  const { t, tools, query, shown, actions, serverName, ui } = props;
  const view = toolView(tools, query, shown);
  if (view.all.length === 0) return null;
  return h(
    "div",
    { className: "skn_tools", "data-skn-tools": serverName },
    h(
      "div",
      { className: "skn_toolsHead" },
      h("span", { className: "skn_toolsTitle" }, t("mcp.tools.list")),
      h("span", { className: "skn_muted" }, t("mcp.tools.count", { count: view.total })),
      view.showShowing ? h("span", { className: "skn_muted" }, t("mcp.tools.showing", { shown: view.shown, total: view.total })) : null
    ),
    view.showFilter ? h("input", {
      type: "search",
      className: "skn_input skn_searchInput skn_toolFilter",
      placeholder: t("mcp.tools.filterPlaceholder"),
      "aria-label": t("mcp.tools.filter"),
      value: ui.toolsQuery[serverName] ?? "",
      onChange: (event) => actions.setUi({ toolsQuery: { ...ui.toolsQuery, [serverName]: event.target.value } })
    }) : null,
    view.noMatch ? h("p", { className: "skn_muted" }, t("mcp.tools.noMatch")) : h(
      "ul",
      { className: "skn_rows skn_toolList", "aria-label": t("mcp.tools.list"), tabIndex: 0 },
      ...view.visible.map((tool) => h(
        "li",
        { key: tool.name, className: "skn_toolRow", "data-skn-tool": tool.name },
        h("code", { className: "skn_code skn_toolName" }, tool.name),
        h(CopyButton, { label: t("mcp.tools.copyName", { name: tool.name }), text: tool.name, actions, className: "skn_toolCopy" }),
        h("span", { className: "skn_rowDesc" }, tool.description)
      ))
    ),
    view.remaining > 0 ? h("button", {
      type: "button",
      className: "skn_button skn_buttonSmall skn_buttonGhost skn_showMore",
      onClick: () => actions.setUi({ toolsShown: { ...ui.toolsShown, [serverName]: view.shown + 40 } })
    }, t("mcp.tools.showMore", { count: view.remaining })) : null
  );
}

// src/client/components/McpServerRow.js
var FIELD_LABELS = {
  transport: "mcp.field.transport",
  command: "mcp.field.command",
  args: "mcp.field.args",
  env: "mcp.field.env",
  cwd: "mcp.field.cwd",
  url: "mcp.field.url",
  headers: "mcp.field.headers",
  toolCallTimeoutMs: "mcp.field.timeout",
  failOnStartupError: "mcp.field.failOnStartup",
  reconnect: "mcp.field.reconnectPreserved"
};
function containsMask(value) {
  if (typeof value === "string") return value === "••••••" || value.includes("••••••");
  if (Array.isArray(value)) return value.some(containsMask);
  if (value && typeof value === "object") return Object.values(value).some(containsMask);
  return false;
}
function displayValue(value) {
  if (Array.isArray(value)) return value.join("\n");
  if (value && typeof value === "object") return Object.entries(value).map(([key, inner]) => key + "=" + String(inner)).join("\n");
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}
function McpServerRow(props) {
  const { t, server, ui, pending, writable, actions, mcpClientAvailable, formError } = props;
  const name = server.serverName;
  const config = server.config ?? {};
  const tools = Array.isArray(server.tools) ? server.tools : [];
  const view = serverView(server);
  const open = ui.expandedServers[name] === true;
  const editing = ui.editingServer === name;
  const confirming = ui.confirmRemove === name;
  const busy = pending["server:" + name] !== void 0 || pending["form:edit"] !== void 0 && editing;
  const editable = writable !== false && server.declared === true;
  const labelFor = (labelKey) => t(labelKey) + ": " + name;
  const token = safeToken(name);
  const bodyId = "skn-server-body-" + token;
  const editId = "skn-edit-" + token;
  const removeId = "skn-remove-" + token;
  const masked = containsMask(config);
  const isEmptyFact = (value) => {
    if (value === void 0 || value === null || value === "") return true;
    if (Array.isArray(value)) return value.length === 0;
    if (typeof value === "object") return Object.keys(value).length === 0;
    return false;
  };
  const facts = [];
  for (const key of ["transport", "command", "args", "env", "cwd", "url", "headers", "toolCallTimeoutMs", "failOnStartupError", "reconnect", "expandTemplates"]) {
    if (isEmptyFact(config[key])) continue;
    facts.push([t(FIELD_LABELS[key] ?? key), displayValue(config[key])]);
  }
  if (server.target) facts.push([t("mcp.target"), server.target]);
  facts.push([t("mcp.phase"), t(view.badgeKey)]);
  if (server.note) facts.push([t("mcp.field.note"), server.note]);
  const cancelConfirm = () => actions.cancelRemoveConfirm();
  const confirmBar = h(
    "div",
    {
      className: "skn_confirmBar",
      role: "group",
      "aria-label": t("mcp.confirmRemove", { name }),
      onKeyDown: (event) => {
        if (event.key === "Escape") {
          event.preventDefault?.();
          event.stopPropagation?.();
          cancelConfirm();
        }
      }
    },
    h("p", { className: "skn_confirmText" }, t("mcp.confirmRemove", { name })),
    h("p", { className: "skn_hint skn_warnText" }, t("mcp.remove.warning")),
    h(
      "div",
      { className: "skn_inlineActions" },
      h("button", {
        type: "button",
        className: "skn_button skn_buttonSmall skn_buttonDanger",
        "aria-label": t("mcp.remove.confirmLabel", { name }),
        disabled: busy,
        onClick: () => actions.removeServer(server)
      }, t("mcp.remove")),
      h("button", {
        type: "button",
        className: "skn_button skn_buttonSmall",
        "aria-label": t("common.cancelFor", { name }),
        autoFocus: true,
        disabled: busy,
        onClick: cancelConfirm
      }, t("mcp.cancel"))
    )
  );
  const title = h(
    "div",
    { className: "skn_serverTitle" },
    h("strong", { className: "skn_serverName" }, name),
    h(
      "span",
      { className: "skn_badges" },
      h(Badge, { tone: "muted" }, t(server.declared ? "mcp.declared.own" : "mcp.declared.external")),
      h("span", { className: "skn_muted skn_transport" }, server.transport),
      h(Badge, { tone: view.tone }, t(view.badgeKey)),
      server.addressable === false ? h(Badge, { tone: "muted" }, t(server.readOnlyReason === "management-required" ? "mcp.readonly.managementRequired" : "mcp.readonly.unaddressable")) : null
    )
  );
  const actionsBar = confirming ? confirmBar : h(
    "div",
    { className: "skn_serverActions" },
    server.enabled !== false && writable !== false ? h("button", {
      type: "button",
      className: "skn_button skn_buttonSmall skn_buttonGhost",
      disabled: busy || mcpClientAvailable === false,
      title: t("mcp.reregister.hint"),
      "aria-label": t("mcp.reregister.hint") + ": " + name,
      onClick: () => actions.reregisterServer(server)
    }, t("mcp.reregister")) : null,
    editable ? h("button", {
      type: "button",
      id: editId,
      className: "skn_button skn_buttonSmall skn_buttonGhost",
      disabled: busy,
      "aria-label": labelFor("mcp.edit"),
      onClick: () => {
        actions.clearFormError();
        actions.setUi({ editingServer: name, expandedServers: { ...ui.expandedServers, [name]: true } });
      }
    }, t("mcp.edit")) : null,
    editable ? h("button", {
      type: "button",
      id: removeId,
      className: "skn_button skn_buttonSmall skn_buttonDanger",
      disabled: busy,
      "aria-label": labelFor("mcp.remove"),
      onClick: () => actions.setUi({ confirmRemove: name })
    }, t("mcp.remove")) : null,
    h("button", {
      type: "button",
      className: "skn_button skn_buttonSmall skn_buttonGhost",
      "aria-expanded": open,
      "aria-controls": bodyId,
      "aria-label": t(open ? "mcp.collapse" : "mcp.expand") + ": " + name,
      onClick: () => actions.setUi({ expandedServers: { ...ui.expandedServers, [name]: !open } })
    }, t(open ? "mcp.collapse" : "mcp.expand"))
  );
  const switchNode = confirming ? null : h(Switch, {
    checked: server.enabled !== false,
    disabled: busy || writable === false || server.addressable === false,
    busy,
    label: t(server.enabled === false ? "mcp.toggle.enable" : "mcp.toggle.disable", { name }),
    title: writable === false ? t("readOnly") : server.addressable === false ? t(server.readOnlyReason === "management-required" ? "mcp.readonly.managementRequired" : "mcp.readonly.unaddressable") : void 0,
    onChange: () => {
      if (!busy && writable !== false && server.addressable !== false) actions.toggleServer(server);
    }
  });
  const toolCount = typeof server.toolCount === "number" ? server.toolCount : tools.length;
  const toolMeta = toolCount > 0 || tools.length > 0 ? t("mcp.tools.count", { count: toolCount > 0 ? toolCount : tools.length }) : view.connected === true ? t("mcp.tools.none") : void 0;
  const meta = h(
    "div",
    { className: "skn_serverMeta" },
    toolMeta === void 0 ? null : h("span", null, toolMeta)
  );
  return h(
    "li",
    {
      className: "skn_server",
      "data-skn-server": name,
      "data-skn-phase": server.phase === null || server.phase === void 0 ? "none" : String(server.phase),
      "data-skn-tool-count": tools.length,
      "data-skn-pending": busy ? "true" : void 0,
      "data-skn-editing": editing ? "true" : void 0,
      "data-skn-confirming": confirming ? "true" : void 0
    },
    h(
      "div",
      { className: "skn_serverHead" },
      title,
      actionsBar,
      switchNode
    ),
    server.target ? h(
      "div",
      { className: "skn_serverTargetRow" },
      h("code", { className: "skn_code skn_serverTarget" }, server.target),
      h(CopyButton, { label: t("mcp.copyTarget", { name }), text: server.target, actions })
    ) : null,
    server.note ? h("p", { className: "skn_note" }, server.note) : null,
    meta,
    view.hintKey !== void 0 ? h(
      "div",
      { className: cx("skn_statusHint", view.tone === "bad" ? "skn_statusHintBad" : "skn_statusHintWarn") },
      h("p", { className: "skn_hint" }, t(view.hintKey)),
      view.lastError !== void 0 ? h("code", { className: "skn_code skn_lastError" }, view.lastError) : null
    ) : null,
    server.declared === false ? h("p", { className: "skn_hint" }, t("mcp.external.immutable")) : null,
    open ? h(
      "div",
      { className: "skn_serverBody", id: bodyId },
      editing && editable ? h(McpServerForm, {
        t,
        initial: server,
        busy: pending["form:edit"] !== void 0,
        submitLabel: "mcp.save",
        error: editing ? formError : void 0,
        onSubmit: (nextConfig, nextNote) => actions.configureServer(server, nextConfig, nextNote),
        onCancel: () => {
          actions.setUi({ editingServer: null, formError: void 0 });
          actions.clearFormError();
          actions.requestFocus(editId);
        }
      }) : h(
        "div",
        { className: "skn_serverRead" },
        facts.length > 0 ? h(
          "dl",
          { className: "skn_facts" },
          ...facts.flatMap(([label, value], index) => [
            h("dt", { key: "dt-" + index }, label),
            h("dd", { key: "dd-" + index }, h("span", { className: "skn_preWrap" }, value))
          ])
        ) : null,
        masked ? h("p", { className: "skn_hint" }, "🔒 " + t("mcp.secretMasked")) : null,
        h(McpToolList, {
          t,
          tools,
          query: ui.toolsQuery[name] ?? "",
          shown: ui.toolsShown[name],
          ui,
          actions,
          serverName: name
        })
      )
    ) : null
  );
}

// src/client/components/McpPage.js
function McpPage(props) {
  const { t, doc, ui, actions, pending } = props;
  const formError = props.formError;
  const writable = doc.writable !== false;
  const mcp = doc.mcp;
  const servers = mcp.servers;
  const filtered = filterServers(servers, ui.mcpQuery, ui.mcpFilter);
  const clientAvailable = mcp.mcpClientAvailable !== false;
  const managerAvailable = mcp.managerAvailable !== false;
  const filtering = String(ui.mcpQuery ?? "").trim() !== "" || ui.mcpFilter !== "all";
  const addBusy = pending["form:add"] !== void 0;
  const importBusy = pending["form:import"] !== void 0;
  const filteredEmpty = filtering && filtered.length === 0;
  const report = Array.isArray(ui.importReport) ? ui.importReport : [];
  const clearMCPFilters = () => actions.setUi({ mcpQuery: "", mcpFilter: "all" });
  const openAdd = () => {
    actions.closeImport({ restoreFocus: false });
    actions.clearFormError();
    actions.setUi({ addingServer: true, newServerName: "", advancedOpen: false, confirmRemove: null });
  };
  const toggleImport = () => {
    if (ui.importOpen) {
      actions.closeImport();
      return;
    }
    actions.setUi({ addingServer: false, importOpen: true, importReport: [], confirmRemove: null });
    actions.clearFormError();
  };
  return h(
    "div",
    { className: "skn_mcpPage", "data-skn-mcp": "true" },
    !clientAvailable ? h("p", { className: "skn_banner skn_bannerInfo", role: "status" }, t("mcp.unavailable")) : null,
    !managerAvailable ? h("p", { className: "skn_banner skn_bannerInfo", role: "status" }, t("mcp.managerUnavailable")) : null,
    h(
      "div",
      { className: "skn_mcpActions", "data-skn-mcp-actions": "true" },
      h("button", {
        type: "button",
        id: "skn-add-server-trigger",
        className: "skn_button skn_buttonPrimary skn_buttonSmall",
        disabled: !writable || !clientAvailable || addBusy,
        title: !writable ? t("readOnly") : !clientAvailable ? t("mcp.unavailable") : void 0,
        onClick: openAdd
      }, t("mcp.add")),
      h("button", {
        type: "button",
        id: "skn-import-trigger",
        className: "skn_button skn_buttonSmall",
        disabled: !writable || !clientAvailable || importBusy,
        onClick: toggleImport
      }, t(ui.importOpen ? "mcp.cancel" : "mcp.import.button"))
    ),
    servers.length === 0 ? h(EmptyState, { icon: "▣", title: t("empty.mcp"), hint: t("empty.mcpHint") }) : filteredEmpty ? h(
      EmptyState,
      { icon: "⌕", title: t("mcp.emptyFilter"), hint: t("empty.searchHint") },
      h("button", { type: "button", className: "skn_button skn_buttonSmall", onClick: clearMCPFilters }, t("skills.filters.clear"))
    ) : h(
      "ul",
      { className: "skn_servers", id: "skn-mcp-list", tabIndex: -1 },
      ...filtered.map((server) => h(McpServerRow, {
        key: server.serverName,
        t,
        server,
        ui,
        pending,
        writable,
        actions,
        mcpClientAvailable: clientAvailable,
        formError: ui.editingServer === server.serverName ? formError : void 0
      }))
    ),
    ui.addingServer ? h(
      "div",
      { className: "skn_mcpFormCard", "data-skn-form": "add" },
      h("p", { className: "skn_formTitle" }, t("mcp.add")),
      h("label", { className: "skn_configLabel", htmlFor: "skill-mcp-panel-mcp-new-name" }, t("mcp.field.serverName")),
      h("input", {
        id: "skill-mcp-panel-mcp-new-name",
        className: "skn_input",
        type: "text",
        value: ui.newServerName,
        autoFocus: true,
        disabled: addBusy,
        placeholder: t("mcp.field.serverName"),
        "aria-label": t("mcp.field.serverName"),
        onChange: (event) => actions.setUi({ newServerName: event.target.value })
      }),
      h("p", { className: "skn_hint" }, t("mcp.form.nameHint")),
      nameProblem(ui.newServerName) !== void 0 && ui.newServerName.trim() !== "" ? h("p", { className: "skn_invalid" }, t(nameProblem(ui.newServerName))) : null,
      h(McpServerForm, {
        t,
        initial: void 0,
        busy: addBusy,
        canSubmit: ui.newServerName.trim() !== "" && nameProblem(ui.newServerName) === void 0,
        submitLabel: "mcp.create",
        error: formError,
        onSubmit: (config, note) => actions.addServer(ui.newServerName.trim(), config, note),
        onCancel: () => {
          actions.setUi({ addingServer: false, newServerName: "", advancedOpen: false, formError: void 0 });
          actions.clearFormError();
          actions.requestFocus("skn-add-server-trigger");
        }
      })
    ) : null,
    ui.importOpen ? h(McpImportForm, { t, ui, actions, busy: importBusy, error: formError }) : null,
    report.length > 0 ? h(
      "ul",
      { className: "skn_importReport", "aria-live": "polite" },
      ...report.map((entry, index) => {
        const shown = statusOfEntry(entry);
        const localizedShown = localizedDetail(t, entry?.detailCode, entry?.detailParams);
        return h(
          "li",
          { key: "import-" + index, className: "skn_conflictRow" },
          h(Badge, { tone: shown.tone }, t(shown.key)),
          h("strong", null, entry.target ?? t("mcp.import.unnamed")),
          localizedShown === void 0 ? null : h("span", { className: "skn_muted" }, localizedShown),
          h("span", { className: "skn_muted" }, entry.detail)
        );
      })
    ) : null
  );
}
function statusOfEntry(entry) {
  switch (entry?.status) {
    case "applied":
      return { key: "status.applied", tone: "ok" };
    case "restart-required":
      return { key: "status.restartRequired", tone: "warn" };
    case "refused":
      return { key: "status.refused", tone: "bad" };
    case "unchanged":
      return { key: "status.unchanged", tone: "muted" };
    default:
      return { key: "status.refused", tone: "bad" };
  }
}

// src/client/components/PanelPage.js
function isEditableTarget(target) {
  if (target === void 0 || target === null) return false;
  try {
    const tag = String(target.tagName ?? "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") return true;
    if (target.isContentEditable === true) return true;
    if (typeof target.closest === "function" && target.closest('[contenteditable="true"]')) return true;
  } catch {
  }
  return false;
}
function hasOverlay(ui) {
  if (ui === void 0 || ui === null) return false;
  if (ui.bulkConfirm !== null && ui.bulkConfirm !== void 0) return true;
  if (ui.conflictMovePreview !== null && ui.conflictMovePreview !== void 0) return true;
  if (ui.addingServer === true || ui.importOpen === true) return true;
  if (ui.editingServer !== null && ui.editingServer !== void 0 && ui.editingServer !== false && ui.editingServer !== "") return true;
  if (ui.confirmRemove !== null && ui.confirmRemove !== void 0) return true;
  if (ui.alertsOpen === true || ui.filtersOpen === true) return true;
  return false;
}
function focusVisibleSearch(rootNode) {
  if (!rootNode || typeof rootNode.querySelectorAll !== "function") return false;
  let inputs = [];
  try {
    inputs = Array.from(rootNode.querySelectorAll('input[type="search"]'));
  } catch {
    inputs = [];
  }
  const visible = inputs.find((el) => {
    try {
      if (el.closest && el.closest("[hidden]")) return false;
      if (el.offsetParent === null && typeof window !== "undefined" && typeof window.getComputedStyle === "function") {
        const style = window.getComputedStyle(el);
        if (style && style.display === "none") return false;
      }
      return true;
    } catch {
      return true;
    }
  });
  if (visible && typeof visible.focus === "function") {
    visible.focus();
    return true;
  }
  return false;
}
function surfaceClass(surface, detailBundle) {
  if (surface === "panel") return "skn_page skn_pagePanel";
  if (surface === "tab") return "skn_page skn_pageTab";
  if (surface === "detail") return detailBundle ? "skn_page skn_pageDetail" : "skn_page skn_pageRowDetail";
  return "skn_page skn_pageSettings";
}
function PanelPage(props) {
  const { t, surface, subject, fetchImpl, onState } = props;
  const runtimeBox = import_react9.default.useMemo(() => {
    const local = fetchImpl !== void 0 || props.runtime === void 0;
    const runtime2 = local ? createRuntime({ fetchImpl, onState }) : props.runtime;
    return { runtime: runtime2, local };
  }, []);
  const runtime = runtimeBox.runtime;
  const actions = runtime.actions;
  const state = import_react9.default.useSyncExternalStore(runtime.store.subscribe, runtime.store.getState, runtime.store.getState);
  import_react9.default.useEffect(() => {
    if (runtime.store.getState().doc === void 0 && runtime.store.getState().loading === true) actions.load();
    return () => {
      if (runtimeBox.local) runtime.dispose?.();
    };
  }, []);
  import_react9.default.useEffect(() => {
    if (typeof window === "undefined" || typeof window.addEventListener !== "function") return void 0;
    const onFocus = () => {
      actions.quietRefresh();
    };
    const onVisibility = () => {
      try {
        if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      } catch {
      }
      actions.quietRefresh();
    };
    window.addEventListener("focus", onFocus);
    if (typeof document !== "undefined" && typeof document.addEventListener === "function") document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", onFocus);
      if (typeof document !== "undefined" && typeof document.removeEventListener === "function") document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);
  const rootRef = import_react9.default.useRef(void 0);
  const errorRef = import_react9.default.useRef(void 0);
  import_react9.default.useEffect(() => {
    const req = state.ui?.focusRequest;
    if (!req || typeof req.id !== "string" || req.id === "") return;
    try {
      if (typeof document === "undefined" || typeof document.getElementById !== "function") return;
      const node = document.getElementById(req.id);
      if (node && typeof node.focus === "function") node.focus();
    } catch {
    }
  }, [state.ui?.focusRequest?.token]);
  import_react9.default.useEffect(() => {
    if (state.error === void 0) return;
    if (errorRef.current && typeof errorRef.current.focus === "function") errorRef.current.focus();
  }, [state.error]);
  const detailBundle = surface === "detail" && subject?.kind === "bundle";
  const pageClass = surfaceClass(surface, detailBundle);
  const ui = state.ui;
  const doc = state.doc;
  const writable = doc === void 0 ? true : doc.writable !== false;
  const settingsDirty = doc !== void 0 && rootsDraftState(ui, doc).dirty;
  import_react9.default.useEffect(() => {
    if (typeof window === "undefined" || typeof window.addEventListener !== "function") return void 0;
    if (settingsDirty !== true) return void 0;
    const onBeforeUnload = (event) => {
      try {
        event.preventDefault();
      } catch {
      }
      try {
        event.returnValue = "";
      } catch {
      }
      return "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      try {
        window.removeEventListener("beforeunload", onBeforeUnload);
      } catch {
      }
    };
  }, [settingsDirty]);
  import_react9.default.useEffect(() => {
    if (typeof document === "undefined" || typeof document.addEventListener !== "function") return void 0;
    const onKey = (event) => {
      if (!event || event.defaultPrevented) return;
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isEditableTarget(event.target)) return;
      if (ui.settingsOpen === true || hasOverlay(ui)) return;
      const rootNode = rootRef.current;
      if (!rootNode) return;
      try {
        if (typeof rootNode.getClientRects === "function" && rootNode.getClientRects().length === 0) return;
        const target = event.target;
        const inRoot = target === rootNode || typeof rootNode.contains === "function" && rootNode.contains(target);
        const onBody = target === document.body || target === document.documentElement;
        if (!inRoot && !onBody) return;
      } catch {
        return;
      }
      if (focusVisibleSearch(rootNode)) event.preventDefault?.();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      if (typeof document.removeEventListener === "function") document.removeEventListener("keydown", onKey);
    };
  }, [ui.settingsOpen, ui.bulkConfirm, ui.conflictMovePreview, ui.addingServer, ui.editingServer, ui.importOpen, ui.confirmRemove, ui.alertsOpen, ui.filtersOpen, ui.activePage, ui.subnav]);
  if (subject !== void 0 && !isOurs(subject)) return null;
  const rootAttrs = {
    ref: rootRef,
    className: pageClass,
    "data-skn-root": "true",
    "data-skn-surface": surface,
    "data-skn-state": doc === void 0 ? state.error !== void 0 ? "error" : "loading" : "ready",
    "aria-describedby": "skn-page-subtitle",
    ...ui.settingsOpen === true ? { "data-skn-settings-mode": "true" } : {},
    onKeyDown: (event) => {
      if (!event || event.defaultPrevented) return;
      if (event.key === "Escape") {
        if (ui.bulkConfirm !== null && ui.bulkConfirm !== void 0) {
          event.preventDefault?.();
          actions.cancelBulkConfirm();
          return;
        }
        if (ui.conflictMovePreview !== null && ui.conflictMovePreview !== void 0) {
          event.preventDefault?.();
          actions.cancelConflictMove();
          return;
        }
        if (ui.alertsOpen === true) {
          event.preventDefault?.();
          actions.closeAlerts();
          return;
        }
        if (ui.filtersOpen === true) {
          event.preventDefault?.();
          actions.closeFilters();
          return;
        }
        if (ui.addingServer === true) {
          event.preventDefault?.();
          actions.setUi({ addingServer: false, newServerName: "", advancedOpen: false, formError: void 0 });
          actions.clearFormError();
          actions.requestFocus("skn-add-server-trigger");
          return;
        }
        const editing = typeof ui.editingServer === "string" && ui.editingServer !== "" ? ui.editingServer : void 0;
        if (editing !== void 0) {
          event.preventDefault?.();
          actions.setUi({ editingServer: null, advancedOpen: false, formError: void 0 });
          actions.clearFormError();
          actions.requestFocus("skn-edit-" + safeToken(editing));
          return;
        }
        if (ui.importOpen === true) {
          event.preventDefault?.();
          actions.closeImport();
          return;
        }
        if (ui.confirmRemove !== null && ui.confirmRemove !== void 0) {
          event.preventDefault?.();
          actions.cancelRemoveConfirm();
          return;
        }
        return;
      }
      if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey) {
        if (isEditableTarget(event.target) || ui.settingsOpen === true || hasOverlay(ui)) return;
        const rootNode = rootRef.current;
        if (!rootNode) return;
        if (focusVisibleSearch(rootNode)) event.preventDefault?.();
      }
    },
    ...doc === void 0 ? {} : { "data-skn-revision": String(doc.revision), "data-skn-writable": writable ? "true" : "false" }
  };
  const noticeNode = h(NoticeBar, { t, notice: state.notice, lastWrite: state.lastWrite, pending: state.pending, actions });
  const bootChrome = () => h(
    "header",
    { className: "skn_chrome skn_chrome-boot", "data-skn-chrome": "true" },
    h(
      "div",
      { className: "skn_navBand", "data-skn-nav-band": "true" },
      h("h1", { className: surface === "panel" ? "skn_pageTitle skn_chromeTitle" : "skn_srOnly skn_chromeTitleSr" }, t("page.title")),
      h("p", { id: "skn-page-subtitle", className: "skn_srOnly" }, t("page.subtitle")),
      h("span", { className: "skn_chromeSpacer", "aria-hidden": "true" }),
      h(
        "div",
        { className: "skn_headActions" },
        h("button", {
          type: "button",
          className: "skn_button skn_buttonSmall skn_refresh",
          "aria-label": t("page.refresh"),
          "aria-busy": state.refreshing === true ? true : void 0,
          onClick: () => actions.refresh()
        }, state.refreshing === true ? h("span", { className: "skn_spinner", "aria-hidden": "true" }) : null, h("span", { className: "skn_btnLabel" }, t("page.refresh")))
      )
    )
  );
  if (doc === void 0 && state.error !== void 0) {
    const error = state.error;
    const reason = error?.reason ?? error?.message ?? String(error);
    return h(
      "div",
      rootAttrs,
      noticeNode,
      bootChrome(),
      h(
        ErrorBoundary,
        { t },
        h(
          "div",
          { className: "skn_errorCard", role: "alert", tabIndex: -1, ref: errorRef, "data-skn-error": error?.kind ?? "load" },
          h("h3", { className: "skn_sectionTitle" }, t("error.loadTitle")),
          h("p", { className: "skn_error" }, t("error.loadDetail", { reason })),
          error?.kind === "version" ? h("p", { className: "skn_hint" }, t("error.version", { version: String(error?.body?.version ?? "?") })) : null,
          error?.kind === "network" ? h("p", { className: "skn_hint" }, t("error.network")) : null,
          h("p", { className: "skn_hint" }, t("error.technical")),
          h("code", { className: "skn_code" }, String(error?.message ?? reason)),
          h("button", { type: "button", className: "skn_button skn_buttonPrimary", onClick: () => actions.load() }, t("error.retry"))
        )
      )
    );
  }
  if (doc === void 0) {
    return h(
      "div",
      rootAttrs,
      noticeNode,
      bootChrome(),
      h("span", { className: "skn_srOnly", role: "status" }, t("page.loading")),
      h("div", { "aria-busy": true }, h(Skeleton, { rows: 4 }))
    );
  }
  const pages = pageDirectory(doc);
  const currentPage = pages.some((page) => page?.id === ui.activePage) ? ui.activePage : pages[0]?.id;
  const subnav = ui.subnav === "conflicts" ? "conflicts" : "skills";
  const backTarget = ui.settingsReturnPage ?? ui.activePage ?? "skills";
  const backLabel = backTarget === "mcp" ? t("settings.backToMcp") : t("settings.backToSkills");
  const skillsView = doc !== void 0 && ui.settingsOpen !== true && currentPage === "skills" && subnav === "skills" ? deriveSkillsView(doc, ui, t) : void 0;
  const chrome = h(WorkbenchChrome, {
    t,
    doc,
    ui,
    actions,
    pending: state.pending,
    surface,
    pages,
    currentPage,
    subnav,
    view: skillsView,
    settingsOpen: ui.settingsOpen === true,
    backLabel,
    settingsDirty,
    refreshing: state.refreshing === true
  });
  let content;
  if (ui.settingsOpen === true) {
    content = h(SettingsView, { t, doc, ui, actions, pending: state.pending });
  } else if (pages.length === 0) {
    content = h(EmptyState, { title: t("page.empty"), hint: t("page.emptyHint") });
  } else {
    const panes = pages.map((page) => {
      const hidden = currentPage !== page.id;
      const common = {
        key: page.id,
        role: "tabpanel",
        id: "skn-page-panel-" + page.id,
        "aria-labelledby": "skn-page-tab-" + page.id,
        hidden,
        tabIndex: -1,
        className: "skn_pane",
        "data-skn-page": page.id
      };
      if (page.id === "skills") return h("div", common, h(SkillsView, { t, doc, ui, actions, pending: state.pending, view: skillsView }));
      if (page.id === "mcp") return h("div", common, h(McpPage, { t, doc, ui, actions, pending: state.pending, formError: state.formError }));
      return h(
        "div",
        common,
        h(
          EmptyState,
          { title: t("page.unknown", { id: String(page.id) }) },
          pages.length > 1 ? h("button", { type: "button", className: "skn_button skn_buttonSmall", onClick: () => actions.setUi({ activePage: pages[0].id }) }, t("page.skills")) : null
        )
      );
    });
    content = h("div", { className: "skn_content skn_workbench" }, h("div", { className: "skn_panes" }, panes));
  }
  const refreshError = state.refreshError;
  const banners = [];
  if (writable === false) banners.push(h("p", { key: "readonly", className: "skn_banner skn_bannerWarn", role: "status" }, t("readOnly") + " " + t("readOnlyDetail")));
  if (refreshError !== void 0) banners.push(h(
    "div",
    { key: "refresh-error", className: "skn_banner skn_bannerBad", role: "alert" },
    h("span", null, t("error.refreshFailed") + " " + (refreshError.reason ?? refreshError.message ?? "")),
    h("button", { type: "button", className: "skn_button skn_buttonSmall", onClick: () => actions.refresh() }, t("error.retry"))
  ));
  if (state.stale === true && refreshError === void 0) banners.push(h("p", { key: "stale", className: "skn_banner skn_bannerWarn", role: "status" }, t("error.refreshFailed")));
  return h(
    "div",
    rootAttrs,
    noticeNode,
    chrome,
    ...banners,
    h(ErrorBoundary, { t }, content)
  );
}

// src/client/i18n/card.en.js
var en = {
  "title": "Skill nesting",
  "description": "Recursive, multi-root skill discovery.",
  "intro": "The built-in provider reads each root one level deep, so skills organised as <root>/<category>/<skill>/SKILL.md stay invisible. This provider walks each root to the configured depth and adds those skills to the same catalog.",
  "expand": "Expand settings",
  "collapse": "Collapse settings",
  "unsaved": "Unsaved",
  "readOnly": "This deployment's settings are read-only.",
  "save": "Save",
  "saving": "Saving…",
  "discard": "Discard changes",
  "saveFailed": "This deployment did not accept these values; your edits are kept.",
  "overridden": "Overridden",
  "reset": "Reset",
  "roots": "Skill roots",
  "rootsHint": "Absolute paths, one per line. A root may also hold flat <root>/*.md skills.",
  "providerName": "Provider name",
  "providerNameHint": "Name this provider registers in the skills registry.",
  "maxDepth": "Max depth",
  "maxDepthHint": "Category levels to descend below each root.",
  "rank": "Rank",
  "rankHint": "Precedence within its layer; lower wins. The built-in roots use 400/500.",
  "watch": "Watch for changes",
  "watchHint": "Recursively watch each root and refresh the catalog on edits.",
  "watchDebounceMs": "Watch debounce (ms)",
  "watchDebounceMsHint": "Delay before a filesystem change refreshes the catalog.",
  "includeHidden": "Include hidden directories",
  "includeHiddenHint": "Descend into dot-directories such as .archive or .system.",
  "includeFlatRootFiles": "Include flat root files",
  "includeFlatRootFilesHint": "Also read skills written directly as <root>/*.md.",
  "duplicatePolicy": "Duplicate policy",
  "duplicatePolicyHint": "How one skill name provided by several distinct files is resolved.",
  "policyFirstWins": "First wins — keep the first root's file",
  "policyError": "Error — withhold the name entirely",
  "policyFirstWinsNote": "With “First wins”, the first root supplying a name keeps it. Roots that are the same directory (a symlink alias, or a mirrored tree) are recognised by file identity and never count as duplicates.",
  "policyErrorNote": "With “Error”, a name claimed by two distinct files is withheld entirely, so a caller can never act on the wrong instructions.",
  "duplicatePolicyRequired": "Choose a duplicate policy.",
  "providerNameRequired": "Enter a provider name.",
  "invalidNumber": "Enter a number.",
  "invalidDepth": "Enter a whole number from 1 to 12.",
  "invalidDebounce": "Enter a whole number of at least 50."
};

// src/client/i18n/card.zh.js
var zh = {
  "title": "分层技能发现",
  "description": "递归、多根目录的技能发现。",
  "intro": "内置 provider 每个根目录只读一层，因此 <root>/<分类>/<技能>/SKILL.md 这种布局的技能完全看不到。本 provider 会按配置深度逐层遍历，把这些技能补进同一个目录。",
  "expand": "展开设置",
  "collapse": "收起设置",
  "unsaved": "未保存",
  "readOnly": "本部署的设置为只读。",
  "save": "保存",
  "saving": "保存中…",
  "discard": "放弃修改",
  "saveFailed": "本部署没有接受这些值，已保留供你修改。",
  "overridden": "已覆盖",
  "reset": "恢复默认",
  "roots": "技能根目录",
  "rootsHint": "绝对路径，每行一个。根目录下也可以直接放 <root>/*.md 形式的技能。",
  "providerName": "Provider 名称",
  "providerNameHint": "该提供方在技能注册表中注册的名字。",
  "maxDepth": "最大深度",
  "maxDepthHint": "在每个根目录下向里遍历的分类层数。",
  "rank": "优先级",
  "rankHint": "同一层内的优先级，数值小者胜出。内置根目录为 400/500。",
  "watch": "监听文件变化",
  "watchHint": "递归监视各来源目录，文件改动后自动刷新技能目录。",
  "watchDebounceMs": "监听防抖（毫秒）",
  "watchDebounceMsHint": "文件变化后延迟多久刷新技能目录。",
  "includeHidden": "包含隐藏目录",
  "includeHiddenHint": "是否进入 .archive、.system 这类点号开头的目录。",
  "includeFlatRootFiles": "包含根目录下的散装技能",
  "includeFlatRootFilesHint": "同时读取直接写成 <root>/*.md 的技能。",
  "duplicatePolicy": "重名处理",
  "duplicatePolicyHint": "同一个技能名出现在多个不同文件时如何处理。",
  "policyFirstWins": "先到先得——保留第一个根目录的文件",
  "policyError": "报错——该名字整个撤下",
  "policyFirstWinsNote": "选择「先到先得」时，先提供该名字的根目录胜出。指向同一目录的多个根（符号链接别名、镜像目录）按文件身份识别，永远不会被算作重名。",
  "policyErrorNote": "选择「报错」时，被两个不同文件抢用的名字会整个从目录中撤下，调用方绝不会读到错的那份。",
  "duplicatePolicyRequired": "请选择一种重名处理方式。",
  "providerNameRequired": "请填写 provider 名称。",
  "invalidNumber": "请填数字。",
  "invalidDepth": "请填 1 到 12 之间的整数。",
  "invalidDebounce": "请填不小于 50 的整数。"
};

// src/client/i18n/page.en.js
var UI_EN = {
  "tab.label": "Skills & MCP",
  "page.title": "Skill & MCP management",
  "page.subtitle": "Inspect sources and status, and organize skill switches in bulk.",
  "page.directory": "Pages",
  "page.skills": "Skills",
  "page.mcp": "MCP",
  "page.empty": "No page components are enabled for this plugin.",
  "sidebar.label": "Skills & MCP",
  "entryMode.label": "Page entry",
  "entryMode.sidebar": "Sidebar + Plugins page (recommended)",
  "entryMode.settings": "Plugins page only",
  "entryMode.hint": "Takes effect immediately; when off, the page stays reachable from the Plugins page.",
  "page.refresh": "Refresh",
  "page.loading": "Reading host state…",
  "page.section.skills": "Skills",
  "page.section.conflicts": "Conflicts",
  "page.section.mcp": "MCP servers",
  "page.section.config": "Discovery settings",
  "status.applied": "Applied",
  "status.restartRequired": "Saved — takes effect after the host restarts",
  "status.refused": "Refused",
  "status.unchanged": "No change needed",
  "status.working": "Working…",
  "status.stale": "State was stale; re-reading",
  "status.staleRetry": "State was stale; re-read and retried",
  "error.load": "The host state could not be read.",
  "error.loadDetail": "The host state could not be read: {reason}",
  "error.retry": "Retry",
  "error.write": "The write did not succeed: {reason}",
  "error.unavailable": "The management endpoint is unavailable on this host.",
  "empty.skills": "No skills were discovered. Check the source directories under Sources & settings.",
  "empty.conflicts": "No duplicate skill names.",
  "empty.mcp": "No MCP servers are configured yet.",
  "empty.search": "No skills match “{query}”.",
  "skills.count": "{count} skills",
  "skills.disabledCount": "{count} disabled",
  "skills.ineffectiveCount": "{count} could not be fully disabled",
  "skills.search": "Search skills",
  "skills.searchPlaceholder": "Search name, description, category, source, or path",
  "skills.filterRoot": "Filter by source",
  "skills.filterRootAll": "All sources",
  "skills.group.expand": "Expand group",
  "skills.group.collapse": "Collapse group",
  "skills.group.count": "{count}",
  "skills.uncategorised": "Uncategorized",
  "skills.toggle.enable": "Enable “{name}”",
  "skills.toggle.disable": "Disable “{name}”",
  "skills.state.enabled": "On",
  "skills.state.disabled": "Off",
  "skills.state.shadowed": "Still served by {provider}",
  "skills.state.shadowedHint": "A nearer registry layer provides this skill, so this plugin cannot turn it off. The model can still see it.",
  "skills.state.ineffective": "Off — not applied",
  "skills.field.path": "File",
  "skills.field.root": "Root",
  "skills.field.category": "Category",
  "skills.field.provider": "Provider",
  "skills.field.rank": "Rank",
  "skills.field.model": "Model-invocable",
  "skills.field.user": "User-invocable",
  "skills.bulk.disableGroup": "Disable every skill in this group",
  "skills.bulk.enableGroup": "Enable every skill in this group",
  "skills.bulk.result": "{ok} succeeded, {failed} failed",
  "conflicts.count": "{count} duplicate names",
  "conflicts.policy": "Current policy: {policy}",
  "conflicts.policy.firstWins": "First wins (the earlier source wins)",
  "conflicts.policy.error": "Error (the name is withheld entirely)",
  "conflicts.winner": "In effect",
  "conflicts.loser": "Overridden",
  "conflicts.resolvable": "Resolvable",
  "conflicts.unresolvable": "Cannot be changed here",
  "conflicts.needsPolicy": "Policy change needed",
  "conflicts.explain.firstWins": "First wins: source directory order decides the winner; the earlier file is in effect.",
  "conflicts.explain.error": "Error: the duplicate name is absent from the catalog, so a caller never acts on the wrong file.",
  "mcp.count": "{count} servers",
  "mcp.add": "Add server",
  "mcp.edit": "Edit",
  "mcp.remove": "Remove",
  "mcp.cancel": "Cancel",
  "mcp.confirmRemove": "Remove “{name}”?",
  "mcp.toggle.enable": "Enable “{name}”",
  "mcp.toggle.disable": "Disable “{name}”",
  "mcp.reregister": "Re-register tools",
  "mcp.reregister.hint": "Reconnect this server and register its tools again, without restarting the host",
  "mcp.field.serverName": "Name",
  "mcp.field.transport": "Transport",
  "mcp.field.command": "Command",
  "mcp.field.args": "Arguments (one per line)",
  "mcp.field.env": "Environment variables",
  "mcp.field.cwd": "Working directory",
  "mcp.field.url": "URL",
  "mcp.field.headers": "Headers",
  "mcp.field.timeout": "Tool call timeout (ms)",
  "mcp.field.failOnStartup": "Fail on startup error",
  "mcp.target": "Target",
  "mcp.phase": "Phase",
  "mcp.tools.count": "{count} tools",
  "mcp.tools.none": "No tools",
  "mcp.tools.list": "Registered tools",
  "mcp.declared.own": "Configured here",
  "mcp.declared.external": "Configured by an outer layer",
  "mcp.readonly.managementRequired": "The harness manages this row; it cannot be changed here",
  "mcp.readonly.unaddressable": "This row is not in a manageable configuration layer",
  "mcp.external.immutable": "Servers from an outer layer can only be toggled, not edited or removed here",
  "mcp.unavailable": "The MCP client is not installed on this host, so servers cannot be connected",
  "mcp.managerUnavailable": "No plugin manager on this host: servers can be listed but not toggled",
  "mcp.nameInvalid": "A name may contain only letters, digits, underscores, or hyphens, 1–32 characters",
  "mcp.nameDuplicate": "The name “{name}” is already in use",
  "mcp.secretMasked": "Hidden — the stored value is kept on save",
  "mcp.hint.stdio": "Arguments and environment are one entry per line; a masked secret keeps its stored value on save.",
  "mcp.hint.http": "Headers are one KEY: VALUE per line; a masked secret keeps its stored value on save.",
  "mcp.save": "Save",
  "mcp.create": "Add",
  "mcp.import.button": "Import JSON",
  "mcp.import.title": "MCP JSON",
  "mcp.import.submit": "Import",
  "mcp.import.unnamed": "document",
  "mcp.import.hint": "Paste ONE server's mcpServers (or servers) document, then name it. The name is required — it becomes the mcp__<name>__ tool prefix — and the note is shown in the list so similar servers stay distinguishable. stdio and streamable-http are supported; sse is not. Values may reference credentials as ${credential:NAME}; each reference is checked against the credential store before saving.",
  "mcp.import.placeholder": '{\n  "mcpServers": {\n    "bing-search": {\n      "command": "npx",\n      "args": ["-y", "bing-cn-mcp"]\n    }\n  }\n}',
  "mcp.import.nameRequired": "Name is required",
  "mcp.field.note": "Note (optional)",
  "config.roots": "Skill roots",
  "config.rootsHint": "Absolute paths, one per line.",
  "config.rootsMissing": "The root {path} does not exist or is not a directory",
  "config.maxDepth": "Max depth",
  "config.rank": "Rank",
  "config.duplicatePolicy": "Duplicate name policy",
  "config.includeHidden": "Include hidden directories",
  "config.includeFlatRootFiles": "Include flat files directly under a root",
  "config.watch": "File watching",
  "config.watchDebounceMs": "Refresh delay (ms)",
  "config.providerName": "Provider name",
  "config.writeAccess": "Write access check",
  "config.writeAccessHint": "same-origin accepts writes from this page; loopback additionally requires a loopback connection.",
  "writeAccessSameOrigin": "Same origin (default)",
  "writeAccessLoopback": "Loopback only",
  "config.editHint": "Changes apply immediately and need no restart. Reset restores the value from the composition row.",
  "config.reset": "Restore default",
  "config.policyHint": "How a name provided by several files is resolved.",
  "config.rootsHintPage": "Absolute paths, one per line. Clearing the list restores the row default.",
  "config.save": "Save settings",
  "config.saved": "Settings saved",
  "config.dirty": "Unsaved changes",
  "common.copy": "Copy",
  "common.copied": "Copied",
  "common.copyFailed": "Copy failed",
  "common.dismiss": "Dismiss",
  "common.yes": "Yes",
  "common.no": "No",
  "common.cancelFor": "Cancel: {name}",
  "page.updated": "Updated at {time}",
  "page.refreshing": "Refreshing…",
  "page.unknown": "This page component provides no interface ({id}).",
  "page.emptyHint": "Tabs return when a page component is enabled again; the entry location and discovery rules are in Sources & settings.",
  "page.crash": "This section failed to render.",
  "page.crashHint": "Refresh the page; if it persists, check the browser console.",
  "page.reload": "Reload",
  "skills.subnav.label": "Skills views",
  "skills.subnav.list": "Skill list",
  "skills.filters.clear": "Clear filters",
  "skills.filterStatus": "Filter by status",
  "skills.filterStatus.all": "All",
  "skills.filterStatus.enabled": "On",
  "skills.filterStatus.disabled": "Off",
  "skills.filterStatus.ineffective": "Not applied",
  "skills.expandAll": "Expand all",
  "skills.collapseAll": "Collapse all",
  "skills.bulk.menu": "Bulk…",
  "skills.bulk.menuLabel": "Bulk actions: {group}",
  "skills.bulk.menuList": "Bulk actions",
  "skills.viewConflicts": "View conflicts",
  "skills.copyPath": "Copy file path: {name}",
  "empty.skillsHint": "Add or fix a root under Discovery settings, then refresh.",
  "empty.searchHint": "Clear the search or filters and try again.",
  "empty.filter": "No skills match the current filters.",
  "empty.mcpHint": "Add a server, or paste an existing client's JSON configuration.",
  "conflicts.search": "Search conflicts",
  "conflicts.emptyHint": "When several roots provide the same skill name, it is listed here with the winner and why.",
  "conflicts.rootOrder": "Root #{index}",
  "conflicts.action.reorder": "Open Sources & settings",
  "conflicts.action.policy": "Change duplicate policy",
  "conflicts.unresolvableHint": "A nearer registry layer owns this name; changing this plugin's roots or policy will not change the outcome.",
  "conflicts.losers.more": "{count} more overridden files",
  "mcp.expand": "Show details",
  "mcp.collapse": "Hide details",
  "mcp.search": "Search servers",
  "mcp.searchPlaceholder": "Search name, note, target, or tools",
  "mcp.filter.status": "Filter by status",
  "mcp.filter.all": "All servers",
  "mcp.filter.connected": "Connected",
  "mcp.filter.problem": "Needs attention",
  "mcp.filter.disabled": "Disabled",
  "mcp.emptyFilter": "No servers match the current filters.",
  "mcp.status.connected": "Connected",
  "mcp.status.connecting": "Connecting",
  "mcp.status.failed": "Connection failed",
  "mcp.status.disconnected": "Not connected",
  "mcp.status.pendingRestart": "Saved — restart required",
  "mcp.statusHint.failed": "The connection failed. Try Re-register tools; if it still fails, edit the configuration to check the command, URL, or credentials.",
  "mcp.statusHint.disconnected": "Enabled, but no live instance exists in the host. If saving said a restart is required, restart the host.",
  "mcp.statusHint.noTools": "Connected, but this server published no tools.",
  "mcp.phase.pending": "Starting",
  "mcp.phase.loading": "Loading",
  "mcp.phase.active": "Running",
  "mcp.phase.failed": "Failed",
  "mcp.phase.unloading": "Unloading",
  "mcp.phase.none": "Not running",
  "mcp.form.editTitle": "Edit server: {name}",
  "mcp.form.nameHint": "The name becomes the mcp__<name>__ tool prefix: letters, digits, underscores, or hyphens, 1–32 characters.",
  "mcp.form.advanced": "Advanced connection options",
  "mcp.form.advancedHint": "Optional; leave blank to use the client defaults.",
  "mcp.field.timeoutHint": "Timeout for one tool call in milliseconds.",
  "mcp.field.failOnStartupHint": "Saved for the next host start; for live mounts this session the host always treats a startup failure as an error.",
  "mcp.field.reconnectPreserved": "Keeps the reconnect settings from the imported configuration",
  "mcp.hint.credentials": "Use ${credential:NAME} to reference a host credential; each reference is checked before saving.",
  "mcp.urlInvalid": "URL must be an absolute http(s) URL",
  "mcp.timeoutInvalid": "Timeout must be a positive whole number (ms)",
  "mcp.remove.confirmLabel": "Confirm remove: {name}",
  "mcp.remove.warning": "Removing it takes its tools away immediately and deletes its configuration and note; it cannot be undone.",
  "mcp.tools.filter": "Filter tools",
  "mcp.tools.filterPlaceholder": "Filter tools by name or description",
  "mcp.tools.showMore": "Show more ({count} remaining)",
  "mcp.tools.showing": "Showing {shown} of {total} tools",
  "mcp.tools.noMatch": "No matching tools",
  "mcp.tools.copyName": "Copy tool name: {name}",
  "mcp.copyTarget": "Copy target: {name}",
  "mcp.import.multiError": "Import one server at a time; split a multi-server document into separate imports.",
  "mcp.error.commandNotFound": "Command “{command}” was not found. Install it, use its full path, or disable the server before saving.",
  "mcp.error.credentialMissing": "Credential “{name}” is not configured. Store it in the host credential store, or disable the server before saving.",
  "mcp.error.nameDuplicate": "The name “{name}” is already in use; choose another.",
  "mcp.error.generic": "Not saved — see the reason.",
  "config.group.scope": "Discovery scope",
  "config.group.conflicts": "Conflicts & watching",
  "config.group.advanced": "Advanced & security",
  "config.rootsStatus": "Root status",
  "config.rootSkillCount": "{count} skills",
  "config.rootMissingShort": "Missing or not a directory",
  "config.error.number": "Enter a number.",
  "config.error.integer": "Enter a whole number.",
  "config.error.range": "Enter a whole number from {min} to {max}.",
  "config.error.min": "Must be at least {min}.",
  "config.error.required": "This field is required.",
  "config.error.invalid": "Invalid value.",
  "config.fieldSaving": "Saving…",
  "config.fieldSaved": "Saved",
  "config.fieldFailed": "Not saved",
  "config.conflictsLink": "View {count} conflicts",
  "config.fallbackHint": "The Skills page component is disabled, so discovery settings are shown here on their own.",
  "config.entrySection": "Entry & appearance",
  "error.loadTitle": "Could not load the host state",
  "error.refreshFailed": "Refresh failed; showing the last loaded state.",
  "error.network": "Could not reach the host. Check that it is running, then retry.",
  "error.timeout": "The host took too long to respond. Retry.",
  "error.version": "The host state version {version} is not supported.",
  "error.technical": "Technical details",
  "error.stale": "State changed again and was re-read; retry the action.",
  "error.writeUnknown": "The write outcome is unknown; the state was re-read — check it before retrying.",
  "error.discoveryTitle": "Discovery problems",
  "error.retryAction": "Retry action",
  "readOnlyDetail": "The host has no writable settings provider. You can view state, but cannot change switches, servers, or settings.",
  "entryMode.section": "Entry & appearance",
  "mcp.error.mcpClientUnavailable": "The MCP client is not installed on this host, so this server could not be started.",
  "mcp.error.providerUnwritable": "The host's settings provider cannot persist writes, so this change was not saved.",
  "mcp.error.configInvalid": "The server configuration is invalid. Check the command, URL, arguments, environment, or headers and try again.",
  "mcp.error.templateInvalid": "The credential template in “{serverName}” is malformed. Use ${credential:NAME}.",
  "mcp.error.importUnnamed": "Each imported server needs a non-empty name.",
  "settings.trigger": "Sources & settings",
  "settings.triggerUnsaved": "Sources & settings (unsaved changes)",
  "settings.title": "Sources & settings",
  "settings.backToSkills": "Back to Skills",
  "settings.backToMcp": "Back to MCP",
  "settings.health": "Health check",
  "settings.sources": "Source directories",
  "settings.discovery": "Discovery rules",
  "settings.conflicts": "Duplicate names",
  "settings.entry": "Page entry",
  "settings.advanced": "Advanced options",
  "settings.advancedHint": "Usually no changes needed.",
  "skills.subnav.conflicts": "Conflicts",
  "skills.source.builtin": "Built-in",
  "skills.filterCategory": "Filter by category",
  "skills.filterCategoryAll": "All categories",
  "skills.table.caption": "Skill list, {total} total, showing the first {shown}",
  "skills.table.skill": "Skill",
  "skills.table.status": "Status",
  "skills.table.source": "Source",
  "skills.table.toggle": "Switch",
  "skills.table.select": "Select",
  "skills.selectAll": "Select all filtered results ({count})",
  "skills.selectRow": "Select “{name}”",
  "skills.toggle.cancelDisable": "Cancel disable “{name}”",
  "skills.state.ineffectiveExplain": "Off — not applied: still served by {provider}. A nearer registry layer provides it, so this plugin cannot override it.",
  "skills.state.conflict": "Duplicate name",
  "skills.copyName": "Copy skill name: {name}",
  "skills.detail.conflict": "Duplicate name: {count} files provide this skill; this file is currently in effect.",
  "skills.detail.advanced": "Advanced information",
  "skills.footer.showing": "Showing {shown} / {total}",
  "skills.showMore": "Show more ({count} remaining)",
  "skills.searchBroad": "Many results ({count}); type more to narrow them down.",
  "skills.alert.conflicts": "{count} duplicate names",
  "skills.alert.unreadable": "{count} skill files could not be read",
  "skills.alert.discovery": "{count} discovery errors",
  "skills.alert.missingRoots": "{count} source directories missing",
  "skills.alert.ineffective": "{count} off but not applied",
  "bulk.region": "Bulk actions",
  "bulk.selected": "{count} selected",
  "bulk.selectedScope": "{selected} selected / {total} filtered",
  "bulk.enable": "Enable selected ({count})",
  "bulk.disable": "Turn off selected ({count})",
  "bulk.clear": "Clear selection",
  "bulk.confirm.title": "Turn off {count} selected skills?",
  "bulk.confirm.skip": "{count} are already off and will be skipped.",
  "bulk.confirm.note": "Turning off affects model and user invocation only; SKILL.md files are not modified or deleted. You can undo afterwards.",
  "bulk.confirm.confirm": "Turn off {count}",
  "bulk.cancel": "Cancel",
  "bulk.saving": "Working…",
  "skills.bulk.resultOk": "Turned off {count} skills",
  "skills.bulk.resultEnabled": "Turned on {count} skills",
  "skills.bulk.resultIneffective": "Recorded {ok} off, {ineffective} not applied",
  "skills.bulk.resultPartial": "Turned off {ok}, {failed} failed",
  "skills.bulk.resultPartialIneffective": "Recorded {ok} off, {failed} failed, {ineffective} not applied",
  "skills.bulk.resultPartialEnabled": "Turned on {ok}, {failed} failed",
  "skills.toggledOff": "Turned off “{name}”",
  "skills.toggledOn": "Turned on “{name}”",
  "skills.uneffectiveNotice": "Recorded off, but not applied: still served by {provider}.",
  "skills.undo": "Undo",
  "skills.undoAria": "Undo the last action",
  "skills.undone": "Undone",
  "skills.undoFailed": "Undo failed: {reason}",
  "skills.notice.tech": "Technical details",
  "conflicts.total": "{count} duplicate names",
  "conflicts.useThis": "Use this file",
  "conflicts.preview.title": "Use the file from “{root}”?",
  "conflicts.preview.move": "Move source directory {root} to position 1 (currently {index}). This order affects all duplicate names.",
  "conflicts.preview.winner": "After the change, {path} is in effect.",
  "conflicts.preview.others": "This also changes {count} other duplicate names: {names}",
  "conflicts.preview.noOthers": "No other duplicate names are affected.",
  "conflicts.preview.note": "Source directory order is global and affects all duplicate names.",
  "conflicts.confirmMove": "Confirm change",
  "conflicts.cancel": "Cancel",
  "conflicts.error": "Change failed: {reason}",
  "conflicts.applied": "Moved {root} to the top",
  "conflicts.errorPolicyHint": "Current policy is error: duplicate names are withheld; switch to first-wins in Sources & settings.",
  "conflicts.externalHint": "This duplicate involves an external source or different-priority providers; reordering sources may not help.",
  "conflicts.openSettings": "Open Sources & settings",
  "sources.hint": "Earlier directories win; duplicate names use the file from the earlier source.",
  "sources.status": "Exists · {count} skills",
  "sources.missing": "Directory does not exist",
  "sources.pending": "Checked after saving",
  "sources.moveUp": "Move source directory {path} up",
  "sources.moveDown": "Move source directory {path} down",
  "sources.remove": "Remove source directory {path}",
  "sources.addPlaceholder": "/absolute/path/to/skills",
  "sources.addLabel": "Source directory path",
  "sources.add": "Add",
  "sources.error.empty": "Path cannot be empty.",
  "sources.error.absolute": "Enter an absolute path (starting with / or X:/).",
  "sources.error.duplicate": "This path is already in the list.",
  "sources.error.last": "Keep at least one source directory.",
  "sources.unsaved": "Unsaved changes",
  "sources.save": "Save source directories",
  "sources.saving": "Saving…",
  "sources.cancel": "Cancel",
  "sources.saveFailed": "Save failed; your edits are kept: {reason}",
  "sources.serverChanged": "Source directories were updated elsewhere.",
  "sources.reload": "Reload",
  "sources.keepMine": "Keep my changes",
  "sources.draftKept": "Unsaved source directory changes were kept for you.",
  "sources.saved": "Source directories saved",
  "health.ok": "No problems found.",
  "health.unreadable": "Skill file could not be read: {path} (skipped)",
  "health.rootProblem": "Source directory problem: {path}",
  "health.rootMissing": "Source directory does not exist: {path}",
  "health.catalog": "The skill catalog could not be read",
  "health.mcp": "The MCP inventory could not be read",
  "health.more": "{count} more unreadable skill files",
  "health.unknown": "Discovery reported a problem",
  "health.raw": "Raw details",
  "health.copyPath": "Copy path",
  "health.viewConflicts": "View {count} duplicate names",
  "health.viewIneffective": "View {count} off-but-not-applied",
  "health.editSources": "Edit source directories",
  "skills.option.count": "{label} ({count})",
  "sources.removeShort": "Remove",
  "skills.filterStatus.ineffectiveAria": "Off — not applied",
  "skills.copyNameAction": "Copy skill name",
  "conflicts.clearSearch": "Clear search",
  "conflicts.emptySearch": "No matching duplicate names.",
  "skills.provider.nearerLayer": "a nearer registry layer",
  "skills.selectAllLabel": "Select all filtered results ({count})",
  "alerts.button": "{count} attention needed",
  "alerts.menu": "Needs attention",
  "alerts.unreadable": "{count} skill files could not be read",
  "alerts.otherDiscovery": "{count} discovery errors",
  "alerts.missingRoot": "Source directory does not exist: {path}",
  "alerts.ineffective": "{count} off but not applied",
  "filters.button": "Filters",
  "filters.buttonActive": "Filters, {count} active",
  "filters.panel": "Filters",
  "filters.done": "Done"
};

// src/client/i18n/page.zh.js
var UI_ZH = {
  "tab.label": "技能与 MCP",
  "page.title": "技能与 MCP 管理",
  "page.subtitle": "查看来源与状态，批量整理技能开关。",
  "page.directory": "页面",
  "page.skills": "技能",
  "page.mcp": "MCP",
  "page.empty": "此插件没有启用任何页面组件。",
  "sidebar.label": "技能与 MCP",
  "entryMode.label": "页面入口",
  "entryMode.sidebar": "侧边栏 + 插件页（推荐）",
  "entryMode.settings": "仅插件页",
  "entryMode.hint": "切换后立即生效；关闭后仍可从「插件」页进入。",
  "page.refresh": "刷新",
  "page.loading": "正在读取宿主状态…",
  "page.section.skills": "技能",
  "page.section.conflicts": "冲突",
  "page.section.mcp": "MCP 服务器",
  "page.section.config": "发现配置",
  "status.applied": "已生效",
  "status.restartRequired": "已保存，重启宿主后生效",
  "status.refused": "已被拒绝",
  "status.unchanged": "无需更改",
  "status.working": "处理中…",
  "status.stale": "状态已过期，正在重新读取",
  "status.staleRetry": "状态已过期，已重新读取并重试",
  "error.load": "无法读取宿主状态。",
  "error.loadDetail": "无法读取宿主状态：{reason}",
  "error.retry": "重试",
  "error.write": "写入未成功：{reason}",
  "error.unavailable": "管理接口不可用（宿主未挂载该端点）。",
  "empty.skills": "没有发现任何技能。请在「来源与设置」中检查来源目录。",
  "empty.conflicts": "没有同名冲突。",
  "empty.mcp": "还没有配置 MCP 服务器。",
  "empty.search": "没有匹配「{query}」的技能。",
  "skills.count": "共 {count} 个技能",
  "skills.disabledCount": "已关闭 {count} 个",
  "skills.ineffectiveCount": "{count} 个未能真正关闭",
  "skills.search": "搜索技能",
  "skills.searchPlaceholder": "搜索名称、描述、分类、来源或路径",
  "skills.filterRoot": "按来源筛选",
  "skills.filterRootAll": "全部来源",
  "skills.group.expand": "展开分组",
  "skills.group.collapse": "收起分组",
  "skills.group.count": "{count} 个",
  "skills.uncategorised": "未分类",
  "skills.toggle.enable": "启用「{name}」",
  "skills.toggle.disable": "关闭「{name}」",
  "skills.state.enabled": "已启用",
  "skills.state.disabled": "已关闭",
  "skills.state.shadowed": "仍由 {provider} 提供",
  "skills.state.shadowedHint": "该技能由更近的注册表层提供，本插件无法关闭它。它对模型仍然可见。",
  "skills.state.ineffective": "关闭未生效",
  "skills.field.path": "文件",
  "skills.field.root": "根目录",
  "skills.field.category": "分类",
  "skills.field.provider": "提供方",
  "skills.field.rank": "优先级",
  "skills.field.model": "模型可调用",
  "skills.field.user": "用户可调用",
  "skills.bulk.disableGroup": "关闭该分组全部技能",
  "skills.bulk.enableGroup": "启用该分组全部技能",
  "skills.bulk.result": "成功 {ok} 个，失败 {failed} 个",
  "conflicts.count": "{count} 处同名冲突",
  "conflicts.policy": "当前策略：{policy}",
  "conflicts.policy.firstWins": "先到先得（靠前的来源胜出）",
  "conflicts.policy.error": "报错（同名技能整组撤下）",
  "conflicts.winner": "生效",
  "conflicts.loser": "被覆盖",
  "conflicts.resolvable": "可解决",
  "conflicts.unresolvable": "本插件无法改变",
  "conflicts.needsPolicy": "需调整策略",
  "conflicts.explain.firstWins": "先到先得：来源目录顺序决定胜者，排在前面的文件生效。",
  "conflicts.explain.error": "报错：同名技能不会出现在目录中，调用方不会读到错的那一份。",
  "mcp.count": "{count} 个服务器",
  "mcp.add": "添加服务器",
  "mcp.edit": "编辑",
  "mcp.remove": "删除",
  "mcp.cancel": "取消",
  "mcp.confirmRemove": "确定删除「{name}」？",
  "mcp.toggle.enable": "启用「{name}」",
  "mcp.toggle.disable": "关闭「{name}」",
  "mcp.reregister": "重新注册工具",
  "mcp.reregister.hint": "重新连接该服务器并重新注册它的工具，无需重启宿主",
  "mcp.field.serverName": "名称",
  "mcp.field.transport": "传输方式",
  "mcp.field.command": "命令",
  "mcp.field.args": "参数（每行一个）",
  "mcp.field.env": "环境变量",
  "mcp.field.cwd": "工作目录",
  "mcp.field.url": "地址",
  "mcp.field.headers": "请求头",
  "mcp.field.timeout": "调用超时（毫秒）",
  "mcp.field.failOnStartup": "启动失败即报错",
  "mcp.target": "目标",
  "mcp.phase": "状态",
  "mcp.tools.count": "{count} 个工具",
  "mcp.tools.none": "无工具",
  "mcp.tools.list": "已注册工具",
  "mcp.declared.own": "本插件配置",
  "mcp.declared.external": "外部层配置",
  "mcp.readonly.managementRequired": "该行由 DSH 自身管理，不能从这里改动",
  "mcp.readonly.unaddressable": "该行不在可管理的配置层中",
  "mcp.external.immutable": "外部层的服务器只能开关，不能在这里改配置或删除",
  "mcp.unavailable": "本机未安装 MCP 客户端，无法连接服务器",
  "mcp.managerUnavailable": "本机没有插件管理器，只能查看不能开关",
  "mcp.nameInvalid": "名称只能包含字母、数字、下划线或连字符，长度 1–32",
  "mcp.nameDuplicate": "名称「{name}」已被占用",
  "mcp.secretMasked": "已隐藏（保存时保留原值）",
  "mcp.hint.stdio": "参数与环境变量每行一个；掩码的密钥在保存时保留原值。",
  "mcp.hint.http": "请求头每行一个 KEY: VALUE；掩码的密钥在保存时保留原值。",
  "mcp.save": "保存",
  "mcp.create": "添加",
  "mcp.import.button": "导入 JSON",
  "mcp.import.title": "MCP JSON",
  "mcp.import.submit": "导入",
  "mcp.import.unnamed": "文档",
  "mcp.import.hint": "粘贴一台服务器的 mcpServers（或 servers）文档，然后给它起名。名称必填（它会成为 mcp__<name>__ 工具前缀）；备注可选，显示在列表里，用来区分相似的服务器。支持 stdio 与 streamable-http，不支持 sse。值里可以用 ${credential:NAME} 引用凭据，保存前会校验该凭据已配置。",
  "mcp.import.placeholder": '{\n  "mcpServers": {\n    "bing-search": {\n      "command": "npx",\n      "args": ["-y", "bing-cn-mcp"]\n    }\n  }\n}',
  "mcp.import.nameRequired": "名称不能为空",
  "mcp.field.note": "备注（可选）",
  "config.roots": "技能根目录",
  "config.rootsHint": "绝对路径，每行一个。",
  "config.rootsMissing": "根目录 {path} 不存在或不是目录",
  "config.maxDepth": "最大深度",
  "config.rank": "优先级",
  "config.duplicatePolicy": "同名冲突策略",
  "config.includeHidden": "包含隐藏目录",
  "config.includeFlatRootFiles": "包含根目录下的平铺文件",
  "config.watch": "文件监视",
  "config.watchDebounceMs": "刷新延迟（毫秒）",
  "config.providerName": "提供方名称",
  "config.writeAccess": "写操作校验",
  "config.writeAccessHint": "同源：只接受本页发起的写请求。仅本机回环：还要求请求来自本机。",
  "writeAccessSameOrigin": "同源（默认）",
  "writeAccessLoopback": "仅本机回环",
  "config.editHint": "修改立即生效，无需重启。重置会恢复组合行里的取值。",
  "config.reset": "恢复默认",
  "config.policyHint": "同名技能由多个文件提供时如何取舍。",
  "config.rootsHintPage": "绝对路径，每行一个。清空后恢复组合行的默认值。",
  "config.save": "保存配置",
  "config.saved": "配置已保存",
  "config.dirty": "有未保存的修改",
  "common.copy": "复制",
  "common.copied": "已复制",
  "common.copyFailed": "复制失败",
  "common.dismiss": "关闭提示",
  "common.yes": "是",
  "common.no": "否",
  "common.cancelFor": "取消：{name}",
  "page.updated": "更新于 {time}",
  "page.refreshing": "正在刷新…",
  "page.unknown": "该页面组件没有提供界面（{id}）。",
  "page.emptyHint": "页面组件重新启用后标签会恢复；入口位置与发现规则可在「来源与设置」中调整。",
  "page.crash": "此部分渲染失败。",
  "page.crashHint": "请刷新页面；若仍然失败，请查看浏览器控制台。",
  "page.reload": "重新加载",
  "skills.subnav.label": "技能子视图",
  "skills.subnav.list": "技能清单",
  "skills.filters.clear": "清除筛选",
  "skills.filterStatus": "按状态筛选",
  "skills.filterStatus.all": "全部",
  "skills.filterStatus.enabled": "已启用",
  "skills.filterStatus.disabled": "已关闭",
  "skills.filterStatus.ineffective": "未生效",
  "skills.expandAll": "展开全部",
  "skills.collapseAll": "收起全部",
  "skills.bulk.menu": "批量…",
  "skills.bulk.menuLabel": "批量操作：{group}",
  "skills.bulk.menuList": "批量操作",
  "skills.viewConflicts": "查看冲突",
  "skills.copyPath": "复制文件路径：{name}",
  "empty.skillsHint": "可在「发现配置」中添加或修正根目录，然后刷新。",
  "empty.searchHint": "清除搜索或筛选后再试。",
  "empty.filter": "没有符合当前筛选的技能。",
  "empty.mcpHint": "添加服务器，或粘贴现有客户端的 JSON 配置。",
  "conflicts.search": "搜索冲突技能",
  "conflicts.emptyHint": "多个根目录提供同名技能时会列在这里，并说明谁生效及原因。",
  "conflicts.rootOrder": "根目录 #{index}",
  "conflicts.action.reorder": "打开来源与设置",
  "conflicts.action.policy": "更改冲突策略",
  "conflicts.unresolvableHint": "该名字由更近的注册表层提供，调整本插件的根目录或策略不会改变结果。",
  "conflicts.losers.more": "还有 {count} 个被覆盖的文件",
  "mcp.expand": "展开详情",
  "mcp.collapse": "收起详情",
  "mcp.search": "搜索服务器",
  "mcp.searchPlaceholder": "按名称、备注、目标或工具搜索",
  "mcp.filter.status": "按状态筛选",
  "mcp.filter.all": "全部服务器",
  "mcp.filter.connected": "已连接",
  "mcp.filter.problem": "需要关注",
  "mcp.filter.disabled": "已关闭",
  "mcp.emptyFilter": "没有符合当前筛选的服务器。",
  "mcp.status.connected": "已连接",
  "mcp.status.connecting": "连接中",
  "mcp.status.failed": "连接失败",
  "mcp.status.disconnected": "未连接",
  "mcp.status.pendingRestart": "已保存，待重启生效",
  "mcp.statusHint.failed": "连接失败。可点「重新注册工具」重试；若仍失败，请编辑配置检查命令、地址或凭据。",
  "mcp.statusHint.disconnected": "已启用，但宿主里没有运行中的实例。若保存时提示需要重启，请重启宿主。",
  "mcp.statusHint.noTools": "已连接，但这个服务器没有发布任何工具。",
  "mcp.phase.pending": "启动中",
  "mcp.phase.loading": "加载中",
  "mcp.phase.active": "运行中",
  "mcp.phase.failed": "失败",
  "mcp.phase.unloading": "卸载中",
  "mcp.phase.none": "未运行",
  "mcp.form.editTitle": "编辑服务器：{name}",
  "mcp.form.nameHint": "名称会成为 mcp__<name>__ 工具前缀；只能包含字母、数字、下划线或连字符，长度 1–32。",
  "mcp.form.advanced": "高级连接选项",
  "mcp.form.advancedHint": "不常用，留空即使用客户端默认值。",
  "mcp.field.timeoutHint": "单次工具调用的超时时间（毫秒）。",
  "mcp.field.failOnStartupHint": "保存后用于下次宿主启动；对本次运行中的挂载，宿主始终按启动失败即报错处理。",
  "mcp.field.reconnectPreserved": "已保留导入配置中的自动重连设置",
  "mcp.hint.credentials": "值里可用 ${credential:NAME} 引用宿主凭据；保存前会检查凭据已配置。",
  "mcp.urlInvalid": "地址必须是完整的 http(s) URL",
  "mcp.timeoutInvalid": "超时必须是正整数（毫秒）",
  "mcp.remove.confirmLabel": "确认删除：{name}",
  "mcp.remove.warning": "删除后该服务器的工具会立即消失，它的配置与备注也会删除，且无法撤销。",
  "mcp.tools.filter": "过滤工具",
  "mcp.tools.filterPlaceholder": "按名称或描述过滤工具",
  "mcp.tools.showMore": "显示更多（剩余 {count} 个）",
  "mcp.tools.showing": "已显示 {shown} / 共 {total} 个工具",
  "mcp.tools.noMatch": "没有匹配的工具",
  "mcp.tools.copyName": "复制工具名：{name}",
  "mcp.copyTarget": "复制目标：{name}",
  "mcp.import.multiError": "一次只能导入一台服务器；含多台的文档请拆开逐台导入。",
  "mcp.error.commandNotFound": "找不到命令「{command}」。请安装它、在命令里写完整路径，或先关闭服务器再保存。",
  "mcp.error.credentialMissing": "凭据「{name}」尚未配置。请先在宿主凭据库中配置它，或先关闭服务器再保存。",
  "mcp.error.nameDuplicate": "名称「{name}」已被占用，请换一个名称。",
  "mcp.error.generic": "未保存，请查看原因。",
  "config.group.scope": "发现范围",
  "config.group.conflicts": "冲突与监视",
  "config.group.advanced": "高级与安全",
  "config.rootsStatus": "根目录状态",
  "config.rootSkillCount": "{count} 个技能",
  "config.rootMissingShort": "不存在或不是目录",
  "config.error.number": "请输入数字。",
  "config.error.integer": "请输入整数。",
  "config.error.range": "请输入 {min}–{max} 之间的整数。",
  "config.error.min": "不能小于 {min}。",
  "config.error.required": "不能为空。",
  "config.error.invalid": "值无效。",
  "config.fieldSaving": "保存中…",
  "config.fieldSaved": "已保存",
  "config.fieldFailed": "保存失败",
  "config.conflictsLink": "查看 {count} 处冲突",
  "config.fallbackHint": "当前没有启用「技能」页面组件，发现配置在这里单独显示。",
  "config.entrySection": "入口与外观",
  "error.loadTitle": "无法读取宿主状态",
  "error.refreshFailed": "刷新失败，显示的是上次读取的状态。",
  "error.network": "无法连接到宿主。请确认宿主仍在运行后重试。",
  "error.timeout": "宿主响应超时，请重试。",
  "error.version": "宿主状态版本不受支持（{version}）。",
  "error.technical": "技术详情",
  "error.stale": "状态再次过期，已重新读取，请重试刚才的操作。",
  "error.writeUnknown": "写入结果未知；已重新读取宿主状态，请确认后再决定是否重试。",
  "error.discoveryTitle": "发现过程中的问题",
  "error.retryAction": "重试操作",
  "readOnlyDetail": "宿主没有可写的设置提供方。可以查看状态，但不能修改开关、服务器或配置。",
  "entryMode.section": "入口与外观",
  "mcp.error.mcpClientUnavailable": "本机未安装 MCP 客户端，无法启动该服务器。",
  "mcp.error.providerUnwritable": "宿主设置提供器无法持久化写入，本次修改未保存。",
  "mcp.error.configInvalid": "服务器配置无效。请检查命令、地址、参数、环境变量或请求头后重试。",
  "mcp.error.templateInvalid": "「{serverName}」的凭据模板格式错误；请使用 ${credential:NAME}。",
  "mcp.error.importUnnamed": "导入的每台服务器都必须有非空名称。",
  "settings.trigger": "来源与设置",
  "settings.triggerUnsaved": "来源与设置（有未保存的修改）",
  "settings.title": "来源与设置",
  "settings.backToSkills": "返回技能",
  "settings.backToMcp": "返回 MCP",
  "settings.health": "健康检查",
  "settings.sources": "来源目录",
  "settings.discovery": "发现规则",
  "settings.conflicts": "同名冲突",
  "settings.entry": "页面入口",
  "settings.advanced": "高级选项",
  "settings.advancedHint": "通常不需要修改。",
  "skills.subnav.conflicts": "冲突",
  "skills.source.builtin": "内置",
  "skills.filterCategory": "按分类筛选",
  "skills.filterCategoryAll": "全部分类",
  "skills.table.caption": "技能清单，共 {total} 个，当前显示前 {shown} 个",
  "skills.table.skill": "技能",
  "skills.table.status": "状态",
  "skills.table.source": "来源",
  "skills.table.toggle": "开关",
  "skills.table.select": "选择",
  "skills.selectAll": "全选当前筛选结果（{count} 个）",
  "skills.selectRow": "选择「{name}」",
  "skills.toggle.cancelDisable": "取消关闭「{name}」",
  "skills.state.ineffectiveExplain": "关闭未生效：仍由 {provider} 提供。该技能由更近的注册表层提供，本插件无法覆盖它。",
  "skills.state.conflict": "同名冲突",
  "skills.copyName": "复制技能名：{name}",
  "skills.detail.conflict": "同名冲突：共 {count} 个文件提供此技能，当前生效的是此文件。",
  "skills.detail.advanced": "高级信息",
  "skills.footer.showing": "已显示 {shown} / {total}",
  "skills.showMore": "显示更多（剩余 {count} 个）",
  "skills.searchBroad": "结果较多（{count} 个）；继续输入可缩小范围。",
  "skills.alert.conflicts": "{count} 处同名冲突",
  "skills.alert.unreadable": "{count} 个技能文件无法读取",
  "skills.alert.discovery": "{count} 个发现错误",
  "skills.alert.missingRoots": "{count} 个来源目录不存在",
  "skills.alert.ineffective": "{count} 个关闭未生效",
  "bulk.region": "批量操作",
  "bulk.selected": "已选 {count} 个",
  "bulk.selectedScope": "已选 {selected} / 当前筛选 {total}",
  "bulk.enable": "启用所选（{count}）",
  "bulk.disable": "关闭所选（{count}）",
  "bulk.clear": "清除选择",
  "bulk.confirm.title": "关闭所选 {count} 个技能？",
  "bulk.confirm.skip": "{count} 个已是关闭状态，将跳过。",
  "bulk.confirm.note": "关闭只影响模型与用户的调用，不会修改或删除 SKILL.md 文件；操作后可以撤销。",
  "bulk.confirm.confirm": "确认关闭 {count} 个",
  "bulk.cancel": "取消",
  "bulk.saving": "处理中…",
  "skills.bulk.resultOk": "已关闭 {count} 个技能",
  "skills.bulk.resultEnabled": "已启用 {count} 个技能",
  "skills.bulk.resultIneffective": "已记录关闭 {ok} 个，其中 {ineffective} 个未生效",
  "skills.bulk.resultPartial": "已关闭 {ok} 个，{failed} 个失败",
  "skills.bulk.resultPartialIneffective": "已记录关闭 {ok} 个，{failed} 个失败，{ineffective} 个未生效",
  "skills.bulk.resultPartialEnabled": "已启用 {ok} 个，{failed} 个失败",
  "skills.toggledOff": "已关闭「{name}」",
  "skills.toggledOn": "已启用「{name}」",
  "skills.uneffectiveNotice": "已记录关闭，但未生效：仍由 {provider} 提供。",
  "skills.undo": "撤销",
  "skills.undoAria": "撤销上一次操作",
  "skills.undone": "已撤销",
  "skills.undoFailed": "撤销失败：{reason}",
  "skills.notice.tech": "技术详情",
  "conflicts.total": "共 {count} 处同名冲突",
  "conflicts.useThis": "改用此文件",
  "conflicts.preview.title": "改用「{root}」的文件？",
  "conflicts.preview.move": "将来源目录 {root} 移到第 1 位（当前第 {index} 位）。该顺序对所有同名技能生效。",
  "conflicts.preview.winner": "调整后，由 {path} 生效。",
  "conflicts.preview.others": "还会改变其他 {count} 处同名冲突的结果：{names}",
  "conflicts.preview.noOthers": "不会影响其他同名冲突。",
  "conflicts.preview.note": "来源目录顺序是全局设置，会影响所有同名技能。",
  "conflicts.confirmMove": "确认调整",
  "conflicts.cancel": "取消",
  "conflicts.error": "调整失败：{reason}",
  "conflicts.applied": "已将 {root} 移到最前",
  "conflicts.errorPolicyHint": "当前策略为报错：同名技能会被整组撤下；请先在来源与设置中改为先到先得。",
  "conflicts.externalHint": "该冲突涉及外部来源或不同优先级的提供方，调整来源顺序可能无效。",
  "conflicts.openSettings": "打开来源与设置",
  "sources.hint": "排在前面的目录优先；同名技能会采用靠前来源的文件。",
  "sources.status": "存在 · {count} 个技能",
  "sources.missing": "目录不存在",
  "sources.pending": "保存后检查",
  "sources.moveUp": "上移来源目录 {path}",
  "sources.moveDown": "下移来源目录 {path}",
  "sources.remove": "移除来源目录 {path}",
  "sources.addPlaceholder": "/绝对路径/到/skills",
  "sources.addLabel": "来源目录路径",
  "sources.add": "添加",
  "sources.error.empty": "路径不能为空。",
  "sources.error.absolute": "请输入绝对路径（以 / 或 X:/ 开头）。",
  "sources.error.duplicate": "该路径已在列表中。",
  "sources.error.last": "至少保留 1 个来源目录。",
  "sources.unsaved": "未保存的修改",
  "sources.save": "保存来源目录",
  "sources.saving": "保存中…",
  "sources.cancel": "取消",
  "sources.saveFailed": "保存失败，修改已保留：{reason}",
  "sources.serverChanged": "来源目录已在别处更新。",
  "sources.reload": "重新载入",
  "sources.keepMine": "保留我的修改",
  "sources.draftKept": "来源目录的修改尚未保存，已为你保留。",
  "sources.saved": "来源目录已保存",
  "health.ok": "未发现问题。",
  "health.unreadable": "技能文件无法读取：{path}，已跳过",
  "health.rootProblem": "来源目录问题：{path}",
  "health.rootMissing": "来源目录不存在：{path}",
  "health.catalog": "技能目录读取失败",
  "health.mcp": "MCP 清单读取失败",
  "health.more": "还有 {count} 个无法读取的技能文件",
  "health.unknown": "发现过程报告了问题",
  "health.raw": "原始信息",
  "health.copyPath": "复制路径",
  "health.viewConflicts": "查看 {count} 处同名冲突",
  "health.viewIneffective": "查看 {count} 个关闭未生效",
  "health.editSources": "编辑来源目录",
  "skills.option.count": "{label}（{count}）",
  "sources.removeShort": "移除",
  "skills.filterStatus.ineffectiveAria": "关闭未生效",
  "skills.copyNameAction": "复制技能名",
  "conflicts.clearSearch": "清除搜索",
  "conflicts.emptySearch": "没有匹配的冲突技能。",
  "skills.provider.nearerLayer": "更近的注册表层",
  "skills.selectAllLabel": "全选当前筛选结果（{count} 个）",
  "alerts.button": "{count} 个需要关注的问题",
  "alerts.menu": "需要关注",
  "alerts.unreadable": "{count} 个技能文件无法读取",
  "alerts.otherDiscovery": "{count} 个发现错误",
  "alerts.missingRoot": "来源目录不存在：{path}",
  "alerts.ineffective": "{count} 个关闭未生效",
  "filters.button": "筛选",
  "filters.buttonActive": "筛选，{count} 项生效",
  "filters.panel": "筛选",
  "filters.done": "完成"
};

// src/client/i18n/index.js
var en2 = { ...en, ...UI_EN };
var zh2 = { ...zh, ...UI_ZH };
var pageKeys = Object.keys(UI_EN);

// src/client/index.js
var CSS_TAG_ID = "@lstions/dsh-skill-mcp-panel/client.css";
if (typeof document !== "undefined") {
  let tag;
  try {
    tag = document.querySelector('style[data-plugin-css="' + CSS_TAG_ID + '"]');
  } catch {
    tag = null;
  }
  if (tag === null || tag === void 0) {
    tag = document.createElement("style");
    tag.dataset.plugin = PACKAGE_NAME;
    tag.dataset.pluginCss = CSS_TAG_ID;
    tag.textContent = client_default;
    document.head.appendChild(tag);
  } else if (tag.textContent !== client_default) {
    tag.textContent = client_default;
  }
}
var inject = ["slots", "locale"];
function createEntryStore() {
  let mode;
  const listeners = /* @__PURE__ */ new Set();
  return {
    get() {
      return mode;
    },
    set(next) {
      if (next !== "sidebar" && next !== "settings") return;
      if (next === mode) return;
      mode = next;
      for (const listener of [...listeners]) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
  };
}
function SidebarEntryIcon(props) {
  const size = typeof props?.size === "number" ? props.size : 16;
  return h(
    "svg",
    { width: size, height: size, viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" },
    h("path", { d: "M2.5 4.5h11M2.5 8h7M2.5 11.5h9", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round" })
  );
}
function apply(ctx) {
  const t = ctx.locale.bind(NS);
  ctx.effect(() => ctx.locale.register(NS, { zh: zh2, en: en2 }), "skill-mcp-panel: dictionaries");
  const pageT = (key, params) => ctx.locale.bind(NS)(key, params);
  const entryStore = createEntryStore();
  const onState = (payload) => entryStore.set(payload?.config?.entryMode);
  let sharedRuntime;
  const runtime = () => {
    if (sharedRuntime === void 0) {
      sharedRuntime = createRuntime({ onState });
      if (typeof window !== "undefined" && typeof window.fetch === "function") sharedRuntime.actions.load();
    }
    return sharedRuntime;
  };
  if (typeof window !== "undefined" && typeof window.fetch === "function") runtime();
  const detailWrapper = (props) => {
    if (props?.subject !== void 0 && !isOurs(props.subject)) return null;
    const tt = props?.t ?? pageT;
    return h(ErrorBoundary, { t: tt }, h(PanelPage, { t: tt, fetchImpl: props?.fetchImpl, subject: props?.subject, surface: "detail", onState, runtime: runtime() }));
  };
  const wrapperFor = (surface) => (props) => {
    const tt = props?.t ?? pageT;
    return h(ErrorBoundary, { t: tt }, h(PanelPage, { t: tt, fetchImpl: props?.fetchImpl, subject: props?.subject, surface, onState, runtime: runtime() }));
  };
  ctx.slots.inject(
    "plugins.detail.section",
    () => ctx.slots.register(
      { name: "plugins.detail.section", id: NS + ".detail", order: 20, locale: NS, label: () => pageT("tab.label") },
      detailWrapper
    )
  );
  ctx.slots.inject(
    "settings.plugins.tab",
    () => ctx.slots.register(
      { name: "settings.plugins.tab", id: NS, order: 20, locale: NS, label: () => pageT("tab.label") },
      wrapperFor("settings")
    )
  );
  ctx.slots.inject(
    "plugins.tab",
    () => ctx.slots.register(
      { name: "plugins.tab", id: NS, order: 20, locale: NS, label: () => pageT("tab.label") },
      wrapperFor("tab")
    )
  );
  ctx.effect(() => {
    const stopMain = ctx.slots.inject("main", () => {
      const stopPage = ctx.slots.register(
        { name: "main", key: NS, locale: NS },
        wrapperFor("panel")
      );
      let stopIcon;
      const reconcile = () => {
        const wanted = entryStore.get() !== "settings";
        if (wanted && stopIcon === void 0) {
          stopIcon = ctx.slots.inject(
            "sidebar.panellist",
            () => ctx.slots.register(
              { name: "sidebar.panellist", id: NS, order: 40, locale: NS, label: () => pageT("sidebar.label") },
              SidebarEntryIcon
            )
          );
        } else if (!wanted && stopIcon !== void 0) {
          stopIcon();
          stopIcon = void 0;
        }
      };
      const unsubscribe = entryStore.subscribe(reconcile);
      reconcile();
      return () => {
        unsubscribe();
        if (stopIcon !== void 0) stopIcon();
        stopPage();
      };
    });
    return () => {
      if (typeof stopMain === "function") stopMain();
    };
  }, "skill-mcp-panel: sidebar entry");
  ctx.effect(() => () => {
    if (sharedRuntime !== void 0) sharedRuntime.dispose();
  }, "skill-mcp-panel: runtime");
}

    Object.defineProperty(module.exports, Symbol.toStringTag, { value: "Module" });
    return module.exports;
  },
});
