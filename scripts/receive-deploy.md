# 发布就绪检查与回滚

```mermaid
---
config:
  look: handDrawn
  theme: neutral
---
flowchart LR
  A[记录旧版路径] --> B[解包并链接独立依赖]
  B -->|准备失败| C[保留原进程和 current]
  B -->|准备完成| D[原子切换 current]
  D --> E{PM2 启动、探测、保存}
  E -->|全部通过| F[清理过期版本，退出 0]
  E -->|任一步失败| G{有可启动的旧版？}
  G -->|有| H[切回旧代码和依赖]
  H --> I[重启并按相同规则复查]
  I -->|通过| J[已恢复，发布退出 1]
  I -->|失败| K[报告回滚失败，退出 1]
  G -->|无| L[移除失败的 current 和进程，退出 1]
```

适用于 [receive-deploy.sh](receive-deploy.sh) 的 `deploy` 子命令。PM2 在健康检查通过后才执行 `save`。新版本失败时保留传入的压缩包。即使回滚成功，调用方也会收到发布失败。

## 探测约定

接收器对目标端口的 `127.0.0.1` 发起 GET，禁用代理和用户 curl 配置。只有 curl 正常结束且 HTTP 状态为 200 才计为成功。两次尝试相隔 3 秒。

| 应用 | 路径 | 就绪条件与边界 |
| --- | --- | --- |
| auth、relay、hub、sandbox | `/api/health` | 公开动态路由，验证应用能响应。当前实现不检查数据库或登录服务。 |
| blog | `/api/health?deep=1` | 按 Blog 部署文档检查 MongoDB。数据库异常返回 503。单次超时 7 秒，覆盖驱动的 5 秒服务器选择超时。 |
| arena | `/api/health` | 最多 20 次，连续两次 200 才通过。任何失败都会重新计数。 |
| data | `/api/health` | 读取行情服务自身状态，不加 `probe=1`，避免访问行情上游。 |
| memory | `/api/health` | Hindsight 和数据库就绪时返回 200，依赖异常返回 503。 |

除表中例外，最多尝试 8 次，单次超时 4 秒，一次 200 即通过。Auth 未登录时首页可跳转至本地登录页，Memory 首页可跳转至认证服务。八个目标的健康接口都应直接返回结果，因此不跟随或接受 3xx，也不在 404 时改探首页。

核对依据为各仓的 `app/api/health/route.ts`、首页和 Next 路由配置。Arena 与 Data 分别在 `zmzai-arena/apps/web` 和 `zmzai-arena/apps/data`。Blog 另见其 `docs/DEPLOYMENT.md`。更改探测路径时需同时核对仍可回滚的旧版本是否支持该路径。

## 依赖和版本保留

- 每次发布创建独立目录 `releases/<app>/<sha>-<时间戳>-<随机后缀>`。同一秒重复发布同一 SHA 也不会覆盖旧目录。
- 每个版本的 `node_modules` 链接到 `dependencies/<app>/<指纹>/node_modules`。指纹覆盖 `package.json`、`pnpm-lock.yaml` 和包内实际存在的 `pnpm-workspace.yaml`、`.npmrc`。前两项必需。安装成功且 Next 入口存在才写入 `.ready`。已发布的依赖目录不会被重新安装覆盖。
- 旧 `apps/<app>/node_modules` 和旧工作区配置保持原样。首次迁移需要额外安装空间。若安装被强制中断，残留目录没有 `.ready`，接收器会在切换前报错。排查时须确认目录没有被任何版本引用。
- 回滚优先使用切换前 `current` 的真实目录，其次是清单中的旧部署目录。两者都需具备 `.next` 和 `node_modules/next/dist/bin/next`。如果旧版启动、探测或保存失败，日志明确报告回滚失败。仅凭 `current` 指向旧版无法确认服务已恢复。
- 新版通过后，每个应用保留 3 份发布目录，优先保留当前和上一版本。只回收本应用下已完成安装且不再被任何保留版本引用的依赖。此次回滚范围为代码、依赖及 PM2 运行目录，环境文件仍沿用 `envs/<app>`，不涉及数据库、外部服务或运行时升级。

## 离线复跑

在仓库根目录运行以下检查。需要 Bash、Python 3、tar 和 GNU coreutils。macOS 使用带 `g` 前缀的 GNU 工具。

```sh
bash -n scripts/receive-deploy.sh
python3 -B scripts/tests/test_receive_deploy.py
```

测试只执行临时目录里的接收器副本，使用合成清单、测试包、独立的命令搜索路径和替身。端口 41000–41007 仅用于校验请求地址，不监听端口或发出网络请求。解包、依赖指纹、软链切换和清理使用真实的临时文件。测试不验证真实 PM2、pnpm、用户权限、文件锁、数据库连通性或线上路由。
