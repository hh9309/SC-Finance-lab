import React from 'react';
import { useLab } from '../../context/LabContext';
import {
  MetricStrip,
  RadarCreditChart,
  SliderControl,
  StackedSliceBar,
} from '../charts/LabVisuals';

const GRADE_LADDER: { grade: string; minScore: number; desc: string }[] = [
  { grade: 'AAA', minScore: 90, desc: '极优授信 · 享基准下浮与全线上秒批' },
  { grade: 'AA', minScore: 82, desc: '优良授信 · 核定标准额度并免追加担保' },
  { grade: 'A', minScore: 73, desc: '稳健准入 · 正常额度配比与常规贷后巡检' },
  { grade: 'BBB', minScore: 62, desc: '审慎授信 · 须绑定核心确权或足额动产质押' },
  { grade: 'BB', minScore: 0, desc: '高风险限制 · 暂停信用敞口，仅限全额现金/标准仓单' },
];

export const Module07CreditRating: React.FC = () => {
  const { params, updateParams, metrics } = useLab();
  const d = params.creditDimensions;

  const baseLimit = Number((metrics.approvedCreditLimit * 0.42).toFixed(1));
  const coreBoost = Number((metrics.approvedCreditLimit * 0.36).toFixed(1));
  const collateralBoost = Number((metrics.approvedCreditLimit * 0.22).toFixed(1));

  return (
    <div className="space-y-6">
      <MetricStrip
        items={[
          {
            label: '五维综合信用评分',
            value: `${metrics.compositeCreditScore} 分`,
            subtext: '满分 100 · 含三流耦合修正',
            tone: metrics.compositeCreditScore >= 80 ? 'nominal' : 'default',
          },
          {
            label: '核定主体信用等级',
            value: `${metrics.creditGrade} 级`,
            subtext: `信用乘数 λ = ${metrics.creditMultiplier}×`,
            tone:
              metrics.creditGrade === 'AAA' || metrics.creditGrade === 'AA'
                ? 'nominal'
                : metrics.creditGrade === 'BB'
                ? 'risk'
                : 'warn',
          },
          {
            label: '综合授信额度上限',
            value: `${metrics.approvedCreditLimit} 万元`,
            subtext: `已用产品池 ${metrics.totalFinancingAvailable} 万元`,
          },
          {
            label: '基准年化违约概率 PD',
            value: `${metrics.baselinePdPct}%`,
            subtext: `违约损失率 LGD ${metrics.baselineLgdPct}%`,
            tone: metrics.baselinePdPct <= 2 ? 'nominal' : 'warn',
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-[#E2E6EE] rounded-xl p-6">
            <h2 className="text-sm font-semibold text-[#0F172A] mb-1">
              五维信用评价雷达模型
            </h2>
            <p className="text-xs text-[#64748B] mb-4">
              突破传统单主体财务报表局限，将核心企业信用传导与贸易履约记录纳入评价核心
            </p>
            <div className="flex justify-center py-2">
              <RadarCreditChart
                axes={[
                  { label: '经营与盈利 (20%)', value: d.operatingHealth, benchmark: 75 },
                  { label: '偿债流动性 (18%)', value: d.solvencyLiquidity, benchmark: 72 },
                  { label: '交易履约史 (22%)', value: d.tradeFulfillment, benchmark: 78 },
                  { label: '核心传导力 (25%)', value: d.coreEnterpriseTransfer, benchmark: 80 },
                  { label: '押品覆盖度 (15%)', value: d.collateralCoverage, benchmark: 74 },
                ]}
                size={270}
              />
            </div>
          </section>

          <section className="bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#0F172A]">
              授信额度结构切片与评级映射表
            </h2>
            <StackedSliceBar
              segments={[
                { label: '企业自身基础授信', value: baseLimit, color: '#475569' },
                { label: '核心企业信用增信加成', value: coreBoost, color: '#1B4D5C' },
                { label: '资产与押品保障加成', value: collateralBoost, color: '#0D9488' },
              ]}
              unit="万元"
            />
            <div className="divide-y divide-[#EEF2F6] border border-[#E8EDF3] rounded-lg overflow-hidden">
              {GRADE_LADDER.map((row) => {
                const isActive = metrics.creditGrade === row.grade;
                return (
                  <div
                    key={row.grade}
                    className={`flex items-center justify-between gap-4 px-4 py-2.5 text-xs ${
                      isActive ? 'bg-[#1B4D5C]/8 font-medium text-[#0F172A]' : 'text-[#475569]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono-num font-semibold w-9 text-[#1B4D5C]">
                        {row.grade}
                      </span>
                      <span>{row.desc}</span>
                    </div>
                    <span className="font-mono-num text-[11px] text-[#64748B] shrink-0">
                      ≥ {row.minScore} 分
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <section className="lg:col-span-5 bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-[#0F172A]">五维信用指标赋值调节</h2>
          <SliderControl
            label="1. 经营状况与盈利稳定性 (权重 20%)"
            value={d.operatingHealth}
            min={30}
            max={100}
            unit="分"
            hint="考察毛利率、主营增速与行业景气度"
            onChange={(v) => updateParams({ creditDimensions: { ...d, operatingHealth: v } })}
          />
          <SliderControl
            label="2. 短期偿债与现金流动性 (权重 18%)"
            value={d.solvencyLiquidity}
            min={30}
            max={100}
            unit="分"
            hint="考察速动比率、资产负债率与利息保障倍数"
            onChange={(v) => updateParams({ creditDimensions: { ...d, solvencyLiquidity: v } })}
          />
          <SliderControl
            label="3. 历史交易连续性与履约记录 (权重 22%)"
            value={d.tradeFulfillment}
            min={30}
            max={100}
            unit="分"
            hint="考察准时交货率、退货纠纷率与合作年限"
            onChange={(v) => updateParams({ creditDimensions: { ...d, tradeFulfillment: v } })}
          />
          <SliderControl
            label="4. 核心企业信用传导强度 (权重 25%)"
            value={d.coreEnterpriseTransfer}
            min={30}
            max={100}
            unit="分"
            hint="考察链主主体评级、确权意愿及回购担保力度"
            onChange={(v) =>
              updateParams({ creditDimensions: { ...d, coreEnterpriseTransfer: v } })
            }
          />
          <SliderControl
            label="5. 抵押/质押物变现覆盖度 (权重 15%)"
            value={d.collateralCoverage}
            min={30}
            max={100}
            unit="分"
            hint="考察动产流动性、货权清晰度及监管完善度"
            onChange={(v) => updateParams({ creditDimensions: { ...d, collateralCoverage: v } })}
          />
        </section>
      </div>
    </div>
  );
};
