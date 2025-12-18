# 让我给擦边女拍照 · 成人风格网页游戏

本项目实现了“让我给擦边女拍照”游戏：选择主角 → 挑选场景 → 顺序播放场景视频，抓黄金时间拍照计分，并在结尾展示全部照片和评级。

## 快速开始

```bash
npm install
# 若 3000 端口不可用将自动切换随机端口
HOST=127.0.0.1 PORT=3000 npm start
# 终端会打印实际监听地址
```

## 项目结构

- `server.js`：Express 静态服务与配置接口 `/config`。
- `config.json`：可配置的主角、场景、视频与音效路径。
- `public/index.html` + `public/scripts/main.js` + `public/styles/style.css`：前端页面与交互。
- `public/assets/`：占位图、示例视频与音效，可替换为自己的本地文件。

## 自定义配置

编辑 `config.json`：

- `audio`：背景音乐、悬停、点击、快门音效路径（相对 `public`）。
- `roles[].cover`：首页 9:16 主角卡片图。
- `roles[].scenes[].thumbnail`：场景方形封面。
- `roles[].scenes[].videos[]`：
  - `src`：本地视频路径（相对 `public`）。
  - `goldenStart` / `goldenEnd`：黄金拍照时间段（秒），该时间段拍照计 3 分，其他时段计 1 分。

> 提示：替换资源时保持相同相对路径或同步更新 `config.json`，无须改代码。

## 玩法说明

1. 首页选择主角（带悬停音效和点击音效）。
2. 场景页选择方形场景卡，进入视频播放。
3. 每个视频只能拍一次。黄金时段提示“快拍照”，在该时段拍摄得 3 分，其他时段 1 分。
4. 视频结束会自动切换到下一段；未拍照则本段不计分。
5. 全部视频结束后展示所有拍摄照片并给出评级：
   - 总分 ≥ 7：天才摄影师
   - 5 ≤ 总分 < 7：普通摄影师
   - 总分 < 5：垃圾摄影师

## 资源占位

- 角色/场景：SVG 占位图（可直接替换为 JPG/PNG/SVG）。
- 视频：`public/assets/videos/` 下的 3 个示例 mp4，便于本地测试。
- 音效：`public/assets/audio/` 下包含背景音乐和交互音效。

## 部署

静态资源已在 `public`，使用 `npm start` 的 Node/Express 即可生产运行。如需自定义端口，设置环境变量 `PORT=8080` 再启动。
