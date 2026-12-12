import React, { useMemo } from 'react';
import { useLab } from '../../context/LabContext';
import {
  DonutSliceChart,
  LineCurveChart,
  MetricStrip,
  SankeyFlowChart,
  SliderControl,
} from '../charts/LabVisuals';

export const Module08CostCashflow: React.FC = () => {
  const { params, updateParams, metrics } = useLab();

  const traditionalBankApr = 8.8;
  const aprSpreadSaving = Number((traditionalBankApr - metrics.blendedApr).toFixed(2));
  const annualFinancingAmount = metrics.totalFinancingAvailable;
  const grossAnnualCost = Number(((annualFinancingAmount * metrics.blendedApr) / 100).toFixed(1));
  const interestPart = Number((grossAnnualCost * 0.72).toFixed(1));
  const feeAndCustodyPart = Number((grossAnnualCost * 0.19).toFixed(1));
  const depositOppPart = Number((grossAnnualCost * 0.09).toFixed(1));
  const taxShieldSaving = Number(
    (grossAnnualCost * (params.taxShieldRatePct / 100)).toFixed(1)
  );
  const afterTaxCost = Number((grossAnnualCost - taxShieldSaving).toFixed(1));

  // 12-month cumulative free cash flow simulation
  const cashflowTrajectory = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, i) => `${i + 1}月`);
    const monthlyBaseRev = (params.receivableAmount + params.orderAmount) / 3;

    let cumTraditional = -metrics.workingCapitalReleased * 0.6;
    let cumScf = 0;

    const tradPoints = months.map((_, i) => {
      cumTraditional += monthlyBaseRev * 0.065 - (metrics.cccBefore / 360) * monthlyBaseRev * 0.04;
      return { x: i, y: Number(cumTraditional.toFixed(1)) };
    });

    const scfPoints = months.map((_, i) => {
      const interestDrag = (grossAnnualCost / 12) * (1 - params.taxShieldRatePct / 100);
      cumScf +=
        monthlyBaseRev * 0.085 +
        (metrics.workingCapitalReleased / 12) * 0.45 -
        interestDrag * 0.35;
      return { x: i, y: Number(cumScf.toFixed(1)) };
    });

    return { months, tradPoints, scfPoints };
  }, [
    params.receivableAmount,
    params.orderAmount,
    params.taxShieldRatePct,
    metrics.workingCapitalReleased,
    metrics.cccBefore,
    grossAnnualCost,
  ]);

  const productComparison = [
    {
      name: '应收账款保理',
      apr: metrics.arEffectiveApr,
      amount: metrics.arNetFinancing,
      highlight: '盘活确权债权，即时变现',
    },
    {
      name: '存货与仓单质押',
      apr: metrics.invEffectiveApr,
      amount: metrics.invMaxLoan,
      highlight: '盘活在库商品，应对价格波动',
    },
    {
      name: '订单与预付融资',
      apr: metrics.orderEffectiveApr,
      amount: metrics.orderBankFinancing,
      highlight: '撬动集中采购，填补备货缺口',
    },
    {
      name: '传统无增信流贷（基准）',
      apr: traditionalBankApr,
      amount: Number((metrics.approvedCreditLimit * 0.45).toFixed(1)),
      highlight: '依赖房产抵押，利率显著偏高',
    },
  ];

  return (
    <div className="space-y-6">
      <MetricStrip
        items={[
          {
            label: '加权综合年化资金成本',
            value: `${metrics.blendedApr}%`,
            subtext: `较传统信贷节约 ${aprSpreadSaving > 0 ? aprSpreadSaving : 0}%`,
            tone: 'nominal',
          },
          {
            label: '税后年化净融资成本',
            value: `${afterTaxCost} 万元`,
            subtext: `含税盾抵减 ${taxShieldSaving} 万元`,
          },
          {
            label: '现金周转周期 CCC 改善',
            value: `${metrics.cccBefore} → ${metrics.cccAfter} 天`,
            subtext: `缩短 ${(metrics.cccBefore - metrics.cccAfter).toFixed(1)} 天`,
            tone: 'nominal',
          },
          {
            label: '释放营运现金流规模',
            value: `${metrics.workingCapitalReleased} 万元`,
            subtext: '可直接投入再生产或扩充订单',
            tone: 'nominal',
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-[#E2E6EE] rounded-xl p-6">
            <h2 className="text-sm font-semibold text-[#0F172A] mb-1">
              12个月累计自由现金流对比轨迹
            </h2>
            <p className="text-xs text-[#64748B] mb-4">
              对比“传统长账期自筹周转”与“供应链金融组合赋能”下的企业累计净现金头寸演进
            </p>
            <LineCurveChart
              series={[
                {
                  name: '供应链金融组合赋能 (万元)',
                  color: '#1B4D5C',
                  points: cashflowTrajectory.scfPoints,
                  fillArea: true,
                },
                {
                  name: '传统自筹周转基准 (万元)',
                  color: '#94A3B8',
                  points: cashflowTrajectory.tradPoints,
                  dashed: true,
                },
              ]}
              xLabels={cashflowTrajectory.months}
              yUnit="万"
              height={220}
            />
          </section>

          <section className="bg-white border border-[#E2E6EE] rounded-xl p-6">
            <h2 className="text-sm font-semibold text-[#0F172A] mb-3">
              各融资方案成本与可融规模横向对比
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#E2E6EE] text-[#64748B] text-left">
                    <th className="py-2.5 font-medium">融资渠道</th>
                    <th className="py-2.5 font-medium text-right">有效年化成本</th>
                    <th className="py-2.5 font-medium text-right">可融规模 (万元)</th>
                    <th className="py-2.5 font-medium pl-4">现金流核心效用</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {productComparison.map((row) => (
                    <tr key={row.name} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 font-medium text-[#0F172A]">{row.name}</td>
                      <td className="py-3 text-right font-mono-num font-semibold text-[#1B4D5C]">
                        {row.apr}%
                      </td>
                      <td className="py-3 text-right font-mono-num text-[#0F172A]">
                        {row.amount}
                      </td>
                      <td className="py-3 pl-4 text-[#475569]">{row.highlight}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-[#E2E6EE] rounded-xl p-6">
            <h2 className="text-sm font-semibold text-[#0F172A] mb-4">
              综合融资成本构成切片
            </h2>
            <DonutSliceChart
              slices={[
                { label: '名义资金利息支出', value: interestPart, color: '#1B4D5C' },
                { label: '保理管理及仓单监管费', value: feeAndCustodyPart, color: '#2B6CB0' },
                { label: '保证金机会成本折算', value: depositOppPart, color: '#D97706' },
              ]}
              centerLabel="年化总支出"
              centerValue={`${grossAnnualCost}万`}
              unit="万"
              size={170}
            />
          </section>

          <section className="bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#0F172A]">周转周期与税盾参数</h2>
            <SliderControl
              label="应收账款周转天数 DSO"
              value={params.dsoDays}
              min={20}
              max={180}
              step={5}
              unit="天"
              onChange={(v) => updateParams({ dsoDays: v })}
            />
            <SliderControl
              label="存货周转天数 DIO"
              value={params.dioDays}
              min={15}
              max={150}
              step={3}
              unit="天"
              onChange={(v) => updateParams({ dioDays: v })}
            />
            <SliderControl
              label="应付账款周转天数 DPO"
              value={params.dpoDays}
              min={10}
              max={120}
              step={2}
              unit="天"
              onChange={(v) => updateParams({ dpoDays: v })}
            />
            <SliderControl
              label="目标周转提速释放系数"
              value={params.targetTurnImprovementPct}
              min={10}
              max={70}
              unit="%"
              onChange={(v) => updateParams({ targetTurnImprovementPct: v })}
            />
            <SliderControl
              label="企业所得税税盾比例"
              value={params.taxShieldRatePct}
              min={15}
              max={25}
              step={5}
              unit="%"
              hint="高新技术企业 15% · 一般企业 25%"
              onChange={(v) => updateParams({ taxShieldRatePct: v })}
            />
          </section>
        </div>
      </div>

      {/* Three-Flow Capital Sankey Flow */}
      <section className="bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">
              三流资金桑基流向图（通道放款、资金摩擦损耗与回款归集）
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              直观跟踪核定授信如何在银行放款、息费与保证金扣除后流向产业链实体经营，并完成销售回款闭环归集
            </p>
          </div>
          <span className="text-xs font-mono-num text-[#0D9488]">
            加权综合利率 {metrics.blendedApr}% · 释放营运现金 {metrics.workingCapitalReleased} 万元
          </span>
        </div>
        <SankeyFlowChart params={params} metrics={metrics} />
      </section>
    </div>
  );
};
