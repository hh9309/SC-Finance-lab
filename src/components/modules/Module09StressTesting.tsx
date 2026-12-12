import React from 'react';
import { useLab } from '../../context/LabContext';
import {
  LineCurveChart,
  MetricStrip,
  SliderControl,
  StackedSliceBar,
} from '../charts/LabVisuals';

export const Module09StressTesting: React.FC = () => {
  const { params, updateParams, metrics } = useLab();
  const s = params.stress;

  const applyPreset = (type: 'normal' | 'mild' | 'severe') => {
    if (type === 'normal') {
      updateParams({
        stress: {
          buyerOverdueShockPct: 5,
          orderCancelPct: 4,
          collateralPriceDropPct: 6,
          coreRatingDowngradeSteps: 0,
          rateHikeBps: 0,
        },
      });
    } else if (type === 'mild') {
      updateParams({
        stress: {
          buyerOverdueShockPct: 16,
          orderCancelPct: 14,
          collateralPriceDropPct: 18,
          coreRatingDowngradeSteps: 1,
          rateHikeBps: 75,
        },
      });
    } else {
      updateParams({
        stress: {
          buyerOverdueShockPct: 32,
          orderCancelPct: 30,
          collateralPriceDropPct: 36,
          coreRatingDowngradeSteps: 2,
          rateHikeBps: 175,
        },
      });
    }
  };

  const elMultiplier = Number((metrics.stressedEl / Math.max(metrics.baselineEl, 0.1)).toFixed(2));

  // Stress curve across shock severity 0% -> 100%
  const stressCurvePoints = [0, 20, 40, 60, 80, 100].map((pct) => {
    const scale = pct / 100;
    const elAtPct =
      metrics.baselineEl +
      (metrics.stressedEl - metrics.baselineEl) * (0.45 * scale + 0.55 * scale * scale);
    return { x: pct, y: Number(elAtPct.toFixed(2)) };
  });

  const transmissionRows = [
    {
      source: '核心企业信用下调',
      trigger: `下调 ${s.coreRatingDowngradeSteps} 个子级`,
      channel: '链上确权凭证贴现受阻，上下游风险溢价同步跳升',
      impact: s.coreRatingDowngradeSteps >= 2 ? '高传导风险' : s.coreRatingDowngradeSteps === 1 ? '中度传导' : '正常可控',
    },
    {
      source: '买方账款逾期冲击',
      trigger: `逾期率上升 +${s.buyerOverdueShockPct}%`,
      channel: '保理回款池现金流枯竭，触发有追索追偿及流动性挤兑',
      impact: s.buyerOverdueShockPct >= 25 ? '高传导风险' : s.buyerOverdueShockPct >= 12 ? '中度传导' : '正常可控',
    },
    {
      source: '质押商品价格暴跌',
      trigger: `市值跌幅 -${s.collateralPriceDropPct}%`,
      channel: '押品快速击穿盯市警戒线与平仓线，LGD 损失率飙升',
      impact: s.collateralPriceDropPct >= 25 ? '高传导风险' : s.collateralPriceDropPct >= 12 ? '中度传导' : '正常可控',
    },
    {
      source: '订单取消与利率上行',
      trigger: `撤单 ${s.orderCancelPct}% · 加息 +${s.rateHikeBps}bps`,
      channel: '已备料存货积压，叠加财务费用上升侵蚀企业偿债能力',
      impact: s.orderCancelPct >= 25 || s.rateHikeBps >= 150 ? '中高度传导' : '正常可控',
    },
  ];

  return (
    <div className="space-y-6">
      <MetricStrip
        items={[
          {
            label: '压力后违约概率 PD',
            value: `${metrics.stressedPdPct}%`,
            subtext: `基准 PD ${metrics.baselinePdPct}%`,
            tone: metrics.stressedPdPct > 12 ? 'risk' : metrics.stressedPdPct > 5 ? 'warn' : 'nominal',
          },
          {
            label: '压力后违约损失率 LGD',
            value: `${metrics.stressedLgdPct}%`,
            subtext: `基准 LGD ${metrics.baselineLgdPct}%`,
            tone: metrics.stressedLgdPct > 65 ? 'risk' : 'default',
          },
          {
            label: '压力情境预期损失 EL',
            value: `${metrics.stressedEl} 万元`,
            subtext: `为基准损失的 ${elMultiplier} 倍`,
            tone: elMultiplier > 3 ? 'risk' : 'warn',
          },
          {
            label: '银行风险资本缓冲余量',
            value: `${metrics.capitalAdequacyBufferPct}%`,
            subtext: metrics.capitalAdequacyBufferPct < 8 ? '低于 8% 审慎监管线' : '满足风险抵御要求',
            tone: metrics.capitalAdequacyBufferPct < 8 ? 'risk' : 'nominal',
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  非线性风险传导曲线（压力强度 vs 预期损失 EL）
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  多因子叠加冲击下违约损失呈加速非线性放大特征
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg">
                <button
                  type="button"
                  onClick={() => applyPreset('normal')}
                  className="px-2.5 py-1 text-xs rounded-md text-[#334155] hover:bg-white transition-colors"
                >
                  常态情景
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('mild')}
                  className="px-2.5 py-1 text-xs rounded-md text-[#D97706] hover:bg-white transition-colors"
                >
                  中度压力
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('severe')}
                  className="px-2.5 py-1 text-xs rounded-md text-[#DC2626] hover:bg-white transition-colors"
                >
                  极端黑天鹅
                </button>
              </div>
            </div>

            <LineCurveChart
              series={[
                {
                  name: '预期信用损失 EL (万元)',
                  color: '#DC2626',
                  points: stressCurvePoints,
                  fillArea: true,
                },
              ]}
              xLabels={['0%基准', '20%轻压', '40%温压', '60%中压', '80%高压', '100%极端']}
              yUnit="万"
              height={205}
              referenceLineY={{
                value: Number((metrics.totalFinancingAvailable * 0.04).toFixed(1)),
                label: '拨备覆盖警戒阈值 (4%敞口)',
                color: '#D97706',
              }}
            />

            <div className="pt-2">
              <div className="text-xs font-medium text-[#334155] mb-2">
                敞口损失结构切片（当前总可融敞口 {metrics.totalFinancingAvailable} 万元）
              </div>
              <StackedSliceBar
                segments={[
                  {
                    label: '基准预期损失',
                    value: metrics.baselineEl,
                    color: '#1B4D5C',
                  },
                  {
                    label: '压力增量损失',
                    value: Math.max(0, Number((metrics.stressedEl - metrics.baselineEl).toFixed(2))),
                    color: '#DC2626',
                  },
                  {
                    label: '剩余安全本金空间',
                    value: Math.max(
                      0,
                      Number((metrics.totalFinancingAvailable - metrics.stressedEl).toFixed(1))
                    ),
                    color: '#0D9488',
                  },
                ]}
                unit="万元"
              />
            </div>
          </section>

          <section className="bg-white border border-[#E2E6EE] rounded-xl p-6">
            <h2 className="text-sm font-semibold text-[#0F172A] mb-3">
              供应链风险传导链条明细
            </h2>
            <div className="divide-y divide-[#EEF2F6]">
              {transmissionRows.map((row) => (
                <div
                  key={row.source}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="font-semibold text-[#0F172A]">
                      {row.source} <span className="font-mono-num text-[#64748B] font-normal">({row.trigger})</span>
                    </div>
                    <div className="text-[#475569]">{row.channel}</div>
                  </div>
                  <span
                    className={`font-medium shrink-0 ${
                      row.impact.includes('高')
                        ? 'text-[#DC2626]'
                        : row.impact.includes('中')
                        ? 'text-[#D97706]'
                        : 'text-[#0D9488]'
                    }`}
                  >
                    {row.impact}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="lg:col-span-5 bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-[#0F172A]">压力冲击因子配置</h2>
          <SliderControl
            label="买方逾期率上升冲击"
            value={s.buyerOverdueShockPct}
            min={0}
            max={40}
            unit="%"
            onChange={(v) => updateParams({ stress: { ...s, buyerOverdueShockPct: v } })}
          />
          <SliderControl
            label="下游订单违约取消比例"
            value={s.orderCancelPct}
            min={0}
            max={50}
            unit="%"
            onChange={(v) => updateParams({ stress: { ...s, orderCancelPct: v } })}
          />
          <SliderControl
            label="质押商品现货跌价幅度"
            value={s.collateralPriceDropPct}
            min={0}
            max={45}
            unit="%"
            onChange={(v) => updateParams({ stress: { ...s, collateralPriceDropPct: v } })}
          />
          <SliderControl
            label="核心企业信用评级下调幅度"
            value={s.coreRatingDowngradeSteps}
            min={0}
            max={3}
            step={1}
            unit="级"
            hint="例如 AAA 下调至 AA+ 为 1 级，链主信用恶化会触发全链条共振"
            onChange={(v) => updateParams({ stress: { ...s, coreRatingDowngradeSteps: v } })}
          />
          <SliderControl
            label="市场资金利率上行冲击"
            value={s.rateHikeBps}
            min={0}
            max={300}
            step={25}
            unit="bps"
            onChange={(v) => updateParams({ stress: { ...s, rateHikeBps: v } })}
          />
        </section>
      </div>
    </div>
  );
};
