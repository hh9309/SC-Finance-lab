import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import { useLab } from '../../context/LabContext';
import { ModuleId } from '../../types/lab';
import {
  DonutSliceChart,
  MetricStrip,
  StackedSliceBar,
} from '../charts/LabVisuals';

type KnowledgeDomain =
  | 'all'
  | 'triflow'
  | 'products'
  | 'credit_cash'
  | 'quant_ai';

interface KnowledgeTopic {
  id: string;
  domain: Exclude<KnowledgeDomain, 'all'>;
  domainLabel: string;
  title: string;
  summary: string;
  formula: string;
  keyTakeaways: string[];
  targetModule: ModuleId;
  targetLabel: string;
  weightPct: number;
}

const DOMAIN_TABS: { id: KnowledgeDomain; label: string }[] = [
  { id: 'all', label: '全部知识要点 (10)' },
  { id: 'triflow', label: '三流模型与结构' },
  { id: 'products', label: '三大融资产品' },
  { id: 'credit_cash', label: '信用与现金流' },
  { id: 'quant_ai', label: '量化仿真与AI' },
];

const KNOWLEDGE_TOPICS: KnowledgeTopic[] = [
  {
    id: 'k1',
    domain: 'triflow',
    domainLabel: '三流模型与结构',
    title: '01. “三流合一”信用穿透与耦合原理',
    summary:
      '供应链金融的本质在于将孤立企业的静态主体信用，重构为基于真实贸易背景的“资金流、物流、信息流”动态协同信用。核心企业信用通过确权凭证沿产业链上下游穿透。',
    formula: 'S_3f = 0.34·Info + 0.31·Logistics + 0.35·CoreCredit',
    keyTakeaways: [
      '信息流数字化透明度直接决定确权核验成本与反欺诈能力',
      '物流与货权封闭可控度决定动产融资的折价与质押率上限',
      '核心企业信用传导有效降低上下游中小微企业的风险溢价 Δr',
    ],
    targetModule: '01',
    targetLabel: '模块 01 · 代数模型',
    weightPct: 12,
  },
  {
    id: 'k2',
    domain: 'triflow',
    domainLabel: '三流模型与结构',
    title: '02. 多主体业务拓扑与自偿性贸易闭环',
    summary:
      '围绕链主、上游供应商、下游经销商、第三方监管物流及金融机构构建五方协同拓扑，确保银行放款资金封闭运行并锁定第一还款来源（交易回款）。',
    formula: 'Credit Enhancement = CoreTransfer(48%) + Collateral(32%) + DataProof(20%)',
    keyTakeaways: [
      '应收模式锁定核心企业应付回款，强调确权凭证可拆分流转',
      '存货模式依靠 3PL 仓储监管与标准仓单隔离主体破产风险',
      '预付保兑仓模式通过“先票后货 + 核心回购担保”形成三方制衡',
    ],
    targetModule: '03',
    targetLabel: '模块 03 · 业务结构设计',
    weightPct: 13,
  },
  {
    id: 'k3',
    domain: 'products',
    domainLabel: '三大融资产品',
    title: '03. 应收账款保理贴现与费率放大效应',
    summary:
      '供应商将核心企业已确权的未到期应收账款转让给保理商以获取即时现金流。需区分有追索权与无追索权买断定价差异，并警惕短账期下一次性手续费的年化放大效应。',
    formula: 'EAPR_AR = r_nominal + f_fee · (360 / T_days) + Δr_non_recourse',
    keyTakeaways: [
      '净实得融资 = 面值 × 确权率 × 放款比例 − 预扣息费，剩余尾款为风险留存',
      '账期 T 越短，固定管理费率折算年化成本越高（斜率呈 1/T² 反比）',
      '无追索权保理剥离买方违约风险，通常附加约 35bps 买断风险溢价',
    ],
    targetModule: '04',
    targetLabel: '模块 04 · 应收保理',
    weightPct: 10,
  },
  {
    id: 'k4',
    domain: 'products',
    domainLabel: '三大融资产品',
    title: '04. 动产质押率设定与盯市警戒/平仓机制',
    summary:
      '存货与标准仓单融资以商品现货价值为担保，核心风控在于依据价格波动率 σ 折算安全质押率，并通过“盯市补仓警戒线”与“强制平仓线”构筑双重价值缓冲垫。',
    formula: 'Loan_max = V_inv · LTV · k_custody · max(0.55, 1 − 0.9·σ)',
    keyTakeaways: [
      '标准仓单因流动性强、权属清晰，通常比静态质押享有更高监管系数',
      '担保覆盖率跌破警戒线（如 130%）须通知追加保证金或补充货值',
      '跌破平仓线（如 115%）即触发质押物变现处置，防止损失扩大',
    ],
    targetModule: '05',
    targetLabel: '模块 05 · 存货质押',
    weightPct: 10,
  },
  {
    id: 'k5',
    domain: 'products',
    domainLabel: '三大融资产品',
    title: '05. 订单履约资金缺口与预付款保兑仓杠杆',
    summary:
      '针对备料期或集中提货期资金峰值缺口，测算企业自有资金与银行授信的衔接，结合初始保证金与核心企业回购承诺比例提升资金撬动效率。',
    formula: 'Gap = Order · (1 − OwnRatio),  BankFin = Gap · (0.72 + 0.25·Repurchase)',
    keyTakeaways: [
      '银行直付核心企业账户确保专款专用，杜绝挪用风险',
      '保证金比例提高虽降低银行敞口，但同步增加机会成本并压缩实际净授信',
      '核心企业未提货退款回购承诺是预付款融资可行性的关键信用锚',
    ],
    targetModule: '06',
    targetLabel: '模块 06 · 订单预付',
    weightPct: 10,
  },
  {
    id: 'k6',
    domain: 'credit_cash',
    domainLabel: '信用与现金流',
    title: '06. 五维信用评价体系与 Logistic 授信乘数',
    summary:
      '打破唯财务报表授信局限，构建涵盖“经营、偿债、履约、核心传导、押品覆盖”的五维评分模型，并通过 Logistic S型曲线映射动态授信乘数 λ。',
    formula: 'λ(S) = 0.65 + 1.15 / (1 + exp(−(S − 70) / 10))',
    keyTakeaways: [
      '核心企业信用传导（25%）与交易履约记录（22%）合计权重接近半数',
      'S型乘数函数在 70 分准入临界区敏感度最高，体现评级跃迁的授信弹性',
      'AAA/AA/A/BBB/BB 五级映射直接联动授信上限与贷后检查频率',
    ],
    targetModule: '07',
    targetLabel: '模块 07 · 信用评价',
    weightPct: 11,
  },
  {
    id: 'k7',
    domain: 'credit_cash',
    domainLabel: '信用与现金流',
    title: '07. 现金周转周期（CCC）优化与税盾净成本',
    summary:
      '通过缩短应收账款回收期（DSO）与存货变现期（DIO），量化评估供应链金融对企业营运资本释放的实际规模，并结合所得税税盾计算税后净资金成本。',
    formula: 'CCC = DIO + DSO − DPO,   ΔWC = (ΔCCC / 360) · Revenue',
    keyTakeaways: [
      '每压缩 10 天 CCC，相当于按比例永久释放对应周期占用的营运现金',
      '融资利息与合规保理费具备 15%–25% 的企业所得税税前抵扣（税盾）效应',
      '通过加权平均资金成本（Blended EAPR）横向优选最低成本融资通道',
    ],
    targetModule: '08',
    targetLabel: '模块 08 · 成本与现金流',
    weightPct: 11,
  },
  {
    id: 'k8',
    domain: 'quant_ai',
    domainLabel: '量化仿真与AI',
    title: '08. 预期损失（EL）与多因子非线性压力传导',
    summary:
      '基于巴塞尔协议内部评级法核心框架 EL = PD × LGD × EAD，模拟买方逾期、订单取消、押品暴跌及链主降级叠加冲击下的尾部风险放大效应。',
    formula: 'EL_stress = EAD · PD(Overdue, Downgrade) · LGD(PriceDrop)',
    keyTakeaways: [
      '核心企业信用降级会引起链上所有关联融资人违约概率 PD 同步共振上升',
      '押品价格下跌同时推高违约损失率 LGD，造成预期损失 EL 呈平方级抬升',
      '银行风险资本缓冲低于 8% 时必须触发授信收紧或增补抵质押物',
    ],
    targetModule: '09',
    targetLabel: '模块 09 · 压力测试',
    weightPct: 8,
  },
  {
    id: 'k9',
    domain: 'quant_ai',
    domainLabel: '量化仿真与AI',
    title: '09. Python 蒙特卡洛 VaR 仿真与成本最优化求解',
    summary:
      '运用贪心线性约束优化按通道有效年化利率排序分配融资额度，并基于 Vasicek 单因子相关性模型执行 2,000 次蒙特卡洛抽样测算 VaR 95%/99% 与 RAROC。',
    formula: 'RAROC = (InterestIncome − EL) / (VaR_99% − EL)',
    keyTakeaways: [
      'Vasicek 单因子模型刻画宏观系统风险因子 Z 与个体违约的相关性 ρ',
      'VaR 99% 与条件在险价值 ES 95% 揭示极端尾部损失所需的经济资本',
      '通过有限差分法导出 ∂EL/∂Score 与 ∂EL/∂σ，指导精准风控参数调优',
    ],
    targetModule: '10',
    targetLabel: '模块 10 · Python求解',
    weightPct: 8,
  },
  {
    id: 'k10',
    domain: 'quant_ai',
    domainLabel: '量化仿真与AI',
    title: '10. AI 结构化风控诊断与六部分决策报告闭环',
    summary:
      '将定量数值模型与大语言模型语义推理结合，自动识别三流错配与阈值异常，输出可落地的缓释建议，并沉淀为多方案对比矩阵与六部分标准化评估报告。',
    formula: 'Decision = QuantSolver(Python) ⊕ RiskReasoning(LLM) → 6-Part Report',
    keyTakeaways: [
      '强制 JSON Schema 约束输出风险等级、异常指标、传导机理与优先级举措',
      '交互式问答顾问可结合当前实时参数快照解答定制化风控推演问题',
      '六大行业原始数据集（CSV/JSON）与六部分评估报告形成教学与实务闭环',
    ],
    targetModule: '11',
    targetLabel: '模块 11 · 评估与导出',
    weightPct: 7,
  },
];

const RISK_RULES_MATRIX = [
  {
    scenario: '账期与融资期限错配',
    indicator: 'T_finance < DSO 或 逾期率 > 15%',
    mechanism: '未到回款日即需偿付银行贷款，引发流动性接续断裂',
    mitigation: '匹配展期宽限窗口、设置回款监管专户自动归集',
  },
  {
    scenario: '质押物价格单边暴跌',
    indicator: '担保覆盖率 ≤ 130%（警戒）/ 115%（平仓）',
    mechanism: '现货折价速度超过安全垫吸收能力，LGD 急剧攀升',
    mitigation: '动态下调质押率 LTV、触发追加保证金或期货套保对冲',
  },
  {
    scenario: '核心企业单一集中度与信用下调',
    indicator: '链主评级下调 ≥ 1 级或关联敞口占比过高',
    mechanism: '确权电子凭证二级市场贴现停滞，风险沿链条反向传染',
    mitigation: '设定链主总授信集中度上限、引入银团分担或信用保险',
  },
  {
    scenario: '虚假贸易与重复质押欺诈',
    indicator: '三流耦合指数 < 65 分 · 信息流核验缺失',
    mechanism: '无真实货权/债权支撑的空转融资，违约回收率趋近于 0',
    mitigation: '对接中登网质押登记、ERP/税务发票交叉核验与物联网仓单锁控',
  },
];

export const Module12KnowledgeGuide: React.FC = () => {
  const { setActiveModule } = useLab();
  const [activeDomain, setActiveDomain] = useState<KnowledgeDomain>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredTopics = useMemo(() => {
    return KNOWLEDGE_TOPICS.filter((topic) => {
      const matchDomain = activeDomain === 'all' || topic.domain === activeDomain;
      const q = searchQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        topic.title.toLowerCase().includes(q) ||
        topic.summary.toLowerCase().includes(q) ||
        topic.formula.toLowerCase().includes(q) ||
        topic.keyTakeaways.some((k) => k.toLowerCase().includes(q));
      return matchDomain && matchQuery;
    });
  }, [activeDomain, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Top Overview Strip */}
      <MetricStrip
        items={[
          {
            label: '覆盖核心理论域',
            value: '4 大板块',
            subtext: '三流机理 · 融资产品 · 信用现金流 · 量化AI',
            tone: 'nominal',
          },
          {
            label: '核心数学与金融方程',
            value: '10 项核心公式',
            subtext: '涵盖额度、EAPR、CCC、EL、VaR 与 RAROC',
          },
          {
            label: '行业实务模型矩阵',
            value: '6 类产业链',
            subtext: '制造 · 零售 · 汽车 · 医药 · 农牧 · 跨境',
          },
          {
            label: '实验全流程闭环',
            value: '12 个协同模块',
            subtext: '认知建模 → 产品测算 → 压力仿真 → 智能决策',
            tone: 'nominal',
          },
        ]}
      />

      {/* Visual Slice Panorama */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">
              实验室知识架构权重切片
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              量化展示本项目从业务认知到量化风控决策的四大知识组成比例
            </p>
          </div>
          <DonutSliceChart
            slices={[
              {
                label: '三大融资产品定价与质押',
                value: 30,
                color: '#1B4D5C',
                sublabel: '应收保理 · 存货仓单 · 订单预付',
              },
              {
                label: '三流协同与业务结构设计',
                value: 25,
                color: '#0D9488',
                sublabel: '代数模型 · 产业链拓扑 · 案例映射',
              },
              {
                label: '量化仿真、Python与AI决策',
                value: 23,
                color: '#2B6CB0',
                sublabel: '压力传导 · VaR仿真 · 智能顾问',
              },
              {
                label: '信用评价与现金周转分析',
                value: 22,
                color: '#D97706',
                sublabel: '五维雷达 · Logistic乘数 · CCC',
              },
            ]}
            centerLabel="知识体系"
            centerValue="100%"
            unit="%"
            size={172}
          />
        </section>

        <section className="lg:col-span-7 bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">
              融资产品特征对比切片与实验能力递进图谱
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              横向切片对比三种核心供应链金融工具的风控侧重点，以及学习流程五阶能力权重
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#0F172A]">应收账款保理（模块 04）</span>
                <span className="text-[#64748B]">依赖核心确权 · 流动性极强</span>
              </div>
              <StackedSliceBar
                segments={[
                  { label: '核心信用依赖', value: 58, color: '#1B4D5C' },
                  { label: '确权数据核验', value: 28, color: '#2B6CB0' },
                  { label: '自身偿债权重', value: 14, color: '#94A3B8' },
                ]}
                unit="%"
                heightClass="h-3"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#0F172A]">存货与仓单质押（模块 05）</span>
                <span className="text-[#64748B]">依赖动产变现 · 强物联网监管</span>
              </div>
              <StackedSliceBar
                segments={[
                  { label: '押品变现覆盖', value: 52, color: '#0D9488' },
                  { label: '物流仓储监管', value: 34, color: '#2B6CB0' },
                  { label: '主体信用辅助', value: 14, color: '#94A3B8' },
                ]}
                unit="%"
                heightClass="h-3"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#0F172A]">订单与预付款保兑仓（模块 06）</span>
                <span className="text-[#64748B]">依赖履约闭环 · 核心回购兜底</span>
              </div>
              <StackedSliceBar
                segments={[
                  { label: '核心回购担保', value: 44, color: '#1B4D5C' },
                  { label: '货权提货控制', value: 32, color: '#0D9488' },
                  { label: '保证金与自有出资', value: 24, color: '#D97706' },
                ]}
                unit="%"
                heightClass="h-3"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[#E8EDF3] space-y-2">
            <div className="text-xs font-medium text-[#0F172A]">
              实验学习五阶能力递进切片
            </div>
            <StackedSliceBar
              segments={[
                { label: '01-03 认知与结构', value: 20, color: '#475569' },
                { label: '04-06 产品建模', value: 25, color: '#1B4D5C' },
                { label: '07-08 信用与成本', value: 20, color: '#0D9488' },
                { label: '09-10 仿真与AI求解', value: 20, color: '#2B6CB0' },
                { label: '11 评估与决策报告', value: 15, color: '#D97706' },
              ]}
              unit="%"
            />
          </div>
        </section>
      </div>

      {/* Filter & Search Bar for Knowledge Slice Cards */}
      <section className="bg-white border border-[#E2E6EE] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg">
          {DOMAIN_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveDomain(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeDomain === tab.id
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索公式、指标或风控关键词（如 VaR / CCC）"
            className="w-full text-xs bg-[#F8FAFC] border border-[#DCE3EC] rounded-lg pl-8 pr-3 py-2 text-[#0F172A] focus:outline-none focus:border-[#1B4D5C]"
          />
        </div>
      </section>

      {/* 10 Structured Knowledge Slice Cards */}
      {filteredTopics.length === 0 ? (
        <div className="bg-white border border-[#E2E6EE] rounded-xl py-12 text-center text-xs text-[#64748B]">
          未检索到匹配的知识要点，请尝试更换筛选领域或清空搜索关键词。
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredTopics.map((topic) => (
            <article
              key={topic.id}
              className="bg-white border border-[#E2E6EE] rounded-xl p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
                  <span>{topic.domainLabel}</span>
                  <span className="font-mono-num">知识权重 {topic.weightPct}%</span>
                </div>

                <h3 className="text-base font-semibold text-[#0F172A] leading-snug">
                  {topic.title}
                </h3>

                <p className="text-xs text-[#334155] leading-relaxed">{topic.summary}</p>

                <div className="p-3 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3] font-mono-num text-xs text-[#1B4D5C] overflow-x-auto">
                  {topic.formula}
                </div>

                <ul className="space-y-1.5 text-xs text-[#475569]">
                  {topic.keyTakeaways.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-mono-num text-[#64748B] shrink-0">
                        {idx + 1}.
                      </span>
                      <span className="leading-relaxed">{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-[#E8EDF3] flex items-center justify-between gap-3">
                <span className="text-[11px] text-[#64748B]">
                  对应实验：模块 {topic.targetModule}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveModule(topic.targetModule)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1B4D5C] hover:text-[#143B47] transition-colors"
                >
                  {topic.targetLabel} <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Risk Control Rules Matrix */}
      <section className="bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0F172A]">
            供应链金融核心风控红线与处置策略矩阵
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            归纳实验仿真中最易触发的四类结构性风险及其定量阈值与标准缓释措施
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#E2E6EE] text-[#64748B] text-left">
                <th className="py-2.5 font-medium">典型风险场景</th>
                <th className="py-2.5 font-medium">预警触发指标</th>
                <th className="py-2.5 font-medium">风险传导机理</th>
                <th className="py-2.5 font-medium">标准缓释策略</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {RISK_RULES_MATRIX.map((row) => (
                <tr key={row.scenario} className="hover:bg-[#F8FAFC]">
                  <td className="py-3 pr-4 font-semibold text-[#0F172A] whitespace-nowrap">
                    {row.scenario}
                  </td>
                  <td className="py-3 pr-4 font-mono-num text-[#DC2626] whitespace-nowrap">
                    {row.indicator}
                  </td>
                  <td className="py-3 pr-4 text-[#475569]">{row.mechanism}</td>
                  <td className="py-3 text-[#1B4D5C] font-medium">{row.mitigation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
