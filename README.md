# 魚之樂 · YuTsun

一个千禧风的个人主页，收藏书籍、游戏、跑团记录和随笔。首页有自选展柜，日历可以按日期翻阅随笔。

## 本地运行

使用 Python 3.13，在项目文件夹中执行以下命令。

    python -m pip install -r requirements.txt
    python app.py

打开 http://127.0.0.1:5186 ，点击头像旁的爱心锁。首次设置站主密码时，初始化码保存在本机 private/setup.txt 中。请勿分享该文件。

## 数据与部署

本仓库仅包含源码和界面素材。文章、个人资料、上传文件和留言由 SQLite 保存。请勿提交 private 目录或备份文件。

完整站点需要运行 Flask。使用 Docker 部署时，设置 PUBLIC_URL 为正式 HTTPS 地址并为 /data 挂载持久存储。迁移已有资料时，先暂停服务，保留目标端备份，再将校验过的数据库备份通过私密渠道放在 /data/blog.db。不要用 GitHub Pages 托管后台。
