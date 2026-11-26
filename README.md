# 班级小组积分系统

一个零依赖、纯前端的班级小组计分工具。支持按周录入（周一至周五同页分区）、自动合计、图形化展示以及周 / 月 / 学期统计。数据保存在浏览器本地，无需服务器和数据库。

## 功能

- **每周积分录入**：周一至周五分区表格，14 个评分项目，所有分值可在 -50 ~ 100 之间自由填写
- **默认分值**：眼保健操每天初始 2 分，其余项目初始 0 分；留空按 0 分计算
- **自动合计**：实时计算每人每日小计、周总分与小组总分
- **图形展示**：成员排行柱状图、小组总分趋势、每日走势、评分项分布、成员雷达图
- **统计分析**：周统计、月统计（按周起始日期归月）、学期统计
- **打印**：录入页可打印当前周，统计页可打印统计表；A4 横向自动适配
- **导出 Excel**：一键导出标准 `.xlsx` 多工作表文件（周汇总、月统计、学期统计、每周明细），兼容 Excel / WPS；设置页另保留 `.xls` 兼容导出
- **批量模式**：多选成员 / 星期 / 评分项，支持覆盖、累加、清零；还可从 Excel 复制数据批量粘贴导入
- **数据管理**：小组信息与成员名单可编辑，支持 JSON 导出备份 / 导入恢复
- **零依赖**：无 npm、无构建、无 CDN，离线可用

## 本地运行

方式一（最简单）：直接双击 `index.html`，用浏览器打开即可。

方式二（推荐，避免个别浏览器本地文件限制）：在项目目录启动静态服务器：

```bash
# Python 3
python -m http.server 8000
# 或 Node.js
npx serve -l 8000
```

然后访问 <http://localhost:8000>。

## 部署到 GitHub Pages

1. 在 GitHub 新建一个仓库（例如 `class-score-system`）。
2. 将本目录内容推送到仓库的 `main` 分支：

```bash
git init
git add .
git commit -m "init: 班级小组积分系统"
git branch -M main
git remote add origin https://github.com/<你的用户名>/class-score-system.git
git push -u origin main
```

3. 打开仓库页面 → **Settings** → **Pages** → **Build and deployment**：
   - Source 选择 `Deploy from a branch`
   - Branch 选择 `main`，目录选择 `/ (root)`
   - 点击 Save
4. 等待几十秒后，访问 `https://<你的用户名>.github.io/class-score-system/`。

> 若仓库设置了子路径且页面空白，请确认所有资源使用相对路径（本项目已使用相对路径）。

## 数据说明

- 数据存储在浏览器 `localStorage`（键名 `class-score-system-v1`），不会上传到任何服务器。
- 清理浏览器数据、更换设备或使用无痕模式会导致数据丢失，请定期在「设置 → 导出备份 JSON」保存备份。
- 换设备后可在「设置 → 从 JSON 恢复」导入备份文件。
- 多人共用一台电脑时，建议为不同用户使用不同的浏览器配置文件。

### 批量粘贴格式

在录入页打开「批量模式」，把 Excel 中的四列数据复制粘贴到文本框，每行一条：

```
姓名<Tab>星期<Tab>评分项<Tab>分值
黄诗宸	星期一	课堂表现	5
刘若安	周二	作业	-3
```

星期支持「星期一 / 周一 / mon / 1」等写法；分隔符支持 Tab、逗号、中文逗号、分号。无法识别的行会跳过并提示行号。

## 自定义评分项

评分项目定义在 `js/store.js` 顶部的 `CATEGORIES` 数组中。修改 `name`（显示名称）、`key`（数据键名）、`initial`（初始分值）、`color`（图表颜色）即可。修改后如需保留旧数据，请勿改动已有项目的 `key`。

默认成员名单在同文件的 `DEFAULT_MEMBERS` 中，也可以在页面「设置」里直接编辑。

## 目录结构

```
score-system/
├── index.html          # 应用入口
├── css/style.css       # 样式
├── js/
│   ├── utils.js        # 工具函数
│   ├── store.js        # 数据层与统计聚合
│   ├── charts.js       # 自绘 SVG 图表
│   ├── dashboard.js    # 图形展示页
│   ├── entry.js        # 每周录入页
│   ├── stats.js        # 统计页
│   ├── settings.js     # 设置页
│   ├── excel.js        # 工作表数据层 + .xls（SpreadsheetML）导出
│   ├── zip.js          # 零依赖 ZIP 打包（store + CRC32）
│   ├── xlsx.js         # 标准 .xlsx（OOXML）生成与导出
│   └── app.js          # 路由与初始化
└── README.md
```
