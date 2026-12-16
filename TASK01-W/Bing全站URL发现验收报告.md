# Bing 全站 URL 发现专项验收报告（TASK 01-W）

- **目标域名**：`https://jichangjiasu2027.homes/`
- **当前上线状态**：本地静态构建阶段（**尚未部署上线，未向 Bing Webmaster Tools 提交，不得声称 Bing 已发现 URL**）
- **核验来源**：`dist/` 实际构建产物与 `qa/reports/qa-summary.json`

## 一、Sitemap 文件与机器人发现配置检查

| 检查项 | 实际文件 | 核查结果 |
|:---|:---|:---|
| 网站地图索引 | `dist/sitemap-index.xml` | 格式有效，引用子地图 `https://jichangjiasu2027.homes/sitemap-0.xml` |
| 子地图内容 | `dist/sitemap-0.xml` | 格式有效，共收录 **41** 个唯一规范 HTTPS URL；对 5 篇基石文章按真实 `updatedAt` 输出 `lastmod` |
| `robots.txt` | `dist/robots.txt` | `Allow: /`，已正确声明 `Sitemap: https://jichangjiasu2027.homes/sitemap-index.xml` |
| 机器端点完备性 | `dist/rss.xml`、`dist/llms.txt`、`dist/llms-full.txt` | 均已生成，且页脚及前台导航保持 0 入口 |
| 搜索与错误页排除 | `dist/404.html`、`dist/sousuo/index.html` | 均已设置 `noindex` Meta 标签且从 `sitemap-0.xml` 中排除 |

## 二、构建产物全量 URL 双向集合比对

- **集合 A（`dist/` 全部符合索引条件的规范 URL）**：**41 个**
- **集合 B（`sitemap-0.xml` 去重页面 URL）**：**41 个**
- **覆盖率（A ∩ B / A）**：**100.00%**
- **缺失 URL（A − B）**：**0 个**
- **多余 URL（B − A）**：**0 个**
- **Sitemap 内部重复 URL**：**0 个**
- **非正式域名或 HTTP 无效 URL**：**0 个**
- **孤岛页面数（自首页 `/` BFS 不可达页面）**：**0 个**

### 收录页面分布明细（共 41 个）
- 核心门户与专题（11 个）：`/`、`/paihangbang/`、`/huanqiuti/`、`/pinpai/`、`/ceping/`、`/duibi/`、`/taocan/`、`/jiaocheng/`、`/wenda/`、`/wenzhang/`
- 20 家机场独立档案（20 个）：`/pinpai/huanqiuti/` 至 `/pinpai/lingdongyun/` 全部 20 家
- 首期基石文章（5 个）：`/wenzhang/huanqiuti-2027-flagship-evaluation-framework/` 等 5 篇
- 合规与信息页（6 个）：`/guanyu/`、`/fangfalun/`、`/pilu/`、`/yinsi/`、`/mianze/`、`/lianxi/`
*(注：`/sousuo/` 与 `/404.html` 按规范设为 `noindex` 不入地图，以上实际计入索引为 10+20+5+6 = 41 个。)*

## 三、IndexNow 支持与上线后提交建议

- **IndexNow 评估**：IndexNow 仅用于在内容上线后向搜索引擎主动通知**新增、更新、删除** URL，不能替代 Sitemap。本阶段未线上部署且未申请站点 API Key，因此未生成伪造 Key 文件或模拟提交。
- **用户上线后建议动作**：
  1. 部署至 Cloudflare Pages 并绑定 `https://jichangjiasu2027.homes/`。
  2. 登录 Bing Webmaster Tools 验证域名后提交 `https://jichangjiasu2027.homes/sitemap-index.xml`。
  3. 待 Bing 抓取完成后，对照 Bing 后台 `URLs discovered` 数值与本报告应索引清单（41 个及后续分批新增篇数）复核发现与收录差异。
