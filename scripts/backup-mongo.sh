#!/bin/bash
# 无参数调用保留原 cron 约定。每个数据源使用独立的 BACKUP_DIR，见 backup-mongo.md。
set -euo pipefail
umask 077

default_dir=/opt/backups
default_db=muzhi_production
default_uri=mongodb://127.0.0.1:27017
dir=${BACKUP_DIR:-$default_dir}
db=${MONGO_DB:-$default_db}
uri=${MONGO_URI:-$default_uri}
name=mongo-$(date +%F-%H%M)

fail() {
  echo "MongoDB 备份失败：$1，跳过轮转" >&2
  exit 1
}

# 包名不含数据源。-ef 比较设备和 inode，覆盖符号链接及其他目录别名。
check_directory() {
  if [[ ( "$uri" != "$default_uri" || "$db" != "$default_db" ) &&
        ( "$dir" == "$default_dir" || "$dir" -ef "$default_dir" ) ]]; then
    fail '非默认数据源必须使用独立的 BACKUP_DIR'
  fi
}

[[ "$db" =~ ^[a-zA-Z0-9_-]+$ ]] || fail '无效库名'
check_directory
mkdir -p -- "$dir"
dir=$(CDPATH= cd -P -- "$dir" && pwd -P)
check_directory
work=$(mktemp -d "$dir/.mongo.XXXXXXXX")
trap 'rm -r -- "$work"' EXIT
trap 'exit 1' HUP INT TERM
archive="$work/$name.tar.gz"

# 即使工具写出部分数据后才报错，也不能继续打包。
mongodump --uri="$uri" --db="$db" --out="$work/$name" --numParallelCollections=1 \
  >/dev/null 2>&1 || fail 'mongodump 出错'
data=$(find "$work/$name/$db" -type f -name '*.bson' -size +0c -print -quit)
[[ -n "$data" ]] || fail '未导出任何非空 BSON'
(cd "$work" && find "$name" -type f -print) > "$work/expected"

COPYFILE_DISABLE=1 tar -czf "$archive" -C "$work" "$name" || fail 'tar 打包出错'
gzip -t "$archive" || fail 'gzip 校验出错'
tar -tzf "$archive" > "$work/contents" || fail 'tar 校验出错'
while IFS= read -r file; do
  grep -Fxq "$file" "$work/contents" || fail '归档缺少导出文件'
done < "$work/expected"

# 临时包与正式包在同一文件系统。硬链接原子发布，同名时失败，绝不覆盖。
ln "$archive" "$dir/" || fail '发布失败或本分钟已有同名备份'

# 只清理当前目录内超过原 14 天保留期的正式包。
nn='[0-9][0-9]'
find "$dir" -maxdepth 1 -type f -name "mongo-$nn$nn-$nn-$nn-$nn$nn.tar.gz" -mtime +14 -delete
