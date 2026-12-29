# MongoDB 备份与 Relay 单产品恢复

```mermaid
flowchart LR
  A["mongodump 到私有临时目录"] --> B["检查非空 BSON<br/>打包并核对 gzip、tar、文件清单"]
  B --> C["硬链接原子发布<br/>同名拒绝覆盖"]
  C -->|成功| D["仅轮转本目录<br/>超过保留期的正式包"]
  A -->|失败| E["非零退出<br/>保留旧包"]
  B -->|失败| E
  C -->|失败| E
  C -->|只读归档，源库可离线| F["只提取 Relay 白名单"]
  F --> G["新目录、独立端口<br/>空白 relay_restore_test"]
  G --> H["比对文档数后停机<br/>演练再重启核对账本"]
```

## 本机复跑

在仓库根目录依次运行。测试把脚本副本中的默认目录替换为临时目录，连目录身份检查也只针对本次样本。无需现有 MongoDB 服务、备份、环境文件或账号。

```bash
bash -n scripts/backup-mongo.sh
python3 -B scripts/tests/test_backup_mongo.py -v
python3 -B scripts/tests/test_restore_relay_mongo.py -v
```

- 备份回归依赖 Bash、tar、gzip、find、grep、ln 和 Python 3.9+。用替身注入部分导出、打包失败、空导出、损坏包、漏文件和同名冲突，核对旧包内容及临时目录清理。正常路径也检查文件权限和轮转范围。
- 恢复演练另需 `mongod`、`mongosh` 和 MongoDB Database Tools 的 `mongodump`、`mongorestore`。一次只运行一个本机 MongoDB，限制 WiredTiger 缓存为 0.25 GB，导出与恢复各使用一个集合工作线程。

### 本机演练记录

在 macOS、Bash 3.2、Python 3.9.6、MongoDB 9.0.2、mongosh 2.13.0 和 Database Tools 100.16.1 上，9 个备份用例和 4 个恢复用例通过。原脚本在隔离副本中遇到导出或打包错误均返回 0 并删除过期样本，修复后这两种错误均返回非零并保留样本。分别只改 URI 或库名时，14 种未设置目录、空值、默认路径及别名组合均被拒绝。原无参数入口可正常发布和轮转。

真实工具演练从混合合成库导出，停掉源进程并移除合成源目录，再用归档恢复。重启目标库后仅有 1 个业务库，内含 2 个账户、3 笔流水和 1 笔预留。逐笔核对 `userId`、增减额、变动前后余额及账户唯一索引，确认没有 `users`、`sessions`、`courses`、`orders` 或名称相似的 `balanceledgers_extra`。

| 合成用户 | 流水增减（micros） | 余额 | 预留 |
| --- | --- | ---: | ---: |
| A | +1,000,000，−250,000 | 750,000 | 100,000 |
| B | +300,000 | 300,000 | 0 |

## 备份约定

`backup-mongo.sh` 保留原 cron 无参数入口、默认本机地址、`muzhi_production` 库和 `/opt/backups/mongo-YYYY-MM-DD-HHMM.tar.gz` 命名。**本机测试请运行上面的用例**，直接无参数执行会按运维默认值访问数据库和备份目录。

只要 `MONGO_URI` 与 `mongodb://127.0.0.1:27017` 不同，或 `MONGO_DB` 与 `muzhi_production` 不同，就必须显式指定独立的 `BACKUP_DIR`。空值、默认目录和指向同一目录的别名均被拒绝。目录创建前和解析物理路径后都会检查。每个自定义数据源也须自行分配不同的目录，文件名不区分源库。

目标文件系统须支持硬链接，并留出导出目录和压缩包的空间。全空库不发布。同一分钟重复运行会失败，下一分钟可重试。只有发布成功后才执行原 `-mtime +14` 轮转规则，范围限于当前目录内带时间戳的普通归档文件。若轮转自身出错，脚本返回非零，已发布的新包仍保留。

## 从归档恢复 Relay

只使用可信、脱敏的演练包。示例中的 `sample.tar.gz` 由操作者提供，`--source-db` 只指定包内目录名，省略时沿用 `muzhi_production`。支持自动备份的 `mongo-YYYY-MM-DD-HHMM/` 和旧手工备份的 `dump-YYYY-MM-DD-HHMM/` 两种根目录。

```bash
work=$(mktemp -d)
python3 scripts/restore-relay-mongo.py ./sample.tar.gz \
  --source-db fixture_test --target-dir "$work/relay"
```

- 只提取所选库中白名单集合的 BSON 和索引元数据。必需 `balanceaccounts`、`balanceledgers`。可选 `balancereservations`、`walletorders`、`paymentreconciliations`、`usages`、`channelattempts`、`modelprices`、`adminaudits`、`modelhealths`、`modelprobes`、`relayratelimitbuckets`。共享身份、会话、渠道凭据、密钥、安装配置及其他集合均排除。产品集合变更时需复查脚本白名单和测试。
- 目标目录必须尚不存在。脚本只启动自己的回环实例，随机分配非默认端口，禁用 TTL 删除，并在恢复前确认进程 PID 和空库。拒绝路径越界、链接、重复集合文件、损坏的 gzip 和截断的 BSON。无需源 URI，不执行 `--drop`。
- 退出 0 表示归档内所选集合及其文档数与目标相符，测试实例已停机。输出最后一行为计数 JSON，数据保留在 `--target-dir`。恢复中途失败可能留下部分数据，请隔离该目录，重新指定新目录复跑。账户归属及金额的独立预期值由合成演练核对，普通恢复命令只验证归档与目标的一致性。

本次未接触实际备份或生产库，未验证生产 cron、异地容灾、并发交易下的跨集合一致性或应用完整启动。单库 `mongodump` 不保证跨集合的同一时点快照，财务交接仍需按独立记录对账。
