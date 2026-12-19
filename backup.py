"""Create a checked snapshot of the local Fish Journal database."""
import sqlite3
from contextlib import closing
from datetime import datetime
from pathlib import Path


def snapshot(folder):
    source = folder / "blog.db"
    if not source.is_file():
        raise FileNotFoundError("找不到本机数据库，请确认工具和 private 文件夹放在一起。")
    copies = folder / "backups"
    copies.mkdir(exist_ok=True)
    stamp = datetime.now().strftime("%Y-%m-%d_%H-%M-%S_%f")
    target = copies / ("blog_" + stamp + ".db")
    temp = target.with_suffix(".partial")
    try:
        with closing(sqlite3.connect(source.resolve().as_uri() + "?mode=ro", uri=True)) as db:
            with closing(sqlite3.connect(temp)) as dest:
                db.backup(dest)
                if dest.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
                    raise ValueError("备份未通过完整性检查。请保留原文件，检查磁盘空间后重试。")
                tables = {r[0] for r in dest.execute("select name from sqlite_master where type='table'")}
                if not {"items", "profile", "owner", "extras"} <= tables:
                    raise ValueError("数据库内容不完整，未生成备份。")
        temp.rename(target)
    finally:
        temp.unlink(missing_ok=True)
    return target


if __name__ == "__main__":
    try:
        path = snapshot(Path(__file__).resolve().parent / "private")
    except (OSError, sqlite3.Error, ValueError) as error:
        print("本机备份失败。", error)
        raise SystemExit(1)
    print("本机数据已备份，完整性检查通过。")
    print(path)
    print("备份含私人记录，请另存一份到自己的安全位置。此工具不会下载线上数据。")
