# 基线（冻结）

| 项 | 值 |
|---|---|
| 被测仓库 | FrankQDWang/StoryOS |
| 来源分支 | `claude/focused-cori-97ln8v`（与当时的 `main` 同一提交） |
| 完整 SHA | `b0cbd8b71d29df349525a7ddd1b8c6b97f50ea7a`（2026-12-25 17:39 +0800，Merge pull request #2615） |
| 工作区状态 | 冻结时干净；本研究不修改产品源码、契约、规则和现有测试 |
| 发布包 | `make release-package` 退出码 0；Tree `5c56ec382a1d6a1dc32f10d8725be7ad19ca3973`；Manifest `sha256:ce1aba4cd6c4caec84ba055dc9f0acfe1fabc716fa4a1267dac77aa4d6a98b96` |
| 产品克隆路径 | `/home/user/StoryOS`（只读使用，构建产物只写 `target/` 与 `node_modules/`） |
| 研究目录 | `/home/user/storyos-research/storyos-author-study-01`（研究仓库 FrankQDWang/StoryOS-Research 的子目录） |
| 冻结时间 | 北京时间 2026-12-25 21:08 |

## 运行环境

| 项 | 值 |
|---|---|
| 机器 | 云端 Linux 容器，4 核 CPU，15 GB 内存，约 60 GB 可用磁盘 |
| 工具链 | Rust 1.100.1，Node 22.24.0，pnpm 11.21.0，Python 3.13.18，Docker 29.10.2 |
| 浏览器 | 无头 Chromium 159.0.8154.112（Playwright 1.63.0），视口 1440×900，locale zh-CN，时区 Asia/Shanghai |
| 数据库 | 一次性容器 `storyos-study01-pg`，项目锁定镜像 pgvector 0.8.7 / PostgreSQL 17，只含合成用户 |
| 服务 | 发布包里的 `storyos-server`（127.0.0.1:38100）与独立的 `storyos-worker` |
| 真实模型 | 目的地 `volcengine_agent_plan`；对话模型 `doubao-seed-2-1-pro-260915`（界面显示“豆包 Seed 2.1 Pro”，默认强度“中”）；向量模型 `doubao-embedding-vision-251215` |

## 配置项就绪情况（只列名称）

| 配置项 | 状态 |
|---|---|
| 模型域名网络放行 | 可用（云环境 “StoryOS” 放行模型域名） |
| 模型密钥 | 可用（保存为该域名的网络密钥，由会话代理注入；Worker 的 `STORYOS_AGENT_PLAN_API_KEY` 只是占位值） |
| `STORYOS_MODEL_DESTINATION`、`STORYOS_EMBEDDING_DESTINATION` | 已设为真实目的地 |
| `STORYOS_DATABASE_URL`、`STORYOS_CHALLENGE_SECRET`、`STORYOS_BOOTSTRAP_SESSIONS` | 本次随机生成，只存在于 Git 忽略的 `run/` |
| `STORYOS_EXA_API_KEY`（联网搜索） | 未配置，见下方差异 |
| `STORYOS_MODEL_QUALIFICATION_AUTHORIZATION` | 不需要：当前注册模型已是 qualified |

## 与线上个人实例的配置差异

1. **模型连接经本地转发器。** 产品的模型客户端按设计不读代理设置，而本容器只能经会话代理出网。`harness/model-forwarder.py` 监听本机 443，`/etc/hosts` 把模型域名指向它，它为每条连接经会话代理开一条 CONNECT 隧道并原样转发字节。产品二进制未改动；代理的域名策略和密钥注入照常生效。
2. **多个合成用户。** Server 以测试开关 `STORYOS_TEST_ALLOW_MULTIPLE_BOOTSTRAP_SESSIONS=1` 启动，每个作者实例一个独立合成用户和会话句柄。线上只有一个用户。
3. **没有前置反向代理。** 线上有 Caddy 的 HTTPS 和口令；本次浏览器直接访问本机 HTTP 回环地址。
4. **没有联网搜索。** 未配置 Exa，研究类工具的联网路径不在本次范围。
5. **数据库在本机容器。** 线上是托管数据库；本次延迟数据不代表线上。
6. **打开了 Agent Trace。** `STORYOS_AGENT_TRACE_DIR` 指向 `run/trace`，用于取得真实模型调用的链路证据（不含正文和凭证）。
7. **六个 Worker 进程。** 产品的 Worker 一次处理一个 AgentRun。本研究同时驱动多位作者，为了不让一位作者等别人的请求，北京时间 21:33 之前是 1 个 Worker，之后增加到 6 个进程（线上是 1 个）。并发盲测里测到的等待时间不代表单用户表现；页面操作的延迟以专门的序列测量为准；写作助手的等待看第二轮复现（`sessions/R14/`），那时机器也不空闲，同一实例上还有别的会话，秒数只能当上限。
8. **多位合成作者共用一个实例。** 线上个人实例只有一位作者。本研究最多同时有十几位合成作者写作，保存请求之间的数据库事务冲突（503）因此比单人使用多得多。涉及 503 的发现（F-03、F-07）在第二轮由复现者重做过（`sessions/R04/`、`sessions/R06/`、`sessions/R10/`），但同一实例上仍有别的会话；只有一位作者、机器空闲时还会不会出现，没有专门测。
9. **真实 macOS 中文输入法未测。** 本环境是 Linux 无头 Chromium，只有合成输入事件。

## 重建步骤

```bash
cd /home/user/StoryOS && make release-package
```

```bash
STUDY_WORKERS=6 sh /home/user/storyos-research/storyos-author-study-01/harness/stack.sh up
```

不写 `STUDY_WORKERS=6` 时，`stack.sh` 只起 4 个 Worker 进程；本研究后半段用的是 6 个（见上面差异第 7 项）。

清理本次资源：

```bash
sh /home/user/storyos-research/storyos-author-study-01/harness/stack.sh down
```
