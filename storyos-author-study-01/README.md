# StoryOS 模拟作者实验 01

本目录是任务书《StoryOS 模拟作者实验 01》的全部研究产物：实验方法、合成画像与原创素材、脱敏原始记录、测试工具、统计、报告和 Dashboard。被测版本与环境见 [BASELINE.md](BASELINE.md)，当前状态见 [progress.md](progress.md)。

模拟作者不能代表真实留存、购买意愿或市场占比。所有作者、作品和正文都是本次研究合成的原创内容，不含真实作品、凭证或数据库导出。

## 目录

| 路径 | 内容 |
|---|---|
| `harness/` | 启动隔离实例、驱动合成作者浏览器、采集链路证据、验证计数的脚本 |
| `protocol/`、`personas/`、`scenarios/`、`fixtures/` | 实验方法、画像、任务、原创素材和独立评分表 |
| `sessions/<id>/` | 每个实例的 metadata、事件、请求记录、Agent Trace、截图和结果 |
| `evidence/`、`metrics/` | 跨实例证据、正文差异和统计 |
| `regression/` | 可复跑的固定种子序列 |
| `dashboard/index.html` | 离线 Dashboard |
| `handoff/` | 给开发的交接草稿 |

## 重跑

环境重建与清理命令见 [BASELINE.md](BASELINE.md)。驱动一个合成作者：

```bash
node harness/a.mjs demo-01 start 1 blind
```

```bash
node harness/a.mjs demo-01 snap
```
