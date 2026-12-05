<div align="center">

```text
   ▐▛███▜▌
  ▝▜█████▛▘
    ▘▘ ▝▝
```

# 🍊 Clawd · 3D 桌面电子宠物小橘怪

**一只真正透明悬浮在 Windows 桌面、懂你状态、会拍 Bug 还会陪你写代码的 3D 像素小橘怪**

[![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20Web-d97757?style=for-the-badge)](https://github.com)
[![Tech](https://img.shields.io/badge/Three.js-WebGL%203D-24292f?style=for-the-badge)](https://threejs.org/)
[![Electron](https://img.shields.io/badge/Electron-Desktop%20Pet-47848f?style=for-the-badge)](https://www.electronjs.org/)
[![License](https://img.shields.io/badge/License-MIT-5ee6a0?style=for-the-badge)](#license)

> 🌐 **在线试玩**：开启本仓库的 GitHub Pages 后，访问 `https://<你的用户名>.github.io/<仓库名>/` 即可在手机和电脑浏览器直接体验！

</div>

---

## ✨ 核心亮点

| 模块 | 功能体验 |
| :--- | :--- |
| **🍊 官方像素 3D 造型** | 忠实还原 Claude Code 终端小橘怪比例与 `#D97757` 暖陶土质感，支持果冻弹跳步态、眼球追踪光标与 8-bit 微表情 |
| **🧠 活人感自主小剧场** | 不操作时也会自己演戏：凑近歪头杀、原地像素蹦迪、伸懒腰、头顶转星芒思考人生、闲久了点头打瞌睡再吓醒 |
| **🪲 程序员解压互动** | 摸头冒爱心、拎起抛飞、投喂金色 `Token`、激光笔追逐，还能放出红色 `Bug` 虫看它冲上去一巴掌拍成绿色 `✓ Fixed` 烟花 |
| **🎨 限定皮肤 & 精雕头饰** | 4 套皮肤（经典暖橘 / 官方冬日冰雪蓝飘雪 / 赛博代码绿 / 黄金传说）+ 7 款零穿模 8-bit 头饰（发芽小草、猫耳、Deal With It 墨镜等） |
| **🛋️ 像素工位 & 创意彩蛋** | Token 积分兑换冒热气的咖啡机、仙人掌与小床垫；支持声控卡点蹦迪、捣蛋像素小纸条、打字同步敲键盘连击火苗 |
| **⚡ 桌面效率实用工具** | 系统剪贴板历史小仓库（复制报错自动刷 Bug 拍爆）、闪念待办（完成即后空翻庆祝）、番茄钟、4 个快捷启动槽 + 一键隐身 |

---

## 🚀 快速启动（Windows 桌面透明悬浮版）

### 方式一：本地运行（推荐）
1. 确保电脑已安装 [Node.js](https://nodejs.org/)（18 及以上版本）。
2. 下载本仓库代码并解压，在文件夹空白处右键打开 **终端 / PowerShell**，依次运行：

```bash
npm install
npm start
```

3. 启动后，小橘怪会以 **透明无边框、置顶悬浮、空白处鼠标穿透** 的方式直接出现在你的 Windows 任务栏上方，不遮挡写代码和正常办公！

### 方式二：打包成双击即用的 `.exe` 安装包
```bash
npm run build:win
```
打包完成后，安装包会生成在 `dist/` 目录中，可上传到本仓库的 **Releases** 供朋友直接下载安装。

---

## 🎮 操作指南与快捷键

| 操作 / 快捷键 | 效果 |
| :--- | :--- |
| **左键单击 / 来回轻搓** | 摸头撒娇冒爱心，涨亲密度与心情 |
| **左键按住拖拽** | 把小橘怪拎到半空，松手抛回桌面 |
| **左键双击** / `Alt + Shift + C` | 弹出「闪念待办 + 系统剪贴板小仓库」 |
| **鼠标右键** | 弹出环形功能菜单（互动道具 / 换装 / 工位 / 快捷启动槽） |
| `Alt + Shift + H` / 系统托盘图标 | **一键隐身 / 呼出**（共享屏幕或截图时秒隐藏） |
| **键盘打字** | 小橘怪掏出迷你电脑同步敲键盘，手速快还会燃起连击火苗 🔥 |

---

## 📁 项目结构

```text
clawd-desktop-pet/
├── index.html       # 3D 小橘怪本体（Three.js 渲染、物理 AI、音效与全套互动，兼容纯浏览器试玩）
├── main.js          # Electron 主进程（透明置顶、精准鼠标穿透、CPU/剪贴板监听、系统托盘与全局快捷键）
├── preload.js       # 安全 IPC 通信桥接
├── package.json     # 依赖与 Windows NSIS 打包配置
├── .gitignore       # 自动忽略 node_modules 与打包产物
└── README.md        # 项目说明文档
```

---

## 📄 License

本项目采用 [MIT License](https://opensource.org/licenses/MIT) 开源，欢迎 Star、Fork 或二次创作你的专属桌面搭子！
