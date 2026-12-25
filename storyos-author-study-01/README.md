# StoryOS 模拟作者实验 01

## 等您决定的事项：1 项

1. 请逐项答复 [REPORT.md](REPORT.md) 开头的“等您决定的事项”清单。本页没有另外的事项；按主题合并的产品决定在 [PRODUCT-INSIGHTS.md](PRODUCT-INSIGHTS.md) 开头，处理顺序和后续安排在 [NEXT.md](NEXT.md) 开头。

本目录是任务书《StoryOS 模拟作者实验 01》的全部研究产物：实验方法、模拟作者的画像与原创素材、去掉敏感信息的原始记录、测试工具、统计、报告和离线看板（Dashboard，一个用浏览器打开的结果页面）。被测版本与环境见 [BASELINE.md](BASELINE.md)。

模拟作者不能代表真实留存、购买意愿或市场占比。所有作者、作品和正文都是本次研究合成的原创内容，不含真实作品、凭证或数据库导出。研究里的每个角色（模拟作者、复核者、复现者、协调者，以及核对复现记录的第二位读者）都是 AI 程序，不是真人；“独立复现”和“第二位读者”指的是另一个 AI 程序的核对（角色表见 `protocol/PROTOCOL.md` 第 1 节；第二位读者在这张表的“复核者”一行，它的核对结果是各复现会话的 `repro-check.json`）。

编号怎么读：F- 是一条发现，TL- 是一条测试限制，RH- 是一条待真人验证的假设，BL- 是 `BLOCKED.md` 里的一条受阻事项，H- 是一份给开发的交接草稿；会话编号见下面“目录”表里 `sessions/` 一行。

## 从哪里读起

1. [REPORT.md](REPORT.md)：研究报告。开头是等作者决定的事项，然后是三个研究问题的回答、覆盖情况、最重要的发现、复现结果和证据的边界。
2. [PRODUCT-INSIGHTS.md](PRODUCT-INSIGHTS.md)：这次实验对产品和作者说明了什么。
3. [FINDINGS.md](FINDINGS.md)：<!--n:findings-->36<!--/n--> 条发现的短卡片；每条的完整记录在 `findings/<编号>.md`。
4. [NEXT.md](NEXT.md)：建议的处理顺序、真人补测清单、怎样重跑。
5. `dashboard/index.html`：离线看板，用浏览器直接打开；可按作者分组、严重度、类别筛选，每条发现和每个作者会话都连到原始证据。

## 目录

| 路径 | 内容 |
|---|---|
| `REPORT.md`、`PRODUCT-INSIGHTS.md`、`NEXT.md` | 给作者的三份报告 |
| `FINDINGS.md`、`findings.json`、`findings/` | 发现清单（短卡片）、机器可读版、每条的完整记录 |
| `findings-src/` | 每条发现的草稿、核对后的记录、短卡片；`meta.json` 是顺序、研究问题和定级备注 |
| `handoff/` | 给开发的交接草稿（英文，候选文件，没有发布到 GitHub 成为任务单） |
| `protocol/`、`personas/`、`scenarios/`、`fixtures/` | 实验方法、16 种画像和 32 个实例、任务与情境、原创素材 |
| `sessions/<编号>/` | 每个会话的原始记录：`metadata.json`（版本号、会话类型、模型链路类型；作者会话还有画像和任务定义）、`events.jsonl`（每一步操作和页面变化）、`net.jsonl`（请求记录，已脱敏）、`trace.jsonl`（助手链路：每次助手请求的状态和用量；没有向助手发过请求的会话没有这个文件）、`shots/`（截图）、`result.json`（作者自述）、`review.json`（独立复核）。`A01–E04` 是作者会话，`R01–R23` 是第二轮独立复现（`repro.json` 及第二位读者的 `repro-check.json`），`CTL-*` 是对照实验（只改一个条件、其余不变的成组测试）。另有几个不单独计数的文件夹：`R21-B`（R21 的第二个浏览器的记录）、`CTL-MEM-R1-void`（作废的一次对照）、`D-seq-*`（固定种子序列的批量运行日志和试探）、`pilot-00`、`seedcheck-00`、`selftest-00`（工具的试跑和自检）；`B06-R2`、`B08-R2` 是事后补做的返场，不计入作者实例和有效任务 |
| `evidence/` | 跨会话证据：对照实验（`controls/`）、设计意图与原因核对（`diagnosis/design-intent/`）、失败序列的现场（`sequences/`）、三个回归脚本的说明和运行记录（`regression-scripts/`）、候选问题与归并（`notes/`）。`notes/known-issues.md` 是“产品仓库里是否已知”的逐条核对（实验结束后做的只读文字检索，不是证明），`notes/final-check.json` 是最后一次检查提出的问题 |
| `regression/` | 152 条固定种子操作序列（由一个编号决定、可以原样重跑的一串编辑操作）、失败清单、比对程序的自检、回归样本的一次真实重跑记录（`rerun-check.json`）；三个针对单条发现的回归脚本（`scripts/`，对应 F-28、F-01、F-03；回归脚本是修好之后用来确认问题没有再回来的自动检查程序） |
| `metrics/` | 由原始记录生成的统计 |
| `harness/` | 启动隔离实例、驱动浏览器、采集证据、统计、生成清单和看板、验证的脚本 |
| `progress.md`、`queue.jsonl`、`BLOCKED.md` | 进度检查点、任务队列、受阻与限制 |
| `verification.json` | `python3 harness/verify.py` 的结果 |
| `StoryOS-Study-Results.zip` | 去掉敏感信息的结果包 |

## 数字从哪里来

报告里带标记的数字不是手写的：`python3 harness/metrics.py` 从 `sessions/`、`regression/` 和 `findings.json` 生成 `metrics/summary.json`，`python3 harness/fill-report.py` 把它写进报告；`python3 harness/verify.py` 重新统计 `REPORT.md` 里的 7 个主要数字和各项数量目标，把各份报告里其余带标记的数字与填写程序算出的值比对（报告里“多少项检查、通过多少项”这两个数除外，它们说的就是验证程序自己上一次的结果），并给出 COMPLETE 或 PARTIAL（COMPLETE 表示数量、字段和文件齐全，不表示结论已被验证；没有标记的数字不在它的核对范围内）。验证程序另外读两样东西：回归样本的一次真实重跑记录 `regression/rerun-check.json`（由 `python3 harness/rerun-check.py` 写入），和结果包（包里的报告要与现在的文件一致，每条发现的证据文件要在包里）。

## 重跑

环境重建与清理命令见 [BASELINE.md](BASELINE.md)。驱动一个模拟作者：

```bash
node harness/a.mjs demo-01 start 1 blind
```

```bash
node harness/a.mjs demo-01 snap
```

固定种子序列见 [regression/README.md](regression/README.md)。

针对单条发现的三个回归脚本在 `regression/scripts/`。每个脚本新建一部作品，先做对照，再测问题，最后输出一行结果，都不调用模型。结束时的数字（退出码）：1 是问题还在，0 是不在，2 是这次没测成。参数是合成用户的序号，不写时用 47：

```bash
node regression/scripts/f28-formatted-paste.mjs 48
```

```bash
node regression/scripts/f01-undo-after-reopen.mjs 48
```

```bash
node regression/scripts/f03-failed-save-not-sent-again.mjs 48
```

每个脚本做什么、有哪些限制、在被测版本上的运行记录，见 `evidence/regression-scripts/` 里的三份说明。

“产品仓库里是否已知”的核对结果在 `evidence/notes/known-issues.md`（由 `python3 harness/build-known-issues.py` 从 `evidence/notes/known-issues.json` 生成）。它是实验结束后一次只读文字检索的记录，不是证明；重跑本节的命令不会重新检索产品仓库。

把回归样本真实重跑一次并写下记录（测试实例要在运行；重跑 2 条通过的序列、3 条失败序列缩减后的步骤和上面三个脚本，不调用模型）：

```bash
python3 harness/rerun-check.py
```

重新生成统计、发现清单、“是否已知”的核对表、报告数字、看板和结果包并验证（要按这个顺序；验证程序会核对结果包里的报告是不是现在这一版，所以先打包再验证。`REPORT.md` 里“多少项检查、通过多少项”取自上一次验证的结果，检查项数有变化时要把整行再运行一遍）：

```bash
python3 harness/metrics.py && python3 harness/build-findings.py && python3 harness/build-known-issues.py && python3 harness/fill-report.py && python3 harness/build-dashboard.py && python3 harness/build-zip.py && python3 harness/verify.py
```
