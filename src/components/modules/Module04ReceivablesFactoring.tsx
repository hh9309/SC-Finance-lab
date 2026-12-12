import React, { useMemo } from 'react';
import { useLab } from '../../context/LabContext';
import {
  DonutSliceChart,
  LineCurveChart,
  MetricStrip,
  SliderControl,
} from '../charts/LabVisuals';

export const Module04ReceivablesFactoring: React.FC = () => {
  const { params, updateParams, metrics } = useLab();

  const arConfirmed = params.receivableAmount * (params.confirmRatio / 100);
  const arGross = arConfirmed * (params.arAdvanceRatio / 100);
  const arRetainedReserve = Math.max(0, params.receivableAmount - arGross);

  const recoveryTimeline = useMemo(() => {
    const steps = [0, 15, 30, 45, 60, 75, 90, 105, 120, 150];
    const traditional = steps.map((day) => ({
      x: day,
      y: day >= params.receivableTermDays ? params.receivableAmount : 0,
    }));
    const factoring = steps.map((day) => ({
      x: day,
      y:
        day >= params.receivableTermDays
          ? Number((metrics.arNetFinancing + arRetainedReserve * 0.92).toFixed(1))
          : Number(metrics.arNetFinancing.toFixed(1)),
    }));
    return {
      labels: steps.map((d) => `T+${d}`),
      traditional,
      factoring,
    };
  }, [params.receivableAmount, params.receivableTermDays, metrics.arNetFinancing, arRetainedReserve]);

  return (
    <div className="space-y-6">
      <MetricStrip
        items={[
          {
            label: '已确权有效账款',
            value: `${arConfirmed.toFixed(1)} 万元`,
            subtext: `面值 ${params.receivableAmount} 万 · 确权率 ${params.confirmRatio}%`,
          },
          {
            label: '保理净实得融资额',
            value: `${metrics.arNetFinancing} 万元`,
            subtext: `预融资比例 ${params.arAdvanceRatio}%`,
            tone: 'nominal',
          },
          {
            label: '预扣利息与保理费',
            value: `${(metrics.arInterestCost + metrics.arFeeCost).toFixed(2)} 万元`,
            subtext: `利息 ${metrics.arInterestCost} 万 + 手续费 ${metrics.arFeeCost} 万`,
          },
          {
            label: '折算综合年化成本',
            value: `${metrics.arEffectiveApr}%`,
            subtext: params.recourseType === 'non_recourse' ? '无追索权买断 (+0.35%)' : '有追索权保理',
            tone: metrics.arEffectiveApr > 8.5 ? 'warn' : 'default',
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-[#E2E6EE] rounded-xl p-6">
            <h2 className="text-sm font-semibold text-[#0F172A] mb-1">
              应收账款资金切分与留存头寸分析
            </h2>
            <p className="text-xs text-[#64748B] mb-5">
              展示单笔应收账款转让保理后，即时到账资金、财务扣费及尾款保证金切片比例
            </p>
            <DonutSliceChart
              slices={[
                {
                  label: '当日净实得融资现金',
                  value: metrics.arNetFinancing,
                  color: '#1B4D5C',
                  sublabel: '即刻释放并用于原材料采购或周转',
                },
                {
                  label: '预扣利息与保理手续费',
                  value: Number((metrics.arInterestCost + metrics.arFeeCost).toFixed(2)),
                  color: '#D97706',
                  sublabel: `含 ${params.receivableTermDays} 天资金占用费`,
                },
                {
                  label: '未融尾款 / 风险保证金',
                  value: Number(arRetainedReserve.toFixed(1)),
                  color: '#94A3B8',
                  sublabel: '核心企业到期回款后扣除坏账冲抵返还',
                },
              ]}
              centerLabel="账款面值"
              centerValue={`${params.receivableAmount}万`}
              unit="万"
            />
          </section>

          <section className="bg-white border border-[#E2E6EE] rounded-xl p-6">
            <h2 className="text-sm font-semibold text-[#0F172A] mb-1">
              累计现金回笼时间轴对比（传统赊销 vs 保理融资）
            </h2>
            <p className="text-xs text-[#64748B] mb-4">
              保理将原本滞后 {params.receivableTermDays} 天的应收账款在 T+0 日提前转化为可用流动性
            </p>
            <LineCurveChart
              series={[
                {
                  name: '保理融资现金流入 (万元)',
                  color: '#1B4D5C',
                  points: recoveryTimeline.factoring,
                  fillArea: true,
                },
                {
                  name: '传统赊销到期回款 (万元)',
                  color: '#94A3B8',
                  points: recoveryTimeline.traditional,
                  dashed: true,
                },
              ]}
              xLabels={recoveryTimeline.labels}
              yUnit="万"
              height={210}
            />
          </section>
        </div>

        <section className="lg:col-span-5 bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#0F172A]">保理交易条件配置</h2>
            <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg">
              <button
                type="button"
                onClick={() => updateParams({ recourseType: 'non_recourse' })}
                className={`px-2.5 py-1 text-xs rounded-md transition-colors ${
                  params.recourseType === 'non_recourse'
                    ? 'bg-white text-[#0F172A] font-medium shadow-xs'
                    : 'text-[#64748B]'
                }`}
              >
                无追索权
              </button>
              <button
                type="button"
                onClick={() => updateParams({ recourseType: 'with_recourse' })}
                className={`px-2.5 py-1 text-xs rounded-md transition-colors ${
                  params.recourseType === 'with_recourse'
                    ? 'bg-white text-[#0F172A] font-medium shadow-xs'
                    : 'text-[#64748B]'
                }`}
              >
                有追索权
              </button>
            </div>
          </div>

          <SliderControl
            label="应收账款票面金额"
            value={params.receivableAmount}
            min={200}
            max={5000}
            step={50}
            unit="万元"
            onChange={(v) => updateParams({ receivableAmount: v })}
          />
          <SliderControl
            label="核心企业确权比例"
            value={params.confirmRatio}
            min={50}
            max={100}
            unit="%"
            hint="剔除争议款项与历史折让后的有效确权比率"
            onChange={(v) => updateParams({ confirmRatio: v })}
          />
          <SliderControl
            label="保理融资折扣/放款比例"
            value={params.arAdvanceRatio}
            min={50}
            max={95}
            unit="%"
            onChange={(v) => updateParams({ arAdvanceRatio: v })}
          />
          <SliderControl
            label="剩余账款期限"
            value={params.receivableTermDays}
            min={30}
            max={180}
            step={5}
            unit="天"
            onChange={(v) => updateParams({ receivableTermDays: v })}
          />
          <SliderControl
            label="保理年化融资利率"
            value={params.receivableRate}
            min={3.0}
            max={9.5}
            step={0.05}
            unit="%"
            onChange={(v) => updateParams({ receivableRate: v })}
          />
          <SliderControl
            label="一次性保理管理费率"
            value={params.factoringFeeRate}
            min={0.1}
            max={1.5}
            step={0.05}
            unit="%"
            hint="账期越短，一次性费率折算为年化成本的放大效应越显著"
            onChange={(v) => updateParams({ factoringFeeRate: v })}
          />
        </section>
      </div>
    </div>
  );
};
