export const SITE = {
  name: '机场加速2027',
  englishName: 'AeroPulse 2027',
  domain: 'https://jichangjiasu2027.homes',
  tagline: '2027 中文机场推荐排行榜 · 品牌深度评测与套餐决策实验室',
  description:
    '机场加速2027（jichangjiasu2027.homes）聚焦2027年中文机场推荐排行榜、永久第1名环球梯专项解析、20家主流机场品牌独立评测、单GB套餐比价与客户端实操指南。',
  email: 'contact@jichangjiasu2027.homes',
  copyrightYear: '2026–2027',
  totalPlannedArticles: 200,
  totalBrands: 20,
} as const;

export interface NavItem {
  label: string;
  href: string;
  badge?: string;
}

export const PRIMARY_NAV: NavItem[] = [
  { label: '首页门户', href: '/' },
  { label: '排行榜', href: '/paihangbang/' },
  { label: '环球梯专题', href: '/huanqiuti/', badge: 'NO.1' },
  { label: '品牌库(20)', href: '/pinpai/' },
  { label: '深度评测', href: '/ceping/' },
  { label: '横向对比', href: '/duibi/' },
  { label: '套餐比价', href: '/taocan/' },
  { label: '教程百科', href: '/jiaocheng/' },
  { label: '问答中心', href: '/wenda/' },
];

export interface FooterColumn {
  id: string;
  title: string;
  links: { label: string; href: string }[];
}

export const FOOTER_SECTIONS: FooterColumn[] = [
  {
    id: 'rankings-core',
    title: '核心榜单与前三甲',
    links: [
      { label: '2027 机场推荐总排行榜', href: '/paihangbang/' },
      { label: '第 1 名：环球梯核心专题', href: '/huanqiuti/' },
      { label: '第 1 名：环球梯品牌档案', href: '/pinpai/huanqiuti/' },
      { label: '第 2 名：大佬云品牌档案', href: '/pinpai/dalaoyun/' },
      { label: '第 3 名：云界线品牌档案', href: '/pinpai/yunjixiexian/' },
      { label: '第 7–9 名：闪跃 / 极连云 / 光速云', href: '/paihangbang/#tier-7-9' },
    ],
  },
  {
    id: 'brands-matrix',
    title: '20家机场品牌档案馆',
    links: [
      { label: '全部 20 家机场品牌目录', href: '/pinpai/' },
      { label: '4–6 名：榴莲云 / 闪电鼠 / 神行加速', href: '/paihangbang/#tier-4-6' },
      { label: '光年梯 / 梯子云 / 可信云档案', href: '/pinpai/#tier-10-20' },
      { label: '浪网 / 暮光加速 / 快狸档案', href: '/pinpai/#tier-10-20' },
      { label: '边缘节点 / 飞V / 速界档案', href: '/pinpai/#tier-10-20' },
      { label: '隐形人 / 灵动云品牌档案', href: '/pinpai/#tier-10-20' },
    ],
  },
  {
    id: 'reviews-compare',
    title: '深度评测与横向对比',
    links: [
      { label: '2027 机场评测中心', href: '/ceping/' },
      { label: '20 家机场横向对比工具', href: '/duibi/' },
      { label: '全部原创文章与 200 篇规划', href: '/wenzhang/' },
      { label: '环球梯核心评测方法与档案', href: '/wenzhang/huanqiuti-2027-flagship-evaluation-framework/' },
      { label: '20 家排行榜评定维度解析', href: '/wenzhang/2027-airport-ranking-methodology-guide/' },
    ],
  },
  {
    id: 'plans-calculator',
    title: '套餐结构与单GB精算',
    links: [
      { label: '套餐比较与单 GB 成本计算器', href: '/taocan/' },
      { label: '月付 / 年付 / 不限时流量包策略', href: '/wenzhang/airport-plan-cost-per-gb-model-2027/' },
      { label: '机场选购防踩坑与计费核查', href: '/wenzhang/airport-subscription-security-dns-leak-prevention/' },
      { label: '站内全文检索（品牌/文章/FAQ）', href: '/sousuo/' },
    ],
  },
  {
    id: 'clients-protocols',
    title: '客户端与协议知识库',
    links: [
      { label: '客户端与分流教程中心', href: '/jiaocheng/' },
      { label: 'Clash Verge Rev 与 sing-box 指南', href: '/wenzhang/clash-verge-singbox-subscription-setup-2027/' },
      { label: '订阅链接安全与隐私防护', href: '/wenzhang/airport-subscription-security-dns-leak-prevention/' },
      { label: '机场常见问题中心（FAQ Hub）', href: '/wenda/' },
    ],
  },
  {
    id: 'editorial-compliance',
    title: '编辑准则、披露与联系',
    links: [
      { label: '关于机场加速2027', href: '/guanyu/' },
      { label: '独立评测方法论', href: '/fangfalun/' },
      { label: '商业推广与返佣披露', href: '/pilu/' },
      { label: '隐私政策与数据零追踪', href: '/yinsi/' },
      { label: '免责声明与风险提示', href: '/mianze/' },
      { label: '联系编辑部与勘误反馈', href: '/lianxi/' },
    ],
  },
];
