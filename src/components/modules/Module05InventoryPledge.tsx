import React, { useMemo } from 'react';
import { useLab } from '../../context/LabContext';
import { CustodyMode } from '../../types/lab';
import {
  LineCurveChart,
  MetricStrip,
  SliderControl,
  StackedSliceBar,
} from '../charts/LabVisuals';

export const Module05InventoryPledge: React.FC = () => {
  const { params, updateParams, metrics } = useLab();

  const warningValue = Number(
    ((metrics.invMaxLoan * params.warningLinePct) / 100).toFixed(1)
  );
  const liquidationValue = Number(
    ((metrics.invMaxLoan * params.liquidationLinePct) / 100).toFixed(1)
  );
  const coverageRatio = Number(
    ((params.inventoryValue / Math.max(metrics.invMaxLoan, 1)) * 100).toFixed(1)
  );

  // Deterministic pseudo-random simulated price trajectories
  const priceSim = useMemo(() => {
    const months = ['M0', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6'];
    const vol = params.inventoryVolatility / 100;
    const base = params.inventoryValue;

    const nominal = months.map((_, i) => ({
      x: i,
      y: Number((base * (1 + Math.sin(i * 0.9) * vol * 0.35)).toFixed(1)),
    }));
    const mildDrop = months.map((_, i) => ({
      x: i,
      y: Number((base * Math.pow(1 - vol * 0.32, i)).toFixed(1)),
    }));
    const severeDrop = months.map((_, i) => ({
      x: i,
      y: Number((base * Math.pow(1 - vol * 0.68, i)).toFixed(1)),
    }));

    return { months, nominal, mildDrop, severeDrop };
  }, [params.inventoryValue, params.inventoryVolatility]);

  const safetyStatus =
    coverageRatio >= params.warningLinePct
      ? { label: '安全充足', tone: 'nominal' as const }
      : coverageRatio >= params.liquidationLinePct
      ? { label: '接近警戒线', tone: 'warn' as const }
      : { label: '触发平仓阈值', tone: 'risk' as const };

  return (
    <div className="space-y-6">
      <MetricStrip
        items={[
          {
            label: '质押存货评估现值',
            value: `${params.inventoryValue} 万元`,
            subtext: `年化价格波动率 ${params.inventoryVolatility}%`,
          },
          {
            label: '核定最高可贷本金',
            value: `${metrics.invMaxLoan} 万元`,
            subtext: `基准质押率 ${params.pledgeRatio}% (含波动折算)`,
            tone: 'nominal',
          },
          {
            label: '当前盯市担保覆盖率',
            value: `${coverageRatio}%`,
            subtext: safetyStatus.label,
            tone: safetyStatus.tone,
          },
          {
            label: '存货质押综合年化成本',
            value: `${metrics.invEffectiveApr}%`,
            subtext: '含监管仓储及价格波动风险溢价',
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  质押安全垫切片与盯市阈值结构
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  直观对比银行放款本金、风险折扣安全垫与补仓/平仓处置线
                </p>
              </div>
              <span className="text-xs font-mono-num text-[#475569]">
                警戒 {warningValue}万 · 平仓 {liquidationValue}万
              </span>
            </div>

            <StackedSliceBar
              segments={[
                { label: '可贷本金敞口', value: metrics.invMaxLoan, color: '#1B4D5C' },
                {
                  label: '风险缓释安全垫',
                  value: Math.max(0, metrics.invSafetyCushion),
                  color: '#0D9488',
                },
              ]}
              unit="万元"
              heightClass="h-4"
            />

            <div className="grid grid-cols-3 gap-3 pt-2 text-xs">
              <div className="p-3 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                <div className="text-[#64748B]">银行本金安全垫</div>
                <div className="font-mono-num font-semibold text-[#0F172A] mt-1">
                  {metrics.invSafetyCushion} 万元
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                <div className="text-[#64748B]">补仓追加警戒货值</div>
                <div className="font-mono-num font-semibold text-[#D97706] mt-1">
                  {warningValue} 万元
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                <div className="text-[#64748B]">强平处置红线货值</div>
                <div className="font-mono-num font-semibold text-[#DC2626] mt-1">
                  {liquidationValue} 万元
                </div>
              </div>
            </div>
          </section>

          <section className="bg-white border border-[#E2E6EE] rounded-xl p-6">
            <h2 className="text-sm font-semibold text-[#0F172A] mb-1">
              质押存货价值波动路径仿真（6个月持有期）
            </h2>
            <p className="text-xs text-[#64748B] mb-4">
              观察不同行情下存货市值是否跌破 {params.warningLinePct}% 盯市补仓警戒线
            </p>
            <LineCurveChart
              series={[
                { name: '常态震荡行情', color: '#0D9488', points: priceSim.nominal },
                { name: '中度下行行情', color: '#D97706', points: priceSim.mildDrop },
                {
                  name: '极端跌价冲击',
                  color: '#DC2626',
                  points: priceSim.severeDrop,
                  dashed: true,
                },
              ]}
              xLabels={priceSim.months}
              yUnit="万"
              height={215}
              referenceLineY={{
                value: warningValue,
                label: `补仓警戒线 (${warningValue}万)`,
                color: '#D97706',
              }}
            />
          </section>
        </div>

        <section className="lg:col-span-5 bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-4">
          <div className="space-y-2">
            <h2 className="text-sm font-semibold text-[#0F172A]">仓储监管与质押参数</h2>
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#F1F5F9] rounded-lg">
              {(
                [
                  { id: 'static', label: '静态质押' },
                  { id: 'dynamic_pool', label: '动态池监管' },
                  { id: 'standard_receipt', label: '标准仓单' },
                ] as { id: CustodyMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => updateParams({ custodyMode: m.id })}
                  className={`py-1.5 px-2 text-xs rounded-md transition-colors whitespace-nowrap ${
                    params.custodyMode === m.id
                      ? 'bg-white text-[#0F172A] font-medium shadow-xs'
                      : 'text-[#64748B]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <SliderControl
            label="质押存货市场评估总值"
            value={params.inventoryValue}
            min={200}
            max={4000}
            step={50}
            unit="万元"
            onChange={(v) => updateParams({ inventoryValue: v })}
          />
          <SliderControl
            label="基准质押率"
            value={params.pledgeRatio}
            min={35}
            max={85}
            unit="%"
            hint="大宗标准仓单通常可达 70%–80%，非标品宜控制在 55% 以内"
            onChange={(v) => updateParams({ pledgeRatio: v })}
          />
          <SliderControl
            label="商品年化价格波动率 σ"
            value={params.inventoryVolatility}
            min={3}
            max={35}
            unit="%"
            onChange={(v) => updateParams({ inventoryVolatility: v })}
          />
          <SliderControl
            label="质押融资基准年利率"
            value={params.inventoryRate}
            min={3.2}
            max={9.0}
            step={0.05}
            unit="%"
            onChange={(v) => updateParams({ inventoryRate: v })}
          />
          <SliderControl
            label="盯市补仓警戒线比例"
            value={params.warningLinePct}
            min={115}
            max={160}
            step={5}
            unit="%"
            onChange={(v) => updateParams({ warningLinePct: v })}
          />
          <SliderControl
            label="强制平仓处置线比例"
            value={params.liquidationLinePct}
            min={105}
            max={Math.max(105, params.warningLinePct - 5)}
            step={5}
            unit="%"
            onChange={(v) => updateParams({ liquidationLinePct: v })}
          />
        </section>
      </div>
    </div>
  );
};
