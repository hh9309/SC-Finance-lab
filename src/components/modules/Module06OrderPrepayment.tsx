import React, { useMemo } from 'react';
import { useLab } from '../../context/LabContext';
import {
  LineCurveChart,
  MetricStrip,
  SliderControl,
  StackedSliceBar,
} from '../charts/LabVisuals';

export const Module06OrderPrepayment: React.FC = () => {
  const { params, updateParams, metrics } = useLab();

  const ownCapitalAmount = Number(
    ((params.orderAmount * params.ownCapitalRatio) / 100).toFixed(1)
  );
  const depositAmount = Number(
    ((metrics.orderBankFinancing * params.marginDepositRatio) / 100).toFixed(1)
  );
  const uncoveredGap = Math.max(
    0,
    Number((params.orderAmount - ownCapitalAmount - metrics.orderBankFinancing).toFixed(1))
  );

  // Cash requirement & recovery curve across 4 order fulfillment stages
  const phaseCurve = useMemo(() => {
    const phases = ['签订下单', '原料备货', '生产质检', '物流交付', '验收回款', '清分结息'];
    const gapWithoutFinance = [
      -ownCapitalAmount,
      -(params.orderAmount * 0.65),
      -(params.orderAmount * 0.92),
      -params.orderAmount,
      -(params.orderAmount * 0.3),
      params.orderAmount * 0.14,
    ];
    const gapWithFinance = [
      -(ownCapitalAmount + depositAmount),
      -(ownCapitalAmount + depositAmount + uncoveredGap * 0.5),
      -(ownCapitalAmount + depositAmount + uncoveredGap),
      -(ownCapitalAmount + uncoveredGap * 0.6),
      params.orderAmount * 0.08,
      params.orderAmount * 0.11,
    ];
    return {
      labels: phases,
      withoutFinance: gapWithoutFinance.map((y, idx) => ({ x: idx, y: Number(y.toFixed(1)) })),
      withFinance: gapWithFinance.map((y, idx) => ({ x: idx, y: Number(y.toFixed(1)) })),
    };
  }, [params.orderAmount, ownCapitalAmount, depositAmount, uncoveredGap]);

  return (
    <div className="space-y-6">
      <MetricStrip
        items={[
          {
            label: '有效采购订单总额',
            value: `${params.orderAmount} 万元`,
            subtext: `生产履约周期 ${params.productionCycleDays} 天`,
          },
          {
            label: '订单资金净缺口',
            value: `${metrics.orderFundingGap} 万元`,
            subtext: `扣除自有资金 ${ownCapitalAmount} 万元`,
          },
          {
            label: '银行预付/保兑仓授信',
            value: `${metrics.orderBankFinancing} 万元`,
            subtext: `需缴存保证金 ${depositAmount} 万元`,
            tone: 'nominal',
          },
          {
            label: '资金使用效率提升',
            value: `${((metrics.orderBankFinancing / Math.max(ownCapitalAmount + depositAmount, 1)) * 100).toFixed(0)}%`,
            subtext: `杠杆撬动倍数 · 综合利率 ${metrics.orderEffectiveApr}%`,
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#0F172A]">
              订单履约资金来源结构切片
            </h2>
            <p className="text-xs text-[#64748B]">
              分析企业自有出资、银行预付款授信与剩余待协调资金缺口占比
            </p>
            <StackedSliceBar
              segments={[
                { label: '企业自有出资', value: ownCapitalAmount, color: '#475569' },
                { label: '银行订单/保兑仓融资', value: metrics.orderBankFinancing, color: '#1B4D5C' },
                { label: '未覆盖临时缺口', value: uncoveredGap, color: '#D97706' },
              ]}
              unit="万元"
              heightClass="h-4"
            />
          </section>

          <section className="bg-white border border-[#E2E6EE] rounded-xl p-6">
            <h2 className="text-sm font-semibold text-[#0F172A] mb-1">
              产供销全周期现金流缺口对比曲线
            </h2>
            <p className="text-xs text-[#64748B] mb-4">
              展示银行预付款融资如何削平备料与生产阶段的资金峰值谷底
            </p>
            <LineCurveChart
              series={[
                {
                  name: '引入订单/预付融资后净头寸 (万元)',
                  color: '#1B4D5C',
                  points: phaseCurve.withFinance,
                  fillArea: true,
                },
                {
                  name: '纯自有资金垫付头寸 (万元)',
                  color: '#DC2626',
                  points: phaseCurve.withoutFinance,
                  dashed: true,
                },
              ]}
              xLabels={phaseCurve.labels}
              yUnit="万"
              height={215}
              referenceLineY={{ value: 0, label: '资金盈亏平衡线', color: '#64748B' }}
            />
          </section>
        </div>

        <section className="lg:col-span-5 bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-[#0F172A]">订单与预付结构参数</h2>
          <SliderControl
            label="采购订单合同总额"
            value={params.orderAmount}
            min={200}
            max={4000}
            step={50}
            unit="万元"
            onChange={(v) => updateParams({ orderAmount: v })}
          />
          <SliderControl
            label="企业自有启动资金比例"
            value={params.ownCapitalRatio}
            min={10}
            max={60}
            unit="%"
            onChange={(v) => updateParams({ ownCapitalRatio: v })}
          />
          <SliderControl
            label="保兑仓初始保证金比例"
            value={params.marginDepositRatio}
            min={10}
            max={50}
            unit="%"
            hint="保证金比例越高，银行敞口越小，但占用企业流动资金"
            onChange={(v) => updateParams({ marginDepositRatio: v })}
          />
          <SliderControl
            label="核心企业回购/调剂担保比例"
            value={params.repurchaseCoveragePct}
            min={30}
            max={100}
            step={5}
            unit="%"
            hint="三方保兑仓模式下核心企业未提货部分退款回购承诺"
            onChange={(v) => updateParams({ repurchaseCoveragePct: v })}
          />
          <SliderControl
            label="订单生产交付周期"
            value={params.productionCycleDays}
            min={15}
            max={120}
            step={5}
            unit="天"
            onChange={(v) => updateParams({ productionCycleDays: v })}
          />
          <SliderControl
            label="订单融资名义年利率"
            value={params.orderRate}
            min={3.5}
            max={9.5}
            step={0.05}
            unit="%"
            onChange={(v) => updateParams({ orderRate: v })}
          />
        </section>
      </div>
    </div>
  );
};
