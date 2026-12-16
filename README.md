# AVS 视觉工坊 Android R3

基于 [AVS Project 的 AVS Visual Workshop NG.21](https://github.com/Czwiewie/AVS-Visual-Workshop/tree/d491b04dd61d144421cff19cd4f711ab29412900) 的非官方修改版。原项目署名及 T5 词表许可保留在扩展中。

本仓库只提供 04 原生扩展。升级前请等待绘图任务结束并备份设置。保留已有的 AVS CORE、UI、世界书与数据库，停用原版视觉工坊和旧版 04 全局脚本，重启酒馆。只启用一份工坊。

## 安装与验证

- 公开仓库可在 TauriTavern 或 SillyTavern 的「扩展 → 安装扩展」粘贴仓库根地址，分支留空。
- 手动安装时，将包含 manifest.json 的目录放进 TauriTavern 的 data/default-user/extensions/ 或 SillyTavern 的 public/scripts/extensions/third-party/，重启酒馆。安卓端需要具备对应目录的写入权限。
- 从悬浮球进入文生图，检查生图连接、设置、作品库与关闭按钮。初始化失败时请重新打开工坊。

## 修改内容

采用主窗口原生接口，加入初始化失败清理与重试、手机触控补偿、轻量样式和楼层摘要缓存。自动出图位于「任务 → 待画清单 → 新回复」。启用智能判断或自动出图可能产生服务费用，自动插入会上传图片并保存聊天。

已在桌面 Chrome 手机触控模拟环境验证切页与故障恢复。尚未验证安卓真机和真实绘图服务。
