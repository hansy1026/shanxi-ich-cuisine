# 三晋七味 · 中餐入遗山西七项非遗饮食技艺纪行

围绕 **2026年12月1日“中餐——中国人关于食物烹饪及享用的知识和实践”列入联合国教科文组织人类非物质文化遗产代表作名录（编号 `02444`）**，以 35mm 东方纪实摄影美学打造的纯静态 2.5D 多图层滚动视差叙事互动网站，全景呈现山西入选的七项国家级非遗饮食技艺。

## 在线访问

- **Cloudflare Pages 线上地址（支持手机与电脑直连）**：`https://shanxi-ich-cuisine.pages.dev`
- **GitHub 仓库**：`https://github.com/hansy1026/shanxi-ich-cuisine`

## 收录的山西七项国家级非遗饮食技艺

1. **龙须拉面和刀削面制作技艺**（朱印「削」）
2. **抿尖面和猫耳朵制作技艺**（朱印「抿」）
3. **稷山传统面点制作技艺**（朱印「拧」）
4. **太谷饼制作技艺**（朱印「酥」）
5. **郭杜林晋式月饼制作技艺**（朱印「月」）
6. **冠云平遥牛肉传统加工技艺**（朱印「卤」）
7. **六味斋酱肉传统制作技艺**（朱印「酱」）

## 核心特性

- **零运行时 API 依赖纯静态站点**：`site/` 下直接部署即可运行，离线烘焙 26 张 2K 轻量化 WebP 图层与全 7 处衔接渐进高斯模糊柔边，纯 GPU `transform + opacity` 渲染。
- **九幕一日天光视差叙事**：破晓门庭入场 → 七项三晋风味 → 卷尾大轴七印合卷。
- **深度互动与博物馆策展系统**：
  - 七幕专属「入灶试艺」手艺微交互 + 亲手长按 0.5 秒盖朱砂印仪式
  - 双栏《三晋非遗食志》深度档案（古籍翻页、关键词高亮、风味品鉴与工序长廊）
  - 高精表里山河地理沙盘 + 3D 烫金可翻面非遗收藏卡墙 + 2026 中餐申遗官方专题展厅 + Canvas `1080×1920` 高清通关食帖生成下载
  - 东方民乐背景纯音乐与十种 Web Audio 手艺拟真音效

## 本地预览

双击运行根目录的 `启动本地预览.bat`，或在终端执行：

```bash
python scripts/dev_server.py --port 8124 --bind 127.0.0.1 --directory site
```

随后在浏览器打开 `http://127.0.0.1:8124`。

## 线上更新部署

```bash
npx wrangler@4 pages deploy site --project-name shanxi-ich-cuisine --branch main
```

## 目录结构

```text
├── site/                    # 纯静态线上发布目录（Cloudflare Pages 部署目标）
│   ├── index.html
│   ├── styles.css
│   ├── app.js
│   ├── data.js
│   ├── audio.js
│   ├── craft-games.js
│   ├── _headers             # Cloudflare Pages CDN 静态资源缓存策略
│   └── assets/
│       ├── audio/bgm.mp3
│       └── layers-2k/*.webp # 26 张 2K 柔边视差图层
├── scripts/
│   └── dev_server.py        # 多线程本地静态预览服务
├── plan/                    # 策划案、非遗文案考据与分镜提示词
└── 启动本地预览.bat
```
