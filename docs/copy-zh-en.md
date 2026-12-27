# 页面文案对照（zh / en）

> 由 `src/client/i18n/page.zh.js` 与 `page.en.js` 同步生成：技能管理台（平铺清单/批量确认撤销/冲突快捷修复/来源与设置）。
> 以下为页面字典（page.*）全部键；`card.*.js` 的旧卡片字典键不在本表，仍合并注册。

## 页面键（399 个）

| 键 | 中文 | English |
|---|---|---|
| `tab.label` | 技能与 MCP | Skills & MCP |
| `page.title` | 技能与 MCP 管理 | Skill & MCP management |
| `page.subtitle` | 查看来源与状态，批量整理技能开关。 | Inspect sources and status, and organize skill switches in bulk. |
| `page.directory` | 页面 | Pages |
| `page.skills` | 技能 | Skills |
| `page.mcp` | MCP | MCP |
| `page.empty` | 此插件没有启用任何页面组件。 | No page components are enabled for this plugin. |
| `sidebar.label` | 技能与 MCP | Skills & MCP |
| `entryMode.label` | 页面入口 | Page entry |
| `entryMode.sidebar` | 侧边栏 + 插件页（推荐） | Sidebar + Plugins page (recommended) |
| `entryMode.settings` | 仅插件页 | Plugins page only |
| `entryMode.hint` | 切换后立即生效；关闭后仍可从「插件」页进入。 | Takes effect immediately; when off, the page stays reachable from the Plugins page. |
| `page.refresh` | 刷新 | Refresh |
| `page.loading` | 正在读取宿主状态… | Reading host state… |
| `page.section.skills` | 技能 | Skills |
| `page.section.conflicts` | 冲突 | Conflicts |
| `page.section.mcp` | MCP 服务器 | MCP servers |
| `page.section.config` | 发现配置 | Discovery settings |
| `status.applied` | 已生效 | Applied |
| `status.restartRequired` | 已保存，重启宿主后生效 | Saved — takes effect after the host restarts |
| `status.refused` | 已被拒绝 | Refused |
| `status.unchanged` | 无需更改 | No change needed |
| `status.working` | 处理中… | Working… |
| `status.stale` | 状态已过期，正在重新读取 | State was stale; re-reading |
| `status.staleRetry` | 状态已过期，已重新读取并重试 | State was stale; re-read and retried |
| `error.load` | 无法读取宿主状态。 | The host state could not be read. |
| `error.loadDetail` | 无法读取宿主状态：{reason} | The host state could not be read: {reason} |
| `error.retry` | 重试 | Retry |
| `error.write` | 写入未成功：{reason} | The write did not succeed: {reason} |
| `error.unavailable` | 管理接口不可用（宿主未挂载该端点）。 | The management endpoint is unavailable on this host. |
| `empty.skills` | 没有发现任何技能。请在「来源与设置」中检查来源目录。 | No skills were discovered. Check the source directories under Sources & settings. |
| `empty.conflicts` | 没有同名冲突。 | No duplicate skill names. |
| `empty.mcp` | 还没有配置 MCP 服务器。 | No MCP servers are configured yet. |
| `empty.search` | 没有匹配「{query}」的技能。 | No skills match “{query}”. |
| `skills.count` | 共 {count} 个技能 | {count} skills |
| `skills.disabledCount` | 已关闭 {count} 个 | {count} disabled |
| `skills.ineffectiveCount` | {count} 个未能真正关闭 | {count} could not be fully disabled |
| `skills.search` | 搜索技能 | Search skills |
| `skills.searchPlaceholder` | 搜索名称、描述、分类、来源或路径 | Search name, description, category, source, or path |
| `skills.filterRoot` | 按来源筛选 | Filter by source |
| `skills.filterRootAll` | 全部来源 | All sources |
| `skills.group.expand` | 展开分组 | Expand group |
| `skills.group.collapse` | 收起分组 | Collapse group |
| `skills.group.count` | {count} 个 | {count} |
| `skills.uncategorised` | 未分类 | Uncategorized |
| `skills.toggle.enable` | 启用「{name}」 | Enable “{name}” |
| `skills.toggle.disable` | 关闭「{name}」 | Disable “{name}” |
| `skills.state.enabled` | 已启用 | On |
| `skills.state.disabled` | 已关闭 | Off |
| `skills.state.shadowed` | 仍由 {provider} 提供 | Still served by {provider} |
| `skills.state.shadowedHint` | 该技能由更近的注册表层提供，本插件无法关闭它。它对模型仍然可见。 | A nearer registry layer provides this skill, so this plugin cannot turn it off. The model can still see it. |
| `skills.state.ineffective` | 关闭未生效 | Off — not applied |
| `skills.field.path` | 文件 | File |
| `skills.field.root` | 根目录 | Root |
| `skills.field.category` | 分类 | Category |
| `skills.field.provider` | 提供方 | Provider |
| `skills.field.rank` | 优先级 | Rank |
| `skills.field.model` | 模型可调用 | Model-invocable |
| `skills.field.user` | 用户可调用 | User-invocable |
| `skills.bulk.disableGroup` | 关闭该分组全部技能 | Disable every skill in this group |
| `skills.bulk.enableGroup` | 启用该分组全部技能 | Enable every skill in this group |
| `skills.bulk.result` | 成功 {ok} 个，失败 {failed} 个 | {ok} succeeded, {failed} failed |
| `conflicts.count` | {count} 处同名冲突 | {count} duplicate names |
| `conflicts.policy` | 当前策略：{policy} | Current policy: {policy} |
| `conflicts.policy.firstWins` | 先到先得（靠前的来源胜出） | First wins (the earlier source wins) |
| `conflicts.policy.error` | 报错（同名技能整组撤下） | Error (the name is withheld entirely) |
| `conflicts.winner` | 生效 | In effect |
| `conflicts.loser` | 被覆盖 | Overridden |
| `conflicts.resolvable` | 可解决 | Resolvable |
| `conflicts.unresolvable` | 本插件无法改变 | Cannot be changed here |
| `conflicts.needsPolicy` | 需调整策略 | Policy change needed |
| `conflicts.explain.firstWins` | 先到先得：来源目录顺序决定胜者，排在前面的文件生效。 | First wins: source directory order decides the winner; the earlier file is in effect. |
| `conflicts.explain.error` | 报错：同名技能不会出现在目录中，调用方不会读到错的那一份。 | Error: the duplicate name is absent from the catalog, so a caller never acts on the wrong file. |
| `mcp.count` | {count} 个服务器 | {count} servers |
| `mcp.add` | 添加服务器 | Add server |
| `mcp.edit` | 编辑 | Edit |
| `mcp.remove` | 删除 | Remove |
| `mcp.cancel` | 取消 | Cancel |
| `mcp.confirmRemove` | 确定删除「{name}」？ | Remove “{name}”? |
| `mcp.toggle.enable` | 启用「{name}」 | Enable “{name}” |
| `mcp.toggle.disable` | 关闭「{name}」 | Disable “{name}” |
| `mcp.reregister` | 重新注册工具 | Re-register tools |
| `mcp.reregister.hint` | 重新连接该服务器并重新注册它的工具，无需重启宿主 | Reconnect this server and register its tools again, without restarting the host |
| `mcp.field.serverName` | 名称 | Name |
| `mcp.field.transport` | 传输方式 | Transport |
| `mcp.field.command` | 命令 | Command |
| `mcp.field.args` | 参数（每行一个） | Arguments (one per line) |
| `mcp.field.env` | 环境变量 | Environment variables |
| `mcp.field.cwd` | 工作目录 | Working directory |
| `mcp.field.url` | 地址 | URL |
| `mcp.field.headers` | 请求头 | Headers |
| `mcp.field.timeout` | 调用超时（毫秒） | Tool call timeout (ms) |
| `mcp.field.failOnStartup` | 启动失败即报错 | Fail on startup error |
| `mcp.target` | 目标 | Target |
| `mcp.phase` | 状态 | Phase |
| `mcp.tools.count` | {count} 个工具 | {count} tools |
| `mcp.tools.none` | 无工具 | No tools |
| `mcp.tools.list` | 已注册工具 | Registered tools |
| `mcp.declared.own` | 本插件配置 | Configured here |
| `mcp.declared.external` | 外部层配置 | Configured by an outer layer |
| `mcp.readonly.managementRequired` | 该行由 DSH 自身管理，不能从这里改动 | The harness manages this row; it cannot be changed here |
| `mcp.readonly.unaddressable` | 该行不在可管理的配置层中 | This row is not in a manageable configuration layer |
| `mcp.external.immutable` | 外部层的服务器只能开关，不能在这里改配置或删除 | Servers from an outer layer can only be toggled, not edited or removed here |
| `mcp.unavailable` | 本机未安装 MCP 客户端，无法连接服务器 | The MCP client is not installed on this host, so servers cannot be connected |
| `mcp.managerUnavailable` | 本机没有插件管理器，只能查看不能开关 | No plugin manager on this host: servers can be listed but not toggled |
| `mcp.nameInvalid` | 名称只能包含字母、数字、下划线或连字符，长度 1–32 | A name may contain only letters, digits, underscores, or hyphens, 1–32 characters |
| `mcp.nameDuplicate` | 名称「{name}」已被占用 | The name “{name}” is already in use |
| `mcp.secretMasked` | 已隐藏（保存时保留原值） | Hidden — the stored value is kept on save |
| `mcp.hint.stdio` | 参数与环境变量每行一个；掩码的密钥在保存时保留原值。 | Arguments and environment are one entry per line; a masked secret keeps its stored value on save. |
| `mcp.hint.http` | 请求头每行一个 KEY: VALUE；掩码的密钥在保存时保留原值。 | Headers are one KEY: VALUE per line; a masked secret keeps its stored value on save. |
| `mcp.save` | 保存 | Save |
| `mcp.create` | 添加 | Add |
| `mcp.import.button` | 导入 JSON | Import JSON |
| `mcp.import.title` | MCP JSON | MCP JSON |
| `mcp.import.submit` | 导入 | Import |
| `mcp.import.unnamed` | 文档 | document |
| `mcp.import.hint` | 粘贴一台服务器的 mcpServers（或 servers）文档，然后给它起名。名称必填（它会成为 mcp__<name>__ 工具前缀）；备注可选，显示在列表里，用来区分相似的服务器。支持 stdio 与 streamable-http，不支持 sse。值里可以用 ${credential:NAME} 引用凭据，保存前会校验该凭据已配置。 | Paste ONE server's mcpServers (or servers) document, then name it. The name is required — it becomes the mcp__<name>__ tool prefix — and the note is shown in the list so similar servers stay distinguishable. stdio and streamable-http are supported; sse is not. Values may reference credentials as ${credential:NAME}; each reference is checked against the credential store before saving. |
| `mcp.import.placeholder` | {<br>  "mcpServers": {<br>    "bing-search": {<br>      "command": "npx",<br>      "args": ["-y", "bing-cn-mcp"]<br>    }<br>  }<br>} | {<br>  "mcpServers": {<br>    "bing-search": {<br>      "command": "npx",<br>      "args": ["-y", "bing-cn-mcp"]<br>    }<br>  }<br>} |
| `mcp.import.nameRequired` | 名称不能为空 | Name is required |
| `mcp.field.note` | 备注（可选） | Note (optional) |
| `config.roots` | 技能根目录 | Skill roots |
| `config.rootsHint` | 绝对路径，每行一个。 | Absolute paths, one per line. |
| `config.rootsMissing` | 根目录 {path} 不存在或不是目录 | The root {path} does not exist or is not a directory |
| `config.maxDepth` | 最大深度 | Max depth |
| `config.rank` | 优先级 | Rank |
| `config.duplicatePolicy` | 同名冲突策略 | Duplicate name policy |
| `config.includeHidden` | 包含隐藏目录 | Include hidden directories |
| `config.includeFlatRootFiles` | 包含根目录下的平铺文件 | Include flat files directly under a root |
| `config.watch` | 文件监视 | File watching |
| `config.watchDebounceMs` | 刷新延迟（毫秒） | Refresh delay (ms) |
| `config.providerName` | 提供方名称 | Provider name |
| `config.writeAccess` | 写操作校验 | Write access check |
| `config.writeAccessHint` | 同源：只接受本页发起的写请求。仅本机回环：还要求请求来自本机。 | same-origin accepts writes from this page; loopback additionally requires a loopback connection. |
| `writeAccessSameOrigin` | 同源（默认） | Same origin (default) |
| `writeAccessLoopback` | 仅本机回环 | Loopback only |
| `config.editHint` | 修改立即生效，无需重启。重置会恢复组合行里的取值。 | Changes apply immediately and need no restart. Reset restores the value from the composition row. |
| `config.reset` | 恢复默认 | Restore default |
| `config.policyHint` | 同名技能由多个文件提供时如何取舍。 | How a name provided by several files is resolved. |
| `config.rootsHintPage` | 绝对路径，每行一个。清空后恢复组合行的默认值。 | Absolute paths, one per line. Clearing the list restores the row default. |
| `config.save` | 保存配置 | Save settings |
| `config.saved` | 配置已保存 | Settings saved |
| `config.dirty` | 有未保存的修改 | Unsaved changes |
| `common.copy` | 复制 | Copy |
| `common.copied` | 已复制 | Copied |
| `common.copyFailed` | 复制失败 | Copy failed |
| `common.dismiss` | 关闭提示 | Dismiss |
| `common.yes` | 是 | Yes |
| `common.no` | 否 | No |
| `common.cancelFor` | 取消：{name} | Cancel: {name} |
| `page.updated` | 更新于 {time} | Updated at {time} |
| `page.refreshing` | 正在刷新… | Refreshing… |
| `page.unknown` | 该页面组件没有提供界面（{id}）。 | This page component provides no interface ({id}). |
| `page.emptyHint` | 页面组件重新启用后标签会恢复；入口位置与发现规则可在「来源与设置」中调整。 | Tabs return when a page component is enabled again; the entry location and discovery rules are in Sources & settings. |
| `page.crash` | 此部分渲染失败。 | This section failed to render. |
| `page.crashHint` | 请刷新页面；若仍然失败，请查看浏览器控制台。 | Refresh the page; if it persists, check the browser console. |
| `page.reload` | 重新加载 | Reload |
| `skills.subnav.label` | 技能子视图 | Skills views |
| `skills.subnav.list` | 技能清单 | Skill list |
| `skills.filters.clear` | 清除筛选 | Clear filters |
| `skills.filterStatus` | 按状态筛选 | Filter by status |
| `skills.filterStatus.all` | 全部 | All |
| `skills.filterStatus.enabled` | 已启用 | On |
| `skills.filterStatus.disabled` | 已关闭 | Off |
| `skills.filterStatus.ineffective` | 未生效 | Not applied |
| `skills.expandAll` | 展开全部 | Expand all |
| `skills.collapseAll` | 收起全部 | Collapse all |
| `skills.bulk.menu` | 批量… | Bulk… |
| `skills.bulk.menuLabel` | 批量操作：{group} | Bulk actions: {group} |
| `skills.bulk.menuList` | 批量操作 | Bulk actions |
| `skills.viewConflicts` | 查看冲突 | View conflicts |
| `skills.copyPath` | 复制文件路径：{name} | Copy file path: {name} |
| `empty.skillsHint` | 可在「发现配置」中添加或修正根目录，然后刷新。 | Add or fix a root under Discovery settings, then refresh. |
| `empty.searchHint` | 清除搜索或筛选后再试。 | Clear the search or filters and try again. |
| `empty.filter` | 没有符合当前筛选的技能。 | No skills match the current filters. |
| `empty.mcpHint` | 添加服务器，或粘贴现有客户端的 JSON 配置。 | Add a server, or paste an existing client's JSON configuration. |
| `conflicts.search` | 搜索冲突技能 | Search conflicts |
| `conflicts.emptyHint` | 多个根目录提供同名技能时会列在这里，并说明谁生效及原因。 | When several roots provide the same skill name, it is listed here with the winner and why. |
| `conflicts.rootOrder` | 根目录 #{index} | Root #{index} |
| `conflicts.action.reorder` | 打开来源与设置 | Open Sources & settings |
| `conflicts.action.policy` | 更改冲突策略 | Change duplicate policy |
| `conflicts.unresolvableHint` | 该名字由更近的注册表层提供，调整本插件的根目录或策略不会改变结果。 | A nearer registry layer owns this name; changing this plugin's roots or policy will not change the outcome. |
| `conflicts.losers.more` | 还有 {count} 个被覆盖的文件 | {count} more overridden files |
| `mcp.expand` | 展开详情 | Show details |
| `mcp.collapse` | 收起详情 | Hide details |
| `mcp.search` | 搜索服务器 | Search servers |
| `mcp.searchPlaceholder` | 按名称、备注、目标或工具搜索 | Search name, note, target, or tools |
| `mcp.filter.status` | 按状态筛选 | Filter by status |
| `mcp.filter.all` | 全部服务器 | All servers |
| `mcp.filter.connected` | 已连接 | Connected |
| `mcp.filter.problem` | 需要关注 | Needs attention |
| `mcp.filter.disabled` | 已关闭 | Disabled |
| `mcp.emptyFilter` | 没有符合当前筛选的服务器。 | No servers match the current filters. |
| `mcp.status.connected` | 已连接 | Connected |
| `mcp.status.connecting` | 连接中 | Connecting |
| `mcp.status.failed` | 连接失败 | Connection failed |
| `mcp.status.disconnected` | 未连接 | Not connected |
| `mcp.status.pendingRestart` | 已保存，待重启生效 | Saved — restart required |
| `mcp.statusHint.failed` | 连接失败。可点「重新注册工具」重试；若仍失败，请编辑配置检查命令、地址或凭据。 | The connection failed. Try Re-register tools; if it still fails, edit the configuration to check the command, URL, or credentials. |
| `mcp.statusHint.disconnected` | 已启用，但宿主里没有运行中的实例。若保存时提示需要重启，请重启宿主。 | Enabled, but no live instance exists in the host. If saving said a restart is required, restart the host. |
| `mcp.statusHint.noTools` | 已连接，但这个服务器没有发布任何工具。 | Connected, but this server published no tools. |
| `mcp.phase.pending` | 启动中 | Starting |
| `mcp.phase.loading` | 加载中 | Loading |
| `mcp.phase.active` | 运行中 | Running |
| `mcp.phase.failed` | 失败 | Failed |
| `mcp.phase.unloading` | 卸载中 | Unloading |
| `mcp.phase.none` | 未运行 | Not running |
| `mcp.form.editTitle` | 编辑服务器：{name} | Edit server: {name} |
| `mcp.form.nameHint` | 名称会成为 mcp__<name>__ 工具前缀；只能包含字母、数字、下划线或连字符，长度 1–32。 | The name becomes the mcp__<name>__ tool prefix: letters, digits, underscores, or hyphens, 1–32 characters. |
| `mcp.form.advanced` | 高级连接选项 | Advanced connection options |
| `mcp.form.advancedHint` | 不常用，留空即使用客户端默认值。 | Optional; leave blank to use the client defaults. |
| `mcp.field.timeoutHint` | 单次工具调用的超时时间（毫秒）。 | Timeout for one tool call in milliseconds. |
| `mcp.field.failOnStartupHint` | 保存后用于下次宿主启动；对本次运行中的挂载，宿主始终按启动失败即报错处理。 | Saved for the next host start; for live mounts this session the host always treats a startup failure as an error. |
| `mcp.field.reconnectPreserved` | 已保留导入配置中的自动重连设置 | Keeps the reconnect settings from the imported configuration |
| `mcp.hint.credentials` | 值里可用 ${credential:NAME} 引用宿主凭据；保存前会检查凭据已配置。 | Use ${credential:NAME} to reference a host credential; each reference is checked before saving. |
| `mcp.urlInvalid` | 地址必须是完整的 http(s) URL | URL must be an absolute http(s) URL |
| `mcp.timeoutInvalid` | 超时必须是正整数（毫秒） | Timeout must be a positive whole number (ms) |
| `mcp.remove.confirmLabel` | 确认删除：{name} | Confirm remove: {name} |
| `mcp.remove.warning` | 删除后该服务器的工具会立即消失，它的配置与备注也会删除，且无法撤销。 | Removing it takes its tools away immediately and deletes its configuration and note; it cannot be undone. |
| `mcp.tools.filter` | 过滤工具 | Filter tools |
| `mcp.tools.filterPlaceholder` | 按名称或描述过滤工具 | Filter tools by name or description |
| `mcp.tools.showMore` | 显示更多（剩余 {count} 个） | Show more ({count} remaining) |
| `mcp.tools.showing` | 已显示 {shown} / 共 {total} 个工具 | Showing {shown} of {total} tools |
| `mcp.tools.noMatch` | 没有匹配的工具 | No matching tools |
| `mcp.tools.copyName` | 复制工具名：{name} | Copy tool name: {name} |
| `mcp.copyTarget` | 复制目标：{name} | Copy target: {name} |
| `mcp.import.multiError` | 一次只能导入一台服务器；含多台的文档请拆开逐台导入。 | Import one server at a time; split a multi-server document into separate imports. |
| `mcp.error.commandNotFound` | 找不到命令「{command}」。请安装它、在命令里写完整路径，或先关闭服务器再保存。 | Command “{command}” was not found. Install it, use its full path, or disable the server before saving. |
| `mcp.error.credentialMissing` | 凭据「{name}」尚未配置。请先在宿主凭据库中配置它，或先关闭服务器再保存。 | Credential “{name}” is not configured. Store it in the host credential store, or disable the server before saving. |
| `mcp.error.nameDuplicate` | 名称「{name}」已被占用，请换一个名称。 | The name “{name}” is already in use; choose another. |
| `mcp.error.generic` | 未保存，请查看原因。 | Not saved — see the reason. |
| `config.group.scope` | 发现范围 | Discovery scope |
| `config.group.conflicts` | 冲突与监视 | Conflicts & watching |
| `config.group.advanced` | 高级与安全 | Advanced & security |
| `config.rootsStatus` | 根目录状态 | Root status |
| `config.rootSkillCount` | {count} 个技能 | {count} skills |
| `config.rootMissingShort` | 不存在或不是目录 | Missing or not a directory |
| `config.error.number` | 请输入数字。 | Enter a number. |
| `config.error.integer` | 请输入整数。 | Enter a whole number. |
| `config.error.range` | 请输入 {min}–{max} 之间的整数。 | Enter a whole number from {min} to {max}. |
| `config.error.min` | 不能小于 {min}。 | Must be at least {min}. |
| `config.error.required` | 不能为空。 | This field is required. |
| `config.error.invalid` | 值无效。 | Invalid value. |
| `config.fieldSaving` | 保存中… | Saving… |
| `config.fieldSaved` | 已保存 | Saved |
| `config.fieldFailed` | 保存失败 | Not saved |
| `config.conflictsLink` | 查看 {count} 处冲突 | View {count} conflicts |
| `config.fallbackHint` | 当前没有启用「技能」页面组件，发现配置在这里单独显示。 | The Skills page component is disabled, so discovery settings are shown here on their own. |
| `config.entrySection` | 入口与外观 | Entry & appearance |
| `error.loadTitle` | 无法读取宿主状态 | Could not load the host state |
| `error.refreshFailed` | 刷新失败，显示的是上次读取的状态。 | Refresh failed; showing the last loaded state. |
| `error.network` | 无法连接到宿主。请确认宿主仍在运行后重试。 | Could not reach the host. Check that it is running, then retry. |
| `error.timeout` | 宿主响应超时，请重试。 | The host took too long to respond. Retry. |
| `error.version` | 宿主状态版本不受支持（{version}）。 | The host state version {version} is not supported. |
| `error.technical` | 技术详情 | Technical details |
| `error.stale` | 状态再次过期，已重新读取，请重试刚才的操作。 | State changed again and was re-read; retry the action. |
| `error.writeUnknown` | 写入结果未知；已重新读取宿主状态，请确认后再决定是否重试。 | The write outcome is unknown; the state was re-read — check it before retrying. |
| `error.discoveryTitle` | 发现过程中的问题 | Discovery problems |
| `error.retryAction` | 重试操作 | Retry action |
| `readOnlyDetail` | 宿主没有可写的设置提供方。可以查看状态，但不能修改开关、服务器或配置。 | The host has no writable settings provider. You can view state, but cannot change switches, servers, or settings. |
| `entryMode.section` | 入口与外观 | Entry & appearance |
| `mcp.error.mcpClientUnavailable` | 本机未安装 MCP 客户端，无法启动该服务器。 | The MCP client is not installed on this host, so this server could not be started. |
| `mcp.error.providerUnwritable` | 宿主设置提供器无法持久化写入，本次修改未保存。 | The host's settings provider cannot persist writes, so this change was not saved. |
| `mcp.error.configInvalid` | 服务器配置无效。请检查命令、地址、参数、环境变量或请求头后重试。 | The server configuration is invalid. Check the command, URL, arguments, environment, or headers and try again. |
| `mcp.error.templateInvalid` | 「{serverName}」的凭据模板格式错误；请使用 ${credential:NAME}。 | The credential template in “{serverName}” is malformed. Use ${credential:NAME}. |
| `mcp.error.importUnnamed` | 导入的每台服务器都必须有非空名称。 | Each imported server needs a non-empty name. |
| `settings.trigger` | 来源与设置 | Sources & settings |
| `settings.triggerUnsaved` | 来源与设置（有未保存的修改） | Sources & settings (unsaved changes) |
| `settings.title` | 来源与设置 | Sources & settings |
| `settings.backToSkills` | 返回技能 | Back to Skills |
| `settings.backToMcp` | 返回 MCP | Back to MCP |
| `settings.health` | 健康检查 | Health check |
| `settings.sources` | 来源目录 | Source directories |
| `settings.discovery` | 发现规则 | Discovery rules |
| `settings.conflicts` | 同名冲突 | Duplicate names |
| `settings.entry` | 页面入口 | Page entry |
| `settings.advanced` | 高级选项 | Advanced options |
| `settings.advancedHint` | 通常不需要修改。 | Usually no changes needed. |
| `skills.subnav.conflicts` | 冲突 | Conflicts |
| `skills.source.builtin` | 内置 | Built-in |
| `skills.filterCategory` | 按分类筛选 | Filter by category |
| `skills.filterCategoryAll` | 全部分类 | All categories |
| `skills.table.caption` | 技能清单，共 {total} 个，当前显示前 {shown} 个 | Skill list, {total} total, showing the first {shown} |
| `skills.table.skill` | 技能 | Skill |
| `skills.table.status` | 状态 | Status |
| `skills.table.source` | 来源 | Source |
| `skills.table.toggle` | 开关 | Switch |
| `skills.table.select` | 选择 | Select |
| `skills.selectAll` | 全选当前筛选结果（{count} 个） | Select all filtered results ({count}) |
| `skills.selectRow` | 选择「{name}」 | Select “{name}” |
| `skills.toggle.cancelDisable` | 取消关闭「{name}」 | Cancel disable “{name}” |
| `skills.state.ineffectiveExplain` | 关闭未生效：仍由 {provider} 提供。该技能由更近的注册表层提供，本插件无法覆盖它。 | Off — not applied: still served by {provider}. A nearer registry layer provides it, so this plugin cannot override it. |
| `skills.state.conflict` | 同名冲突 | Duplicate name |
| `skills.copyName` | 复制技能名：{name} | Copy skill name: {name} |
| `skills.detail.conflict` | 同名冲突：共 {count} 个文件提供此技能，当前生效的是此文件。 | Duplicate name: {count} files provide this skill; this file is currently in effect. |
| `skills.detail.advanced` | 高级信息 | Advanced information |
| `skills.footer.showing` | 已显示 {shown} / {total} | Showing {shown} / {total} |
| `skills.showMore` | 显示更多（剩余 {count} 个） | Show more ({count} remaining) |
| `skills.searchBroad` | 结果较多（{count} 个）；继续输入可缩小范围。 | Many results ({count}); type more to narrow them down. |
| `skills.alert.conflicts` | {count} 处同名冲突 | {count} duplicate names |
| `skills.alert.unreadable` | {count} 个技能文件无法读取 | {count} skill files could not be read |
| `skills.alert.discovery` | {count} 个发现错误 | {count} discovery errors |
| `skills.alert.missingRoots` | {count} 个来源目录不存在 | {count} source directories missing |
| `skills.alert.ineffective` | {count} 个关闭未生效 | {count} off but not applied |
| `bulk.region` | 批量操作 | Bulk actions |
| `bulk.selected` | 已选 {count} 个 | {count} selected |
| `bulk.selectedScope` | 已选 {selected} / 当前筛选 {total} | {selected} selected / {total} filtered |
| `bulk.enable` | 启用所选（{count}） | Enable selected ({count}) |
| `bulk.disable` | 关闭所选（{count}） | Turn off selected ({count}) |
| `bulk.clear` | 清除选择 | Clear selection |
| `bulk.confirm.title` | 关闭所选 {count} 个技能？ | Turn off {count} selected skills? |
| `bulk.confirm.skip` | {count} 个已是关闭状态，将跳过。 | {count} are already off and will be skipped. |
| `bulk.confirm.note` | 关闭只影响模型与用户的调用，不会修改或删除 SKILL.md 文件；操作后可以撤销。 | Turning off affects model and user invocation only; SKILL.md files are not modified or deleted. You can undo afterwards. |
| `bulk.confirm.confirm` | 确认关闭 {count} 个 | Turn off {count} |
| `bulk.cancel` | 取消 | Cancel |
| `bulk.saving` | 处理中… | Working… |
| `skills.bulk.resultOk` | 已关闭 {count} 个技能 | Turned off {count} skills |
| `skills.bulk.resultEnabled` | 已启用 {count} 个技能 | Turned on {count} skills |
| `skills.bulk.resultIneffective` | 已记录关闭 {ok} 个，其中 {ineffective} 个未生效 | Recorded {ok} off, {ineffective} not applied |
| `skills.bulk.resultPartial` | 已关闭 {ok} 个，{failed} 个失败 | Turned off {ok}, {failed} failed |
| `skills.bulk.resultPartialIneffective` | 已记录关闭 {ok} 个，{failed} 个失败，{ineffective} 个未生效 | Recorded {ok} off, {failed} failed, {ineffective} not applied |
| `skills.bulk.resultPartialEnabled` | 已启用 {ok} 个，{failed} 个失败 | Turned on {ok}, {failed} failed |
| `skills.toggledOff` | 已关闭「{name}」 | Turned off “{name}” |
| `skills.toggledOn` | 已启用「{name}」 | Turned on “{name}” |
| `skills.uneffectiveNotice` | 已记录关闭，但未生效：仍由 {provider} 提供。 | Recorded off, but not applied: still served by {provider}. |
| `skills.undo` | 撤销 | Undo |
| `skills.undoAria` | 撤销上一次操作 | Undo the last action |
| `skills.undone` | 已撤销 | Undone |
| `skills.undoFailed` | 撤销失败：{reason} | Undo failed: {reason} |
| `skills.notice.tech` | 技术详情 | Technical details |
| `conflicts.total` | 共 {count} 处同名冲突 | {count} duplicate names |
| `conflicts.useThis` | 改用此文件 | Use this file |
| `conflicts.preview.title` | 改用「{root}」的文件？ | Use the file from “{root}”? |
| `conflicts.preview.move` | 将来源目录 {root} 移到第 1 位（当前第 {index} 位）。该顺序对所有同名技能生效。 | Move source directory {root} to position 1 (currently {index}). This order affects all duplicate names. |
| `conflicts.preview.winner` | 调整后，由 {path} 生效。 | After the change, {path} is in effect. |
| `conflicts.preview.others` | 还会改变其他 {count} 处同名冲突的结果：{names} | This also changes {count} other duplicate names: {names} |
| `conflicts.preview.noOthers` | 不会影响其他同名冲突。 | No other duplicate names are affected. |
| `conflicts.preview.note` | 来源目录顺序是全局设置，会影响所有同名技能。 | Source directory order is global and affects all duplicate names. |
| `conflicts.confirmMove` | 确认调整 | Confirm change |
| `conflicts.cancel` | 取消 | Cancel |
| `conflicts.error` | 调整失败：{reason} | Change failed: {reason} |
| `conflicts.applied` | 已将 {root} 移到最前 | Moved {root} to the top |
| `conflicts.errorPolicyHint` | 当前策略为报错：同名技能会被整组撤下；请先在来源与设置中改为先到先得。 | Current policy is error: duplicate names are withheld; switch to first-wins in Sources & settings. |
| `conflicts.externalHint` | 该冲突涉及外部来源或不同优先级的提供方，调整来源顺序可能无效。 | This duplicate involves an external source or different-priority providers; reordering sources may not help. |
| `conflicts.openSettings` | 打开来源与设置 | Open Sources & settings |
| `sources.hint` | 排在前面的目录优先；同名技能会采用靠前来源的文件。 | Earlier directories win; duplicate names use the file from the earlier source. |
| `sources.status` | 存在 · {count} 个技能 | Exists · {count} skills |
| `sources.missing` | 目录不存在 | Directory does not exist |
| `sources.pending` | 保存后检查 | Checked after saving |
| `sources.moveUp` | 上移来源目录 {path} | Move source directory {path} up |
| `sources.moveDown` | 下移来源目录 {path} | Move source directory {path} down |
| `sources.remove` | 移除来源目录 {path} | Remove source directory {path} |
| `sources.addPlaceholder` | /绝对路径/到/skills | /absolute/path/to/skills |
| `sources.addLabel` | 来源目录路径 | Source directory path |
| `sources.add` | 添加 | Add |
| `sources.error.empty` | 路径不能为空。 | Path cannot be empty. |
| `sources.error.absolute` | 请输入绝对路径（以 / 或 X:/ 开头）。 | Enter an absolute path (starting with / or X:/). |
| `sources.error.duplicate` | 该路径已在列表中。 | This path is already in the list. |
| `sources.error.last` | 至少保留 1 个来源目录。 | Keep at least one source directory. |
| `sources.unsaved` | 未保存的修改 | Unsaved changes |
| `sources.save` | 保存来源目录 | Save source directories |
| `sources.saving` | 保存中… | Saving… |
| `sources.cancel` | 取消 | Cancel |
| `sources.saveFailed` | 保存失败，修改已保留：{reason} | Save failed; your edits are kept: {reason} |
| `sources.serverChanged` | 来源目录已在别处更新。 | Source directories were updated elsewhere. |
| `sources.reload` | 重新载入 | Reload |
| `sources.keepMine` | 保留我的修改 | Keep my changes |
| `sources.draftKept` | 来源目录的修改尚未保存，已为你保留。 | Unsaved source directory changes were kept for you. |
| `sources.saved` | 来源目录已保存 | Source directories saved |
| `health.ok` | 未发现问题。 | No problems found. |
| `health.unreadable` | 技能文件无法读取：{path}，已跳过 | Skill file could not be read: {path} (skipped) |
| `health.rootProblem` | 来源目录问题：{path} | Source directory problem: {path} |
| `health.rootMissing` | 来源目录不存在：{path} | Source directory does not exist: {path} |
| `health.catalog` | 技能目录读取失败 | The skill catalog could not be read |
| `health.mcp` | MCP 清单读取失败 | The MCP inventory could not be read |
| `health.more` | 还有 {count} 个无法读取的技能文件 | {count} more unreadable skill files |
| `health.unknown` | 发现过程报告了问题 | Discovery reported a problem |
| `health.raw` | 原始信息 | Raw details |
| `health.copyPath` | 复制路径 | Copy path |
| `health.viewConflicts` | 查看 {count} 处同名冲突 | View {count} duplicate names |
| `health.viewIneffective` | 查看 {count} 个关闭未生效 | View {count} off-but-not-applied |
| `health.editSources` | 编辑来源目录 | Edit source directories |
| `skills.option.count` | {label}（{count}） | {label} ({count}) |
| `sources.removeShort` | 移除 | Remove |
| `skills.filterStatus.ineffectiveAria` | 关闭未生效 | Off — not applied |
| `skills.copyNameAction` | 复制技能名 | Copy skill name |
| `conflicts.clearSearch` | 清除搜索 | Clear search |
| `conflicts.emptySearch` | 没有匹配的冲突技能。 | No matching duplicate names. |
| `skills.provider.nearerLayer` | 更近的注册表层 | a nearer registry layer |
| `skills.selectAllLabel` | 全选当前筛选结果（{count} 个） | Select all filtered results ({count}) |
| `alerts.button` | {count} 个需要关注的问题 | {count} attention needed |
| `alerts.menu` | 需要关注 | Needs attention |
| `alerts.unreadable` | {count} 个技能文件无法读取 | {count} skill files could not be read |
| `alerts.otherDiscovery` | {count} 个发现错误 | {count} discovery errors |
| `alerts.missingRoot` | 来源目录不存在：{path} | Source directory does not exist: {path} |
| `alerts.ineffective` | {count} 个关闭未生效 | {count} off but not applied |
| `filters.button` | 筛选 | Filters |
| `filters.buttonActive` | 筛选，{count} 项生效 | Filters, {count} active |
| `filters.panel` | 筛选 | Filters |
| `filters.done` | 完成 | Done |

## 计数校验

各 **399** 个键（zh = en = 本表键清单；`test/i18n-keys.mjs` 断言集合相等）。

tab.label
page.title
page.subtitle
page.directory
page.skills
page.mcp
page.empty
sidebar.label
entryMode.label
entryMode.sidebar
entryMode.settings
entryMode.hint
page.refresh
page.loading
page.section.skills
page.section.conflicts
page.section.mcp
page.section.config
status.applied
status.restartRequired
status.refused
status.unchanged
status.working
status.stale
status.staleRetry
error.load
error.loadDetail
error.retry
error.write
error.unavailable
empty.skills
empty.conflicts
empty.mcp
empty.search
skills.count
skills.disabledCount
skills.ineffectiveCount
skills.search
skills.searchPlaceholder
skills.filterRoot
skills.filterRootAll
skills.group.expand
skills.group.collapse
skills.group.count
skills.uncategorised
skills.toggle.enable
skills.toggle.disable
skills.state.enabled
skills.state.disabled
skills.state.shadowed
skills.state.shadowedHint
skills.state.ineffective
skills.field.path
skills.field.root
skills.field.category
skills.field.provider
skills.field.rank
skills.field.model
skills.field.user
skills.bulk.disableGroup
skills.bulk.enableGroup
skills.bulk.result
conflicts.count
conflicts.policy
conflicts.policy.firstWins
conflicts.policy.error
conflicts.winner
conflicts.loser
conflicts.resolvable
conflicts.unresolvable
conflicts.needsPolicy
conflicts.explain.firstWins
conflicts.explain.error
mcp.count
mcp.add
mcp.edit
mcp.remove
mcp.cancel
mcp.confirmRemove
mcp.toggle.enable
mcp.toggle.disable
mcp.reregister
mcp.reregister.hint
mcp.field.serverName
mcp.field.transport
mcp.field.command
mcp.field.args
mcp.field.env
mcp.field.cwd
mcp.field.url
mcp.field.headers
mcp.field.timeout
mcp.field.failOnStartup
mcp.target
mcp.phase
mcp.tools.count
mcp.tools.none
mcp.tools.list
mcp.declared.own
mcp.declared.external
mcp.readonly.managementRequired
mcp.readonly.unaddressable
mcp.external.immutable
mcp.unavailable
mcp.managerUnavailable
mcp.nameInvalid
mcp.nameDuplicate
mcp.secretMasked
mcp.hint.stdio
mcp.hint.http
mcp.save
mcp.create
mcp.import.button
mcp.import.title
mcp.import.submit
mcp.import.unnamed
mcp.import.hint
mcp.import.placeholder
mcp.import.nameRequired
mcp.field.note
config.roots
config.rootsHint
config.rootsMissing
config.maxDepth
config.rank
config.duplicatePolicy
config.includeHidden
config.includeFlatRootFiles
config.watch
config.watchDebounceMs
config.providerName
config.writeAccess
config.writeAccessHint
writeAccessSameOrigin
writeAccessLoopback
config.editHint
config.reset
config.policyHint
config.rootsHintPage
config.save
config.saved
config.dirty
common.copy
common.copied
common.copyFailed
common.dismiss
common.yes
common.no
common.cancelFor
page.updated
page.refreshing
page.unknown
page.emptyHint
page.crash
page.crashHint
page.reload
skills.subnav.label
skills.subnav.list
skills.filters.clear
skills.filterStatus
skills.filterStatus.all
skills.filterStatus.enabled
skills.filterStatus.disabled
skills.filterStatus.ineffective
skills.expandAll
skills.collapseAll
skills.bulk.menu
skills.bulk.menuLabel
skills.bulk.menuList
skills.viewConflicts
skills.copyPath
empty.skillsHint
empty.searchHint
empty.filter
empty.mcpHint
conflicts.search
conflicts.emptyHint
conflicts.rootOrder
conflicts.action.reorder
conflicts.action.policy
conflicts.unresolvableHint
conflicts.losers.more
mcp.expand
mcp.collapse
mcp.search
mcp.searchPlaceholder
mcp.filter.status
mcp.filter.all
mcp.filter.connected
mcp.filter.problem
mcp.filter.disabled
mcp.emptyFilter
mcp.status.connected
mcp.status.connecting
mcp.status.failed
mcp.status.disconnected
mcp.status.pendingRestart
mcp.statusHint.failed
mcp.statusHint.disconnected
mcp.statusHint.noTools
mcp.phase.pending
mcp.phase.loading
mcp.phase.active
mcp.phase.failed
mcp.phase.unloading
mcp.phase.none
mcp.form.editTitle
mcp.form.nameHint
mcp.form.advanced
mcp.form.advancedHint
mcp.field.timeoutHint
mcp.field.failOnStartupHint
mcp.field.reconnectPreserved
mcp.hint.credentials
mcp.urlInvalid
mcp.timeoutInvalid
mcp.remove.confirmLabel
mcp.remove.warning
mcp.tools.filter
mcp.tools.filterPlaceholder
mcp.tools.showMore
mcp.tools.showing
mcp.tools.noMatch
mcp.tools.copyName
mcp.copyTarget
mcp.import.multiError
mcp.error.commandNotFound
mcp.error.credentialMissing
mcp.error.nameDuplicate
mcp.error.generic
config.group.scope
config.group.conflicts
config.group.advanced
config.rootsStatus
config.rootSkillCount
config.rootMissingShort
config.error.number
config.error.integer
config.error.range
config.error.min
config.error.required
config.error.invalid
config.fieldSaving
config.fieldSaved
config.fieldFailed
config.conflictsLink
config.fallbackHint
config.entrySection
error.loadTitle
error.refreshFailed
error.network
error.timeout
error.version
error.technical
error.stale
error.writeUnknown
error.discoveryTitle
error.retryAction
readOnlyDetail
entryMode.section
mcp.error.mcpClientUnavailable
mcp.error.providerUnwritable
mcp.error.configInvalid
mcp.error.templateInvalid
mcp.error.importUnnamed
settings.trigger
settings.triggerUnsaved
settings.title
settings.backToSkills
settings.backToMcp
settings.health
settings.sources
settings.discovery
settings.conflicts
settings.entry
settings.advanced
settings.advancedHint
skills.subnav.conflicts
skills.source.builtin
skills.filterCategory
skills.filterCategoryAll
skills.table.caption
skills.table.skill
skills.table.status
skills.table.source
skills.table.toggle
skills.table.select
skills.selectAll
skills.selectRow
skills.toggle.cancelDisable
skills.state.ineffectiveExplain
skills.state.conflict
skills.copyName
skills.detail.conflict
skills.detail.advanced
skills.footer.showing
skills.showMore
skills.searchBroad
skills.alert.conflicts
skills.alert.unreadable
skills.alert.discovery
skills.alert.missingRoots
skills.alert.ineffective
bulk.region
bulk.selected
bulk.selectedScope
bulk.enable
bulk.disable
bulk.clear
bulk.confirm.title
bulk.confirm.skip
bulk.confirm.note
bulk.confirm.confirm
bulk.cancel
bulk.saving
skills.bulk.resultOk
skills.bulk.resultEnabled
skills.bulk.resultIneffective
skills.bulk.resultPartial
skills.bulk.resultPartialIneffective
skills.bulk.resultPartialEnabled
skills.toggledOff
skills.toggledOn
skills.uneffectiveNotice
skills.undo
skills.undoAria
skills.undone
skills.undoFailed
skills.notice.tech
conflicts.total
conflicts.useThis
conflicts.preview.title
conflicts.preview.move
conflicts.preview.winner
conflicts.preview.others
conflicts.preview.noOthers
conflicts.preview.note
conflicts.confirmMove
conflicts.cancel
conflicts.error
conflicts.applied
conflicts.errorPolicyHint
conflicts.externalHint
conflicts.openSettings
sources.hint
sources.status
sources.missing
sources.pending
sources.moveUp
sources.moveDown
sources.remove
sources.addPlaceholder
sources.addLabel
sources.add
sources.error.empty
sources.error.absolute
sources.error.duplicate
sources.error.last
sources.unsaved
sources.save
sources.saving
sources.cancel
sources.saveFailed
sources.serverChanged
sources.reload
sources.keepMine
sources.draftKept
sources.saved
health.ok
health.unreadable
health.rootProblem
health.rootMissing
health.catalog
health.mcp
health.more
health.unknown
health.raw
health.copyPath
health.viewConflicts
health.viewIneffective
health.editSources
skills.option.count
sources.removeShort
skills.filterStatus.ineffectiveAria
skills.copyNameAction
conflicts.clearSearch
conflicts.emptySearch
skills.provider.nearerLayer
skills.selectAllLabel
alerts.button
alerts.menu
alerts.unreadable
alerts.otherDiscovery
alerts.missingRoot
alerts.ineffective
filters.button
filters.buttonActive
filters.panel
filters.done
