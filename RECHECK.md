# RECHECK
- R1 功能：4/4测试过；样本仓5类漂移命中4种kind；pull-the-plug断电续跑不重复已完成步。
- R2 换角度：确定性审计双跑一致；发现CLI_COMMANDS常量误报undocumented，已排除全大写常量；外部链接不误判、锚点剥离、node_modules/.git跳过。
- R3 规则：官方页核对$1,500+$1,000+$1,000 USD、12-24 02:29 CST截止、须Tirion+Omega双工具、SonarQube门、6h日志、≤3min视频、feedback form；与队长Gatekeeper质量门实质差异（文档漂移vs代码质量）。
- 未完（整件未完美）：WeMakeDevs报名需浏览器GitHub登录确认；Tirion/SonarQube接入、Omega包接线、6h长跑、视频、提交均待办。本地demo改无可改≠整件完美。
- R4 导出形式：default/var/abstract/interface/type/declare/generator/解构/re-export 漏检→补齐 extractExports 并加测。
- R5 命令提取：注释内 'purge' 误报、字符串含 ] 截断→改逐字扫描（注释抹除保偏移）并加测。
- R6 文档化判定：parseInvoiceExtra 子串误判已文档化→改词边界正则并加测。
- R7 重复 finding：同一 stale-api 提 3 次报 3 条→按 JSON 去重并加测。
- R8 链接形式：尖括号/标题/%20 编码/tel:/ftp:/绝对路径误判断链→重写 linkTarget（解码、跳过 scheme 与绝对路径）并加测；无引号空格链接按 CommonMark 判 target 截断，属正确。
- R9 命令文档：`night-librarian --help` 误报 stale、Scan 大小写漏报→正则须字母开头且大小写敏感。
- R10 符号链接：断链 stat 崩溃、目录环 ELOOP→walk 跳过全部符号链接并加测。
- R11 目录范围：dist/vendor/隐藏目录导出污染目录→跳过 dist/build/coverage/vendor/.next/target/隐藏目录，README 明示。
- R12 损坏 checkpoint：JSON 损坏直接抛错砖化→保留 .corrupt 证据并重启恢复，加测。
- R13 非法 state：step=99 假完成→校验 step/done/repo 一致性，非法重置恢复，加测。
- R14 crashAfterStep：0/5/NaN/2.5 静默不崩→只许 -1 或整数 1-4，否则 RangeError，加测。
- R15 仓不存在：ENOENT 原始报错→明确 `repo not found or not a directory`，加测。
- R16 空仓/无文档：空仓零 finding、无文档时 undocumented 正常报，核对无崩溃。
- R17 BOM/CRLF：文档与代码 BOM+CRLF 审计结果正确，核对无误报。
- R18 中文链接与单字母常量：%E6 编码中文链接误判、export const X 误报 undocumented→decodeURIComponent + 常量正则放宽到单字母。
- R19 词法边缘：正则字面量内 // 吞掉后续导出、多声明 beta 漏检→stripper 识别正则字面量、补多声明提取，加测；模板字符串/除法/注释撇号无误报。
- R20 引用式链接与图片：[g]: 定义式断链漏检→纳入 rawTargets；图片断链已覆盖，加测。
- R21 锚点存在性：#no-such-heading 漏检→slug 化标题（含中文 \p{L}）+ id/name 属性核对，加测。
- R22 文件类型：.mdx/.tsx/.jsx/.cjs 漏扫→扩展名补齐，Widget 未文档化正确报。
- R23 跨文件同名导出：去重后单条、已文档化不误报，核对通过。
- R24 完成后再跑：旧版返回陈旧报告→已完成 run 重新审计（仓库变更能检出 newGone），加测；另加 --fresh。
- R25 续跑时间戳：startedAt 跨 crash 保留、log 四步顺序与时间递增，核对通过；save 改 tmp+rename 原子写、log 改 append。
- R26 换仓续跑：state.repo 与目标仓不一致时重置，不串仓，核对通过。
- R27 性能：2000 文件审计约 204ms、2000 finding，夜间长跑无压力。
- R28 非法 UTF-8 文档：不崩溃，仍能检出 stale-api，核对通过。
- R29 CommonJS：exports.x / module.exports={} 漏检→补齐并加测；匿名 default 无法命名，README 列为已知局限。
- R30 CLI 表面：--help/未知参数/缺值/坏 crash 值原先静默或误导→严格解析、usage、退出码 2；非 checkpoint 错误不再谎称已保存 checkpoint。
- R31 规则合规复核：官方页核对 Dec 17-23 2026、12-24 02:29 CST 截止、Tirion 主力+Omega 运行+SonarQube 质量门+≥6h 日志+pull-plug+≤3min 视频+feedback；README 清单未完成项保持未勾、不冒充。新增 --cycles/--interval-seconds 长跑模式与 runs/morning-report.md 落盘、sonar-project.properties 预置。
- R32 防撞：队长 #408 Gatekeeper 质量门 vs 我方文档漂移，实质差异；官方示例 README script-name checker 与我方相近→README 明示差异（公开 API/CLI 命令/断链锚点/未文档化，非 script 名、非质量门）。
- R33 README 宣称 vs 实跑：--fresh crash-after 2 退出 2、续跑 step3 完成、晨报 4 finding 与 runs/night.log 一致；旧 runs 陈旧 5 finding 已重生成。
- R34 自审 dogfood：auditRepo('.') 抓到 README 占位 `name()` 误报与未文档化内部 API→改措辞+补 Library API 段，现仅剩样本仓故意埋的 3 类漂移。
- R35 Sonar/安全预检：sonar-project.properties（sources/tests/exclusions）、npm run check（node --check+测试）、LICENSE/package.json 补齐；grep 无 secret-like 赋值。
- R36 零发现：npm run check 16/16 过；probe1/probe2 全量重跑无新异常（唯一 ERROR 为 R15 预期的仓不存在报错）。
- R37 零发现：git diff 逐文件复核，改动只含 librarian/cli/test/README/RECHECK/package/.gitignore/runs + 新增 LICENSE/sonar-project.properties/morning-report，无无关文件、无密钥。
- R38 零发现：README 引用的 runs/morning-report.md、runs/night.log、runs/state.json 均存在，state step=4/cycle=1/findings=4 与晨报、日志一致。
- 结论：本地代码/测试/README 改无可改（38 轮，末 3 轮零发现）；整件仍未完美——WeMakeDevs 报名、Tirion+SonarQube 质量门、Omega 接线、6h 长跑、≤3min 视频、feedback form、最终提交均待办，截止 2026-12-24 02:29 CST。

## 批次C审计（2026-12-17）
- 实跑 npm run check exit 0，16/16 测试过；CLI 探针：--help exit 0、仓不存在 exit 2 且报错明确、未知命令 exit 2；runs/morning-report.md 4 finding 与样本仓埋点一致；秘密扫描零命中；git 工作树干净（本记除外，commit 后净）。
- 本地无新缺陷。累计 38 轮 + 本审计 3 轮零改动。
- 整件未完美：报名、Tirion+SonarQube、Omega 接线、6h 长跑、视频、feedback、提交，截止 2026-12-24 02:29 CST。未提交/未发帖/未花钱。

## 2026-12-18 本地推进复检（第39轮）
- 实跑 npm run check：16/16 测试过、退出码0。
- 零新发现。本地代码/测试/README 改无可改（累计39轮）；整件未完美：报名、Tirion+SonarQube 质量门、Omega 接线、≥6h 长跑、≤3min 视频、feedback form、最终提交待办，截止 2026-12-24 02:29 CST。未提交/未花钱。

## 42条硬闸轮（2026-12-18 第40轮）
实跑npm run check 16/16 exit0；远端head 5bf01ee与本地一致；占位/密钥grep零命中。
逐条：1✗Tirion/Omega/Sonar官方环境未接 2✓40轮连3零 3✓12-24 02:29 CST 4✗报名入口未真开确认 5△免费、$3,500 USD收款未核 6✗feedback/提交表单未预检 7△查库提交前再查 8✓远端核 9✓README未完成项未勾不冒充 10△晨报/log真实、无视频 11✓英文README 12✓AI口径待提交稿 13✓密钥零 14△文档漂移已选 15✓复盘在册 16✓评委清单对齐 17△榜尾未对照 18✓坏输入/checkpoint损坏在测 19✓2000文件约204ms 20✓MIT LICENSE 21△链接提交前验 22✗未报名确认 23✗6h长跑未排期实跑（截止前须倒排） 24—未提交 25✓队长Gatekeeper错开 26✓免费 27△工具钥匙待接入登记 28✓无个人信息 29△双工具+Sonar门对实物未量测 30✓CST明标 31✓fresh clone npm check 32✓离线审计降级 33✓样本漂移明标 34△同名未查 35△改稿规则待核 36△KYC/税表未备 37✓符号链接/损坏state红队 38—CLI N/A 39—移动N/A 40✓runs证据链 41✓--fresh/续跑降级 42△概率未闭环。
结论：本地完美，整件不完美、不可交。卡报名→Tirion/Sonar/Omega→6h长跑→视频→feedback提交。
