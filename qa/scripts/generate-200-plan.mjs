import fs from 'node:fs';

const rankingsLock = JSON.parse(fs.readFileSync('src/data/rankings.lock.json', 'utf8'));
const brands = rankingsLock.rankings;
const other19 = brands.filter((b) => b.slug !== 'huanqiuti');

const items = [];
let idx = 1;

function assignBatch(i) {
  if (i <= 40) return 'batch-1';
  if (i <= 80) return 'batch-2';
  if (i <= 120) return 'batch-3';
  if (i <= 160) return 'batch-4';
  return 'batch-5';
}

function addItem(entry) {
  const i = idx++;
  items.push({
    index: i,
    batch: assignBatch(i),
    plannedFaqCount: 10,
    ...entry,
  });
}

// 1. 环球梯专题 (25 篇：含框架评测、与其余19家1v1对比、客户端/场景/红线/FAQ专题)
addItem({
  category: '环球梯专题',
  slug: 'huanqiuti-2027-flagship-evaluation-framework',
  title: '2027 环球梯核心评测与选型评估框架：为何它稳居全站第一推荐基准',
  primaryKeyword: '环球梯推荐 2027',
  searchIntent: 'commercial',
  outline: ['一、确立环球梯为全站核心基准的三大考量维度', '二、套餐核验红线与拒绝陈旧快照误导', '三、从下单到稳定运行的一线配置建议'],
  originalAngle: '以消费决策实验室维度重构基准模型，彻底隔离已取消15元旧快照。',
  diffFromHistoricalBlogs: '不套用旧站评测结构与过时套餐数字，重点围绕SSOT核验与主备配置逻辑展开。',
  relatedBrands: ['huanqiuti', 'dalaoyun', 'yunjixiexian'],
  internalLinks: ['/huanqiuti/', '/pinpai/huanqiuti/', '/paihangbang/', '/taocan/'],
  seededInPhase1: true,
});

const hqtCoreTopics = [
  ['huanqiuti-ssot-pricing-audit-guide-2027', '2027 环球梯套餐结构核验指南与已取消档位识别手册', '环球梯套餐核验 2027', 'commercial'],
  ['huanqiuti-client-clash-verge-singbox-2027', '2027 环球梯客户端适配实操：Clash Verge Rev 与 sing-box 导入调优', '环球梯客户端配置 2027', 'informational'],
  ['huanqiuti-ai-coding-stability-workflow-2027', '使用环球梯接入海外 AI 编程与对话工具的固定出口策略', '环球梯 AI 工具配置 2027', 'informational'],
  ['huanqiuti-monthly-vs-annual-decision-2027', '2027 环球梯月付试水与长周期续费转换决策门槛分析', '环球梯月付年付对比 2027', 'commercial'],
  ['huanqiuti-multi-device-concurrency-guide-2027', '多终端家庭与个人工作台使用环球梯的设备并发管理规范', '环球梯多设备限制 2027', 'informational'],
];

for (const [slug, title, kw, intent] of hqtCoreTopics) {
  addItem({
    category: '环球梯专题',
    slug,
    title,
    primaryKeyword: kw,
    searchIntent: intent,
    outline: ['一、真实使用需求与前提边界梳理', '二、核查清单与关键配置参数步骤', '三、常见误区排查与主备容灾搭配'],
    originalAngle: '聚焦实操决策链条与消费合规边界，完全依据一手核验口径编写。',
    diffFromHistoricalBlogs: '摒弃流水账式参数罗列，按操作流程与排错节点重组大纲。',
    relatedBrands: ['huanqiuti', 'dalaoyun'],
    internalLinks: ['/huanqiuti/', '/pinpai/huanqiuti/', '/jiaocheng/'],
  });
}

// 19 篇：环球梯 vs 其余 19 家 1v1 对比
for (const b of other19) {
  addItem({
    category: '环球梯专题',
    slug: `huanqiuti-vs-${b.slug}-comparison-2027`,
    title: `2027 环球梯与${b.name}深度横向比较：榜单定位、配置门槛与场景取舍`,
    primaryKeyword: `环球梯对比${b.name} 2027`,
    searchIntent: 'commercial',
    outline: [
      `一、第1名环球梯与第${b.rank}名${b.name}的榜单梯队差异`,
      '二、主流客户端适配度与日常管理复杂度对照',
      '三、主力选型与双通道主备组合决策建议',
    ],
    originalAngle: `围绕第1名旗舰标尺与第${b.rank}名${b.name}的互补性进行客观场景拆分。`,
    diffFromHistoricalBlogs: '不复制旧站同质化模板，结合机场加速2027独立排名锁与真实资料核验标准独立起草。',
    relatedBrands: ['huanqiuti', b.slug],
    internalLinks: ['/huanqiuti/', `/pinpai/${b.slug}/`, '/duibi/', '/paihangbang/'],
  });
}

// 2. 品牌深度评测 (20 篇：每家品牌1篇独立深度解析)
for (const b of brands) {
  addItem({
    category: '品牌深度评测',
    slug: `${b.slug}-independent-evaluation-2027`,
    title: `2027 ${b.name}独立档案评测：第${b.rank}名定位解析、消费核验要点与适配建议`,
    primaryKeyword: `${b.name}评测 2027`,
    searchIntent: 'commercial',
    outline: [
      `一、${b.name}在20家核心榜单中的梯队位置与核心特征`,
      '二、账号注册、订阅兼容性与客户端实操要点',
      '三、下单前必查消费条款与合理备选对照',
    ],
    originalAngle: `从消费风控、可用性检查清单与真实场景匹配度出发撰写${b.name}独立档案评测。`,
    diffFromHistoricalBlogs: '严格不虚构跑分和未经核实的旧价格，建立独立的审核与实操视角。',
    relatedBrands: b.slug === 'huanqiuti' ? ['huanqiuti', 'dalaoyun'] : [b.slug, 'huanqiuti'],
    internalLinks: [`/pinpai/${b.slug}/`, '/ceping/', '/paihangbang/'],
  });
}

// 3. 综合排行榜 (12 篇)
addItem({
  category: '综合排行榜',
  slug: '2027-airport-ranking-methodology-guide',
  title: '2027 机场排行榜评定维度与固定排位机制透明说明书',
  primaryKeyword: '2027 机场排行榜',
  searchIntent: 'informational',
  outline: ['一、为什么要建立全站统一的持久化锁定榜单', '二、现役20家目录与历史23家名单的严格隔离', '三、读者如何高效利用榜单完成首轮筛选'],
  originalAngle: '以公开机制透明化建立信任，详细剖析持久化排名文件与23家隔离规则。',
  diffFromHistoricalBlogs: '围绕机场加速2027自建排行榜锁数据结构展开，独立于其他站点叙事。',
  relatedBrands: ['huanqiuti', 'dalaoyun', 'yunjixiexian', 'liulianyun', 'shanyue'],
  internalLinks: ['/paihangbang/', '/pinpai/', '/duibi/'],
  seededInPhase1: true,
});

const rankingTopics = [
  ['top-3-airports-selection-benchmark-2027', '2027 机场前三甲深度梳理：环球梯、大佬云与云界线选型分工', '2027 机场前三名推荐', 'commercial'],
  ['tier-4-to-6-airports-analysis-2027', '2027 机场榜单第4至6名梯队解析：榴莲云、闪电鼠与神行加速定位对照', '2027 机场第二梯队推荐', 'commercial'],
  ['tier-7-to-9-airports-guide-2027', '2027 机场第7至9名进阶阵营：闪跃、极连云与光速云选购观察', '闪跃极连云光速云对比 2027', 'commercial'],
  ['tier-10-to-20-brands-directory-2027', '2027 机场第10至20名完整品牌索引：补充池筛选与防踩坑指南', '2027 机场品牌大全', 'informational'],
  ['monthly-pay-airports-decision-rank-2027', '2027 月付机场推荐指南：低试错成本筛选逻辑与重点品牌盘点', '月付机场推荐 2027', 'commercial'],
  ['annual-pay-airports-safety-rank-2027', '2027 年付机场挑选与风险评估：长期周期前置验证清单', '年付机场推荐 2027', 'commercial'],
  ['onetime-traffic-pack-airports-guide-2027', '2027 按量不限时流量包机场挑选法则与休眠条款排查', '不限时流量包机场推荐 2027', 'commercial'],
  ['beginner-friendly-airports-2027', '2027 新手友好型机场推荐榜：从客户端一键导入到首次顺利联网', '新手机场推荐 2027', 'commercial'],
  ['dual-airport-redundancy-matrix-2027', '2027 主备双机场高可用搭配榜：主力核心与轻量备用组合策略', '主备机场组合推荐 2027', 'commercial'],
  ['active-20-vs-historical-23-isolation-2027', '现役20家核心机场名单与历史23家参考档案的边界与演进说明', '20家核心机场名单 2027', 'informational'],
  ['broadband-carrier-airport-matching-2027', '2027 电信、联通与移动宽带环境下的机场分层测试与排名参考', '三大运营商机场选择 2027', 'informational'],
];

for (const [slug, title, kw, intent] of rankingTopics) {
  addItem({
    category: '综合排行榜',
    slug,
    title,
    primaryKeyword: kw,
    searchIntent: intent,
    outline: ['一、该榜单维度的核心筛选原则', '二、对应梯队品牌定位与差异对照', '三、本地实测验证与防误判建议'],
    originalAngle: '依据统一锁定排名文件提供分场景检索切面，拒绝主观虚假打分。',
    diffFromHistoricalBlogs: '采用机场加速2027独立梯队模型与核验标准，结构完全原创。',
    relatedBrands: ['huanqiuti', 'dalaoyun', 'yunjixiexian'],
    internalLinks: ['/paihangbang/', '/pinpai/', '/ceping/'],
  });
}

// 4. 品牌对比 (24 篇：1v1 与多品牌梯队组合对比，避开与环球梯19篇重复)
const pairComparisons = [
  ['dalaoyun', 'yunjixiexian', '2027 大佬云与云界线横向对比：第2名与第3名主力备选怎么选', '大佬云对比云界线 2027'],
  ['dalaoyun', 'liulianyun', '2027 大佬云 vs 榴莲云对比解析：三甲席位与第四名梯队的差异', '大佬云对比榴莲云 2027'],
  ['dalaoyun', 'shanyue', '2027 大佬云与闪跃消费对照：核心优选与第七名进阶档位评估', '大佬云对比闪跃 2027'],
  ['yunjixiexian', 'shandianshu', '2027 云界线 vs 闪电鼠比较：前三甲守门与强推序列第五名对比', '云界线对比闪电鼠 2027'],
  ['yunjixiexian', 'shenxingjiasu', '2027 云界线与神行加速横向对比：日常轻量与多端办公适应性', '云界线对比神行加速 2027'],
  ['liulianyun', 'shandianshu', '2027 榴莲云 vs 闪电鼠深度对比：4–6名强推梯队内部抉择', '榴莲云对比闪电鼠 2027'],
  ['liulianyun', 'shenxingjiasu', '2027 榴莲云与神行加速评测对照：多场景容灾备用挑选要点', '榴莲云对比神行加速 2027'],
  ['shandianshu', 'shenxingjiasu', '2027 闪电鼠 vs 神行加速对比分析：移动端与桌面办公适配权衡', '闪电鼠对比神行加速 2027'],
  ['shanyue', 'jilianyun', '2027 闪跃与极连云对比解析：第7名与第8名固定位次横向评估', '闪跃对比极连云 2027'],
  ['shanyue', 'guangsuyun', '2027 闪跃 vs 光速云综合比对：进阶梯队选型与避坑核查点', '闪跃对比光速云 2027'],
  ['jilianyun', 'guangsuyun', '2027 极连云与光速云深度比较：第8名和第9名核心区别', '极连云对比光速云 2027'],
  ['guangnianti', 'tiziyun', '2027 光年梯 vs 梯子云对比研究：第十与十一名档案核验指南', '光年梯对比梯子云 2027'],
  ['kexinyun', 'langwang', '2027 可信云与浪网对比：条款透明度与日常图文浏览体验对照', '可信云对比浪网 2027'],
  ['muguangjiasu', 'kuaili', '2027 暮光加速 vs 快狸横向对照：晚高峰测试与跨设备协同对比', '暮光加速对比快狸 2027'],
  ['bianyuanjiedian', 'feiv', '2027 边缘节点与飞V对比解析：小众区域需求与短名品牌检索注意', '边缘节点对比飞V 2027'],
  ['sujie', 'yinxingren', '2027 速界 vs 隐形人比对指南：速度预期管理与隐私防泄露核查', '速界对比隐形人 2027'],
  ['yinxingren', 'lingdongyun', '2027 隐形人与灵动云对比：隐私隔离配置与弹性流量包适配', '隐形人对比灵动云 2027'],
  ['dalaoyun', 'jilianyun', '2027 大佬云 vs 极连云对照：如何搭建高稳定主备双订阅方案', '大佬云对比极连云 2027'],
  ['yunjixiexian', 'guangsuyun', '2027 云界线与光速云比较：三甲基准与前九守门品牌的预算平衡', '云界线对比光速云 2027'],
  ['liulianyun', 'shanyue', '2027 榴莲云 vs 闪跃横向比较：第4名与第7名交叉对比清单', '榴莲云对比闪跃 2027'],
  ['shandianshu', 'guangnianti', '2027 闪电鼠与光年梯比较：前六梯队与十名档案池过渡考察', '闪电鼠对比光年梯 2027'],
  ['shenxingjiasu', 'kexinyun', '2027 神行加速 vs 可信云比对：多端并发管理与合规条款检查', '神行加速对比可信云 2027'],
  ['tiziyun', 'muguangjiasu', '2027 梯子云与暮光加速对比：常见重名排雷与晚高峰测试法', '梯子云对比暮光加速 2027'],
  ['feiv', 'lingdongyun', '2027 飞V vs 灵动云对照解析：协议兼容性与潮汐流量消费模型', '飞V对比灵动云 2027'],
];

for (const [a, b, title, kw] of pairComparisons) {
  addItem({
    category: '品牌对比',
    slug: `${a}-vs-${b}-2027`,
    title,
    primaryKeyword: kw,
    searchIntent: 'commercial',
    outline: [
      '一、双方在 2027 锁定榜单中的位置与适用定位差异',
      '二、客户端配置难度、倍率条款与风控要素对比',
      '三、不同预算与使用强度下的二选一最终建议',
    ],
    originalAngle: '围绕真实决策维度构建对比矩阵，杜绝编造虚构测速数据进行拉踩。',
    diffFromHistoricalBlogs: '基于机场加速2027持久化排序体系与独立消费核查视角成文。',
    relatedBrands: [a, b, 'huanqiuti'],
    internalLinks: [`/pinpai/${a}/`, `/pinpai/${b}/`, '/duibi/'],
  });
}

// 5. 套餐与单GB分析 (18 篇)
addItem({
  category: '套餐与单GB分析',
  slug: 'airport-plan-cost-per-gb-model-2027',
  title: '2027 机场套餐单 GB 成本精算模型：月付、年付、不限时与倍率陷阱拆解',
  primaryKeyword: '机场套餐价格比较 2027',
  searchIntent: 'commercial',
  outline: ['一、单 GB 真实成本的四要素核心公式', '二、月付、年付和不限时流量包该如何组合', '三、下单前必查的四处细则'],
  originalAngle: '提出包含通道手续费与倍率系数的四要素可验证公式。',
  diffFromHistoricalBlogs: '结合站内原生前端精算器构建交互对照体验，避免空泛议价。',
  relatedBrands: ['huanqiuti', 'dalaoyun', 'yunjixiexian'],
  internalLinks: ['/taocan/', '/pinpai/', '/huanqiuti/'],
  seededInPhase1: true,
});

const planTopics = [
  ['airport-billing-traps-and-node-multiplier-guide', '机场节点倍率与流量折算陷阱全解：2x与0.5x如何左右实际单价', '机场节点倍率怎么算 2027', 'informational'],
  ['payment-gateway-fee-hidden-cost-2027', '2027 机场结账手续费与汇率溢价排查：如何核算实际付款总额', '机场支付手续费核算 2027', 'informational'],
  ['how-much-gb-traffic-per-month-2027', '每月到底需要多少 GB 机场流量：网页查阅、AI编程与4K观影测算表', '机场每月流量估算 2027', 'informational'],
  ['first-order-discount-vs-renewal-price-2027', '首单优惠码与长期循环折扣的区别：拆解机场续费涨价套路', '机场优惠码续费区别 2027', 'commercial'],
  ['shared-family-vs-personal-plan-2027', '个人独享账号与家庭多设备套餐边界：同时在线设备数怎么算才划算', '机场设备并发限制计算 2027', 'commercial'],
  ['student-lightweight-airport-budget-2027', '2027 学生党与轻度文献检索用户机场套餐预算规划指南', '学生机场套餐选购 2027', 'commercial'],
  ['heavy-4k-streaming-traffic-budget-2027', '高频流媒体观影人群的机场流量梯度与单GB压降策略', '高流量机场套餐挑选 2027', 'commercial'],
  ['traffic-reset-date-billing-cycle-2027', '自然月1号重置与按购买日顺延重置：机场账单日规则避坑', '机场流量重置日期规则 2027', 'informational'],
  ['mid-month-traffic-exhausted-solutions-2027', '月付流量月中提前耗尽怎么办：重置包、升档与备用通道成本对比', '机场流量提前用完怎么办 2027', 'informational'],
  ['refund-policy-audit-before-buying-2027', '购买机场前必看的退款边界条款：虚拟网络服务售后维权常识', '机场退款政策核查 2027', 'informational'],
  ['low-price-unlimited-traffic-scam-warning-2027', '警惕“超低价永久无限流量”宣传：从机房带宽成本拆解行业真相', '低价无限流量机场真相 2027', 'informational'],
  ['developer-git-docker-traffic-estimate-2027', '研发工程师拉取 GitHub 与 Docker 镜像的流量预算估算方法', '程序员机场流量估算 2027', 'informational'],
  ['plan-upgrade-proration-logic-2027', '套餐升级折算与旧周期余量抵扣机制：主流面板计费差异解析', '机场套餐升级折算规则 2027', 'informational'],
  ['coupon-verification-checklist-2027', '2027 机场优惠码核验与结账实时折扣检查操作流程', '机场优惠码使用教程 2027', 'transactional'],
  ['small-vs-large-pack-marginal-cost-2027', '小流量入门包与大流量高阶包的边际单GB递减规律剖析', '机场大小流量包单价对比 2027', 'commercial'],
  ['team-vs-individual-airport-cost-2027', '多人小型团队共用机场账号的合规隐患与预算拆账评估', '多人共用机场账号风险 2027', 'informational'],
  ['historical-price-snapshot-vs-live-pricing-2027', '为什么不能拿两年前的旧价格攻略买机场：动态调价核验指南', '机场最新价格核验指南 2027', 'informational'],
];

for (const [slug, title, kw, intent] of planTopics) {
  addItem({
    category: '套餐与单GB分析',
    slug,
    title,
    primaryKeyword: kw,
    searchIntent: intent,
    outline: ['一、计费规则与真实成本构成解析', '二、常见消费误区与对照精算案例', '三、下单前实操检查清单'],
    originalAngle: '彻底围绕可验证算价逻辑与条款披露展开，杜绝引用作废历史报价。',
    diffFromHistoricalBlogs: '提供通用方法论框架与计算器联动路径，无机械套版。',
    relatedBrands: ['huanqiuti', 'dalaoyun', 'yunjixiexian'],
    internalLinks: ['/taocan/', '/pinpai/', '/wenda/'],
  });
}

// 6. 计费周期专题 (16 篇)
const billingTopics = [
  ['why-start-with-monthly-plan-2027', '为什么新入手任何机场都建议先选单月周期试跑两周以上', '机场新手为什么要先月付 2027', 'informational'],
  ['quarterly-plan-sweet-spot-2027', '季付套餐是不是性价比与风控之间的最佳甜点周期', '机场季付套餐划算吗 2027', 'commercial'],
  ['semi-annual-vs-annual-lockin-risk-2027', '半年付和年付机场套餐的资金沉没风险与前置验证清单', '机场年付风险评估 2027', 'commercial'],
  ['non-expiring-traffic-pack-dormancy-rules-2027', '按量不限时流量包的隐形休眠清零规则与长期保活技巧', '不限时流量包会过期吗 2027', 'informational'],
  ['tidal-usage-seasonal-billing-strategy-2027', '学术寒暑假与项目周期波动型用户的潮汐机场采购法', '季节性用机场怎么买省钱 2027', 'commercial'],
  ['backup-airport-onetime-budget-2027', '用按量计费方案给主力机场配一把“不限时安全伞”的实操模型', '按量备用机场搭建方案 2027', 'commercial'],
  ['auto-renewal-cancellation-check-2027', '检查面板是否默认开启自动续费或余额自动扣款的账单自查指南', '机场取消自动续费检查 2027', 'informational'],
  ['balance-topup-vs-direct-checkout-2027', '先充值面板余额再买套餐和直接扫码付款的售后差异对比', '机场充值余额购套餐区别 2027', 'informational'],
  ['holiday-promotion-rational-buying-2027', '面对双十一、黑五与春节机场促销季的理性囤货边界指南', '机场促销季买多久合适 2027', 'commercial'],
  ['cross-year-subscription-management-2027', '多品牌机场订阅到期日历管理与续费前复核清单', '多机场订阅到期管理 2027', 'informational'],
  ['trial-traffic-pack-evaluation-protocol-2027', '利用小时级或短天试用包进行本地宽带晚高峰压力测验的标准流程', '机场试用套餐测试方法 2027', 'informational'],
  ['multi-month-combo-for-freelancers-2027', '自由职业者跨境接单周期的弹性流量组合与财务记账建议', '自由职业者机场周期方案 2027', 'commercial'],
  ['device-upgrade-and-subscription-transfer-2027', '更换主力电脑或手机时的跨周期订阅平滑迁移指南', '换新手机机场订阅迁移 2027', 'informational'],
  ['panel-account-recovery-and-email-safety-2027', '长周期年付用户如何做好注册邮箱防丢失与面板凭证备份', '机场长期账号邮箱防丢 2027', 'informational'],
  ['monthly-fixed-budget-ceiling-2027', '如何为个人年度跨境工具支出设定合理的月均预算上限', '个人机场预算分配建议 2027', 'informational'],
  ['switching-main-airport-gracefully-2027', '当主力机场不再合用时如何无缝交接过渡到下一家候选品牌', '更换主力机场平稳过渡 2027', 'informational'],
];

for (const [slug, title, kw, intent] of billingTopics) {
  addItem({
    category: '计费周期专题',
    slug,
    title,
    primaryKeyword: kw,
    searchIntent: intent,
    outline: ['一、该周期模式的核心适用人群与痛点', '二、真实使用场景下的利弊权衡', '三、可执行的操作步骤与止损底线'],
    originalAngle: '以理性消费金融视角剖析周期锁定与现金流风险。',
    diffFromHistoricalBlogs: '聚焦消费决策与日常运维衔接，避免空洞数字堆砌。',
    relatedBrands: ['huanqiuti', 'dalaoyun', 'yunjixiexian'],
    internalLinks: ['/taocan/', '/paihangbang/', '/wenzhang/airport-plan-cost-per-gb-model-2027/'],
  });
}

// 7. 使用场景推荐 (20 篇)
const scenarioTopics = [
  ['remote-work-stable-airport-requirements-2027', '2027 跨境远程办公与视频会议机场核心需求拆解与配置原则', '远程办公机场选择 2027', 'commercial'],
  ['academic-research-google-scholar-workflow-2027', '高校科研检索 Google Scholar 与文献数据库稳定访问方案', '科研学术机场推荐 2027', 'commercial'],
  ['cross-border-ecommerce-ip-isolation-2027', '跨境电商卖家日常查资料与店铺后台合规网络隔离要点提醒', '跨境电商机场注意事项 2027', 'informational'],
  ['software-developer-github-npm-docker-2027', '2027 程序员与全栈开发者终端加速：GitHub、npm 与 Docker 稳定实践', '程序员开发机场推荐 2027', 'commercial'],
  ['linux-workstation-headless-proxy-2027', 'Linux 桌面与无头开发服务器命令行终端代理环境标准化配置', 'Linux 服务器代理配置 2027', 'informational'],
  ['multi-os-household-network-planning-2027', '家庭多设备（Win/Mac/iOS/Android）混合环境下如何统一管理订阅', '家庭多设备机场管理 2027', 'informational'],
  ['digital-nomad-hotel-wifi-security-2027', '数字游民与商旅人士在酒店及咖啡馆公共 Wi-Fi 下的加密联网防护', '出差公共WiFi机场安全 2027', 'informational'],
  ['designers-figma-behance-asset-sync-2027', 'UI 设计师访问 Figma、Dribbble 与海外素材库的低丢包节点策略', '设计师机场使用技巧 2027', 'informational'],
  ['overseas-university-application-portal-2027', '留学申请季稳定登录海外院校网申系统与提交材料的节点锁定技巧', '留学网申机场稳定性 2027', 'informational'],
  ['campus-network-ipv6-compatibility-2027', '高校校园网（CERNET / 双栈网络）使用机场客户端的常见故障排除', '校园网机场配置排查 2027', 'informational'],
  ['apple-developer-xcode-archive-proxy-2027', 'iOS 开发者使用 Xcode 与 Swift Package Manager 拉取依赖包代理调优', 'Xcode 代理加速配置 2027', 'informational'],
  ['python-conda-huggingface-model-download-2027', 'AI 算法学习者拉取 Hugging Face 模型与 PyPI 依赖的稳定转发建议', 'HuggingFace 下载代理配置 2027', 'informational'],
  ['android-studio-gradle-sync-proxy-2027', 'Android Studio Gradle 同步海外仓库超时问题的 TUN 与 HTTP 代理配置', 'Gradle 代理加速设置 2027', 'informational'],
  ['obsidian-notion-cloud-sync-stability-2027', 'Notion 与跨平台笔记软件通过规则分流实现低延迟实时同步', 'Notion 加速分流配置 2027', 'informational'],
  ['international-stock-market-app-delay-2027', '海外财经资讯与行情软件降低首包卡顿的区域节点挑选建议', '海外财经软件节点选择 2027', 'informational'],
  ['telegram-discord-media-loading-optimization-2027', 'Telegram 与 Discord 图片视频加载缓慢时的分流规则及协议检查', 'Telegram 图片加载慢优化 2027', 'informational'],
  ['smart-tv-android-box-proxy-setup-2027', '客厅 Android TV 智能电视盒与客厅局域网共享代理的稳妥接法', '智能电视盒子代理配置 2027', 'informational'],
  ['steam-deck-console-store-network-note-2027', '掌机与主机游戏商店浏览及系统更新的旁路由分流边界说明', '游戏主机旁路由分流注意 2027', 'informational'],
  ['mobile-commute-subway-handoff-2027', '通勤地铁 Wi-Fi 与 5G 蜂窝网络频繁切换场景下的客户端快速重连调优', '手机切网机场断流优化 2027', 'informational'],
  ['lightweight-daily-news-reading-setup-2027', '以海外新闻、技术博客与 RSS 阅读为主的低功耗轻量化日常方案', '轻度阅读机场省流方案 2027', 'informational'],
];

for (const [slug, title, kw, intent] of scenarioTopics) {
  addItem({
    category: '使用场景推荐',
    slug,
    title,
    primaryKeyword: kw,
    searchIntent: intent,
    outline: ['一、该使用场景对网络特征的真实要求', '二、节点地区、规则分流与客户端配置要点', '三、常见风控规避与主备保障建议'],
    originalAngle: '贴近真实工作流与软件工具链痛点，提供可落地的配置文件思路。',
    diffFromHistoricalBlogs: '每篇聚焦单一典型工作或生活场景，避免泛泛而谈。',
    relatedBrands: ['huanqiuti', 'dalaoyun', 'yunjixiexian'],
    internalLinks: ['/jiaocheng/', '/pinpai/huanqiuti/', '/paihangbang/'],
  });
}

// 8. AI与流媒体场景 (20 篇)
const aiStreamTopics = [
  ['chatgpt-claude-clean-ip-node-binding-2027', '2027 稳定访问 ChatGPT 与 Claude 的节点绑定策略：告别频繁人机验证', 'ChatGPT 机场节点配置 2027', 'informational'],
  ['gemini-ai-studio-region-support-2027', '使用 Google Gemini 与 AI Studio 时的受支持国家地区与出口校验', 'Gemini 可用地区节点设置 2027', 'informational'],
  ['cursor-copilot-ide-streaming-proxy-2027', 'Cursor 与 GitHub Copilot 代码补全防断流：IDE 内置代理与 TUN 配置', 'Cursor 代理稳定设置 2027', 'informational'],
  ['openai-api-cli-rate-limit-vs-ip-2027', '本地调用海外大模型 API 时如何区分配额限流与机场出口 IP 拦截', '大模型 API 代理报错排查 2027', 'informational'],
  ['midjourney-discord-image-generation-2027', 'Midjourney 与海外 AI 绘图平台高清出图预览的分流提速方法', 'AI 绘图平台代理优化 2027', 'informational'],
  ['perplexity-search-low-latency-routing-2027', 'AI 搜索引擎 Perplexity 日常高频检索的最低首包延迟优化思路', 'Perplexity 节点延迟优化 2027', 'informational'],
  ['ai-voice-realtime-websocket-stability-2027', 'AI 实时语音对话 WebSocket 长连接防卡顿与节点抖动排查', 'AI 语音对话断流排查 2027', 'informational'],
  ['multi-ai-platform-split-rule-group-2027', '在 Clash Verge Rev 中打造一条独立的「AI 工具专用策略组」完整指南', 'Clash AI 分流策略组教程 2027', 'informational'],
  ['netflix-non-self-produced-unlock-logic-2027', 'Netflix 自制剧与非自制剧解锁差异科普：为什么有时只能看部分片库', 'Netflix 解锁原理科普 2027', 'informational'],
  ['youtube-4k-buffering-vs-peak-bandwidth-2027', 'YouTube 4K 视频播放自动降画质的真实瓶颈排查与码率常识', 'YouTube 4K 卡顿排查 2027', 'informational'],
  ['disney-plus-hulu-strict-ip-checks-2027', 'Disney+ 与海外流媒体平台对机房 IP 段风控收紧后的观察与应对', '流媒体风控检查常识 2027', 'informational'],
  ['spotify-region-14-day-travel-rule-2027', 'Spotify 免费版跨区 14 天校验规则与稳定地区节点绑定注意事项', 'Spotify 地区节点绑定注意 2027', 'informational'],
  ['apple-tv-plus-region-alignment-2027', 'Apple TV+ 与海外流媒体账号地区与代理出口保持一致的实操提示', 'Apple TV+ 节点地区一致 2027', 'informational'],
  ['twitch-live-low-latency-hls-2027', 'Twitch 海外高清直播低延迟模式卡顿的节点地区与缓冲设置调整', 'Twitch 直播缓冲优化 2027', 'informational'],
  ['youtube-premium-family-region-risk-2027', '流媒体家庭组与个人订阅期间频繁切换多国节点的账号风险提醒', '流媒体切换节点风险提醒 2027', 'informational'],
  ['ios-youtube-ads-and-background-routing-2027', '移动端流媒体客户端在规则模式下的路由域名补充与流量控制', '手机流媒体分流规则优化 2027', 'informational'],
  ['anthropic-claude-session-persistence-2027', '防止 Claude 长对话上下文中途因节点轮询触发风控踢出的锁区技巧', 'Claude 节点防风控固定 2027', 'informational'],
  ['sora-runway-video-generation-bandwidth-2027', 'AI 视频生成平台大体积成片预览下载时的带宽稳定性与节点挑选', 'AI 视频生成下载代理技巧 2027', 'informational'],
  ['browser-profile-isolation-for-ai-work-2027', '配合独立浏览器配置文件隔离国内娱乐与海外 AI 账号风控指纹', '浏览器多配置防关联指南 2027', 'informational'],
  ['ai-plus-streaming-dual-group-design-2027', '将高频 AI 工作流与高带宽流媒体流量分流到不同节点的双策略实践', 'AI 与流媒体双策略分流 2027', 'informational'],
];

for (const [slug, title, kw, intent] of aiStreamTopics) {
  addItem({
    category: 'AI与流媒体场景',
    slug,
    title,
    primaryKeyword: kw,
    searchIntent: intent,
    outline: ['一、目标平台的网络识别机制与痛点', '二、节点地区绑定与分流策略设置', '三、实操故障自检与隐私风控注意事项'],
    originalAngle: '以2027主流大模型编程、实时语音和流媒体风控机制为核心展开实用方案。',
    diffFromHistoricalBlogs: '专注策略组设计与会话一致性管理，不伪造解锁截图。',
    relatedBrands: ['huanqiuti', 'dalaoyun', 'liulianyun'],
    internalLinks: ['/jiaocheng/', '/huanqiuti/', '/wenzhang/clash-verge-singbox-subscription-setup-2027/'],
  });
}

// 9. 客户端与协议教程 (22 篇)
addItem({
  category: '客户端与协议教程',
  slug: 'clash-verge-singbox-subscription-setup-2027',
  title: '2027 主流机场客户端配置全解：Clash Verge Rev、sing-box 与 Shadowrocket 实操',
  primaryKeyword: '机场客户端配置教程 2027',
  searchIntent: 'informational',
  outline: ['一、2027 各平台推荐开源/正规客户端矩阵', '二、正确导入订阅与开启规则分流的三个动作', '三、开发终端必备：什么时候需要开启 TUN 模式'],
  originalAngle: '结合 Mihomo 与 sing-box 最新生态现状梳理一站式全平台实操。',
  diffFromHistoricalBlogs: '淘汰已停更老版本教程，专注开源可审计与 TUN 安全边界。',
  relatedBrands: ['huanqiuti', 'dalaoyun', 'yunjixiexian'],
  internalLinks: ['/jiaocheng/', '/wenzhang/airport-subscription-security-dns-leak-prevention/', '/pinpai/'],
  seededInPhase1: true,
});

const clientTopics = [
  ['clash-verge-rev-windows-full-guide-2027', 'Windows 11 安装与深度配置 Clash Verge Rev 完整图文思路指南', 'Clash Verge Rev Windows 教程 2027', 'informational'],
  ['clash-verge-rev-macos-apple-silicon-2027', 'macOS Apple Silicon 芯片电脑运行 Clash Verge Rev 权限与常驻优化', 'Clash Verge Rev Mac 教程 2027', 'informational'],
  ['sing-box-desktop-migration-guide-2027', '从 Clash 生态平滑体验 sing-box 现代通用内核的配置思维转换', 'sing-box 桌面教程 2027', 'informational'],
  ['mihomo-party-beginner-setup-2027', 'Mihomo Party 桌面客户端上手与常见覆写规则界面详解', 'Mihomo Party 使用教程 2027', 'informational'],
  ['shadowrocket-ios-auto-rule-setup-2027', 'iOS Shadowrocket 规则分流、本地脚本与延迟自动测试进阶指南', 'Shadowrocket 配置教程 2027', 'informational'],
  ['stash-ios-clash-rule-compatible-2027', '苹果生态 Stash 客户端兼容 Clash 托管订阅与 iCloud 同步实践', 'Stash iOS 教程 2027', 'informational'],
  ['android-clash-meta-battery-background-2027', 'Android 端 Clash Meta 后台保活与分应用代理（Per-App）设置', 'Android Clash 分应用代理 2027', 'informational'],
  ['openclash-openwrt-router-stability-2027', '家庭软路由 OpenClash 长期稳定运行配置：内存控制与 DNS 避坑', 'OpenClash 软路由调优 2027', 'informational'],
  ['vless-reality-protocol-principles-2027', 'VLESS 与 Reality 传输机制科普：为什么现代机场普遍采用它', 'VLESS Reality 协议科普 2027', 'informational'],
  ['trojan-tls-architecture-explained-2027', 'Trojan 协议基于标准 TLS 伪装的工作原理及客户端参数理解', 'Trojan 协议原理解析 2027', 'informational'],
  ['hysteria2-udp-congestion-control-2027', 'Hysteria2 协议在弱网高丢包环境下的速度表现与校园网限制说明', 'Hysteria2 协议适用场景 2027', 'informational'],
  ['iepl-iplc-vs-bgp-transit-explained-2027', '看懂机场宣传术语：BGP 中转、IPLC 与 IEPL 专线的底层逻辑区别', 'IEPL 和 BGP 中转区别 2027', 'informational'],
  ['mihomo-script-merge-custom-rules-2027', '使用 Clash Verge Rev 扩展覆写脚本实现自定义工作域名永不丢失', 'Clash 订阅覆写脚本教程 2027', 'informational'],
  ['rule-provider-geosite-geoip-update-2027', '理解 GeoSite、GeoIP 数据库与 Rule-Provider 规则集自动更新机制', 'GeoSite 规则集更新科普 2027', 'informational'],
  ['tun-mode-vs-system-proxy-deep-dive-2027', '系统代理与 TUN 虚拟网卡底层转发差异及局域网设备互访排除配置', 'TUN 模式与系统代理区别 2027', 'informational'],
  ['url-test-vs-fallback-vs-load-balance-2027', '机场策略组模式怎么选：自动测速、故障转移与负载均衡差异对比', 'Clash 策略组模式选择 2027', 'informational'],
  ['fake-ip-vs-redir-host-dns-2027', '代理内核 DNS 模式对比：Fake-IP 与 Redir-Host 各自的适用边界', 'Fake-IP DNS 原理解析 2027', 'informational'],
  ['terminal-git-ssh-curl-proxy-config-2027', '命令行工具 Git、SSH over HTTPS 与 Curl 独立走代理的环境变量配置', 'Git 终端代理配置方法 2027', 'informational'],
  ['v2rayn-windows-classic-setup-2027', 'Windows 经典轻量客户端 v2rayN 搭配 sing-box/Xray 核心配置要点', 'v2rayN 配置使用指南 2027', 'informational'],
  ['lan-proxy-sharing-for-secondary-devices-2027', '利用电脑开启允许局域网连接（Allow LAN）给平板或主机临时加速', '局域网共享代理设置教程 2027', 'informational'],
  ['client-system-clock-ntp-sync-troubleshoot-2027', '因电脑系统时钟偏差引起全节点 TLS 握手失败的快速诊断与校准', '代理连接时钟同步报错解决 2027', 'informational'],
];

for (const [slug, title, kw, intent] of clientTopics) {
  addItem({
    category: '客户端与协议教程',
    slug,
    title,
    primaryKeyword: kw,
    searchIntent: intent,
    outline: ['一、软件与协议的核心机制解析', '二、标准配置与参数设置步骤', '三、常见报错诊断与排障清单'],
    originalAngle: '以 2027 主流活跃维护客户端为准，强调开源验证与排错闭环。',
    diffFromHistoricalBlogs: '聚焦实操排障步骤，避免过时软件版本截图和冗余概念堆叠。',
    relatedBrands: ['huanqiuti', 'dalaoyun', 'yunjixiexian'],
    internalLinks: ['/jiaocheng/', '/wenzhang/clash-verge-singbox-subscription-setup-2027/', '/pinpai/'],
  });
}

// 10. 选购与风险指南 (13 篇)
addItem({
  category: '选购与风险指南',
  slug: 'airport-subscription-security-dns-leak-prevention',
  title: '机场订阅链接安全与 DNS 防污染指南：远离订阅泄露、假站钓鱼与分流漏洞',
  primaryKeyword: '机场订阅安全与DNS防污染 2027',
  searchIntent: 'informational',
  outline: ['一、订阅 URL 的本质：绝不轻易交给不明第三方', '二、封堵 DNS 污染与本地解析泄露', '三、账号隔离与长期运维自我保护习惯'],
  originalAngle: '将抽象安全知识转化为订阅Token防护、DNS接管及账户隔离三项可落地的检查动作。',
  diffFromHistoricalBlogs: '重点揭示第三方在线订阅转换隐患及仿冒搜索广告识别。',
  relatedBrands: ['huanqiuti', 'kexinyun', 'yinxingren'],
  internalLinks: ['/jiaocheng/', '/yinsi/', '/pinpai/'],
  seededInPhase1: true,
});

const riskTopics = [
  ['identify-phishing-mirror-airport-sites-2027', '2027 识别高仿钓鱼机场网站的六大特征与安全书签管理习惯', '仿冒机场网站识别方法 2027', 'informational'],
  ['airport-speed-test-scam-identification-2027', '为什么单张高带宽测速图不能代表好机场：识破伪造跑分陷阱', '机场测速图真假辨别 2027', 'informational'],
  ['why-avoid-cracked-one-click-vpn-apps-2027', '坚决远离第三方下载站所谓的破解版或魔改一键端：安全风险剖析', '破解版代理软件风险 2027', 'informational'],
  ['airport-audit-rules-and-bt-restrictions-2027', '什么是机场服务端审计规则：为什么不要挂着代理跑 BT 下载或发垃圾邮件', '机场审计规则科普 2027', 'informational'],
  ['verify-apple-id-safety-for-ios-clients-2027', 'iOS 用户获取海外代理 App 时的 Apple ID 安全规则：切勿登录系统 iCloud', '海外AppleID安全使用提示 2027', 'informational'],
  ['browser-webrtc-fingerprint-leak-check-2027', '浏览器 WebRTC 泄露检测与基础防指纹关联设置操作手册', 'WebRTC 泄露检测与关闭 2027', 'informational'],
  ['emergency-network-outage-checklist-2027', '遇到全网线路突然连不上时的五分钟自查顺序：宽带、时钟与客户端隔离', '机场突然全连不上排查 2027', 'informational'],
  ['rational-evaluation-of-airport-longevity-2027', '观察一家机场长期运营稳定度的五个客观细节：公告、工单与协议迭代', '如何判断机场是否可靠 2027', 'informational'],
  ['domestic-app-slowdown-under-global-proxy-2027', '开着代理导致国内微信、淘宝与网银变卡或报错的根本原因及修复', '开代理国内网站变慢修复 2027', 'informational'],
  ['password-manager-for-multi-airport-users-2027', '同时维护主备多家机场账号时的密码隔离、防撞库与订阅保管方案', '多机场账号密码管理 2027', 'informational'],
  ['unsubscribe-and-cleanup-network-settings-2027', '停用某家机场或卸载客户端时如何彻底还原电脑系统代理与虚拟网卡', '卸载代理软件无法上网修复 2027', 'informational'],
  ['evaluating-reviews-and-affiliate-disclosure-2027', '读懂机场评测网站商业推广披露声明：区分客观核验事实与主观推介', '机场评测客观性辨别 2027', 'informational'],
];

for (const [slug, title, kw, intent] of riskTopics) {
  addItem({
    category: '选购与风险指南',
    slug,
    title,
    primaryKeyword: kw,
    searchIntent: intent,
    outline: ['一、常见安全或消费风险的成因剖析', '二、用户端可执行核查与防错动作', '三、发生异常后的应急止损流程'],
    originalAngle: '聚焦实证安全防护与理性决策边界，保护读者资产与账号安全。',
    diffFromHistoricalBlogs: '不制造恐慌言论，提供工程可验证的自检路径。',
    relatedBrands: ['huanqiuti', 'kexinyun', 'yinxingren'],
    internalLinks: ['/mianze/', '/pilu/', '/wenda/'],
  });
}

// 11. 常见问题专题 (10 篇)
const faqDigestTopics = [
  ['airport-beginner-faq-top-2027', '2027 机场选购入门常见问题精选：从零理解机场、订阅与分流', '机场新手常见问题 2027', 'informational'],
  ['huanqiuti-dedicated-faq-digest-2027', '2027 环球梯用户高频关注问题汇编：现行选型、多端配置与主备建议', '环球梯常见问题解答 2027', 'informational'],
  ['billing-traffic-multiplier-faq-2027', '机场计费周期、节点倍率与流量重置疑问集中解答专题', '机场计费与倍率问答 2027', 'informational'],
  ['windows-macos-client-troubleshooting-faq-2027', 'Windows 与 macOS 桌面端代理软件连接报错及断网疑难杂症问答', '桌面代理软件报错问答 2027', 'informational'],
  ['ios-android-mobile-proxy-faq-2027', 'iPhone 与 Android 手机使用 Shadowrocket 及 Clash 客户端高频问答', '手机代理软件常见问题 2027', 'informational'],
  ['ai-tools-and-streaming-access-faq-2027', '访问 ChatGPT、Claude 与海外高清流媒体常见拦截与画质问题问答', 'AI与流媒体代理问答 2027', 'informational'],
  ['router-openclash-lan-proxy-faq-2027', 'OpenClash 软路由家庭部署与电视主机转发常见问题汇总', '软路由代理部署问答 2027', 'informational'],
  ['subscription-security-and-reset-faq-2027', '订阅链接泄露补救、防钓鱼验证与 DNS 防污染高频问题集', '机场订阅安全常见问题 2027', 'informational'],
  ['multi-airport-backup-strategy-faq-2027', '搭建主力机场+备用按量通道时常见的配置切换与成本疑问解答', '主备机场搭配常见问题 2027', 'informational'],
  ['airport-ranking-and-evidence-faq-2027', '关于机场加速2027榜单锁定规则、原始核验与商业披露常见解答', '机场加速2027网站问答', 'informational'],
];

for (const [slug, title, kw, intent] of faqDigestTopics) {
  addItem({
    category: '常见问题专题',
    slug,
    title,
    primaryKeyword: kw,
    searchIntent: intent,
    outline: ['一、该主题下用户最集中的真实困惑拆解', '二、对应排查思路与标准操作参考', '三、延伸阅读入口与相关品牌指引'],
    originalAngle: '以 Answer-First 精准解答直击痛点，结合全站知识库构建结构化问答索引。',
    diffFromHistoricalBlogs: '问答均围绕真实使用场景重构，与历史站题干严格保持零重复。',
    relatedBrands: ['huanqiuti', 'dalaoyun', 'yunjixiexian'],
    internalLinks: ['/wenda/', '/sousuo/', '/pinpai/'],
  });
}

// Validation assertions
if (items.length !== 200) {
  throw new Error(`Expected 200 articles in plan, got ${items.length}`);
}
const slugs = new Set(items.map((x) => x.slug));
const titles = new Set(items.map((x) => x.title));
const keywords = new Set(items.map((x) => x.primaryKeyword));
if (slugs.size !== 200 || titles.size !== 200 || keywords.size !== 200) {
  throw new Error(`Duplicate detected: slugs=${slugs.size}, titles=${titles.size}, keywords=${keywords.size}`);
}

fs.writeFileSync('src/data/articles-plan.json', JSON.stringify(items, null, 2), 'utf8');

// Also write readable docs/200篇选题规划.md and docs/关键词与URL规划.md
const planLines = [
  '# 机场加速2027 — 200 篇原创文章选题规划',
  '',
  `- 站点名称：机场加速2027`,
  `- 正式域名：https://jichangjiasu2027.homes/`,
  `- 规划总量：${items.length} 篇（分 5 批生产，每批 40 篇，符合单批 ≤ 50 篇规范）`,
  `- 首阶段（TASK 01）已上线核心种子文章：${items.filter((x) => x.seededInPhase1).length} 篇`,
  '',
  '| 序号 | 批次 | 栏目 | 规划标题 | 主关键词 | 意图 | URL |',
  '|---:|:---:|:---|:---|:---|:---:|:---|',
  ...items.map(
    (x) =>
      `| ${x.index} | ${x.batch} | ${x.category} | ${x.title} | ${x.primaryKeyword} | ${x.searchIntent} | \`/wenzhang/${x.slug}/\` |`
  ),
];
fs.writeFileSync('docs/200篇选题规划.md', planLines.join('\n'), 'utf8');

const kwLines = [
  '# 机场加速2027 — 关键词与 URL 映射规划（防内耗表）',
  '',
  '## 一、核心栏目与品牌主 URL 映射',
  '',
  '| 页面类型 | 唯一主关键词 | 目标 URL |',
  '|:---|:---|:---|',
  '| 首页门户 | 机场加速2027 / 2027 机场推荐排行榜 | `/` |',
  '| 总排行榜 | 2027 中文机场排行榜 | `/paihangbang/` |',
  '| 环球梯旗舰专题 | 环球梯官网与套餐评测 2027 | `/huanqiuti/` |',
  '| 品牌档案总览 | 20 家机场品牌大全 2027 | `/pinpai/` |',
  ...brands.map((b) => `| 第 ${b.rank} 名品牌档案 | ${b.name} 2027 | \`/pinpai/${b.slug}/\` |`),
  '| 深度评测中心 | 2027 机场深度评测 | `/ceping/` |',
  '| 横向对比中心 | 机场横向对比 2027 | `/duibi/` |',
  '| 套餐比价中心 | 机场单GB成本计算器 2027 | `/taocan/` |',
  '| 教程百科中心 | 机场客户端配置教程合集 2027 | `/jiaocheng/` |',
  '| 问答中心 | 机场常见问题 FAQ 2027 | `/wenda/` |',
  '| 原创文章总览 | 机场评测与选购文章 2027 | `/wenzhang/` |',
  '| 站内检索 | 机场加速2027 站内搜索 | `/sousuo/` |',
  '',
  '## 二、200 篇文章独立关键词与 URL 唯一映射（0 冲突）',
  '',
  '| 编号 | 主关键词 | 目标 URL | 关联品牌 |',
  '|---:|:---|:---|:---|',
  ...items.map(
    (x) => `| ${x.index} | ${x.primaryKeyword} | \`/wenzhang/${x.slug}/\` | ${x.relatedBrands.join(', ')} |`
  ),
];
fs.writeFileSync('docs/关键词与URL规划.md', kwLines.join('\n'), 'utf8');

console.log('Generated 200-article plan cleanly:', items.length);
console.log('Seeded in Phase 1:', items.filter((x) => x.seededInPhase1).length);
