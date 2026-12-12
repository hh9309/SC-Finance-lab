import React, { useMemo } from 'react';
import { useLab } from '../../context/LabContext';
import {
  DonutSliceChart,
  LineCurveChart,
  MetricStrip,
  SliderControl,
} from '../charts/LabVisuals';

export const Module01AlgebraicModel: React.FC = () => {
  const { params, updateParams, metrics } = useLab();

  // Tri-flow synergy score
  const triFlowScore = useMemo(() => {
    return (
      params.infoTransparency * 0.34 +
      params.logisticsControl * 0.31 +
      params.coreCreditStrength * 0.35
    );
  }, [params.infoTransparency, params.logisticsControl, params.coreCreditStrength]);

  // Term sensitivity curve (30d to 240d)
  const termCurveData = useMemo(() => {
    const terms = [30, 60, 90, 120, 150, 180, 210, 240];
    const aprSeries = terms.map((t) => ({
      x: t,
      y: Number(
        (
          params.baseRatePct +
          (100 - triFlowScore) * 0.045 +
          params.factoringFeeRate * (360 / t)
        ).toFixed(2)
      ),
    }));
    const limitSeries = terms.map((t) => ({
      x: t,
      y: Number(
        (
          (params.receivableAmount * (params.arAdvanceRatio / 100) +
            params.inventoryValue * (params.pledgeRatio / 100)) *
          (0.85 + triFlowScore / 350) *
          Math.max(0.75, 1 - (t - 90) * 0.0006)
        ).toFixed(1)
      ),
    }));
    return {
      labels: terms.map((t) => `${t}天`),
      aprSeries,
      limitSeries,
    };
  }, [
    params.baseRatePct,
    params.factoringFeeRate,
    params.receivableAmount,
    params.arAdvanceRatio,
    params.inventoryValue,
    params.pledgeRatio,
    triFlowScore,
  ]);

  const effectiveModelApr = Number(
    (
      params.baseRatePct +
      (100 - triFlowScore) * 0.045 +
      params.factoringFeeRate * (360 / Math.max(params.termDays, 30))
    ).toFixed(2)
  );

  return (
    <div className="space-y-6">
      <MetricStrip
        items={[
          {
            label: '三流协同耦合指数',
            value: `${triFlowScore.toFixed(1)} 分`,
            subtext: '信息流 · 物流 · 信用流加权',
            tone: triFlowScore >= 80 ? 'nominal' : 'default',
          },
          {
            label: '核定信用乘数 λ',
            value: `${metrics.creditMultiplier.toFixed(3)}×`,
            subtext: `综合主体评级 ${metrics.creditGrade}`,
          },
          {
            label: '模型综合有效利率',
            value: `${effectiveModelApr}%`,
            subtext: `基准利率 ${params.baseRatePct}% + 风险溢价`,
          },
          {
            label: '现金周转周期缩短',
            value: `${(metrics.cccBefore - metrics.cccAfter).toFixed(1)} 天`,
            subtext: `释放营运资金 ${metrics.workingCapitalReleased} 万元`,
            tone: 'nominal',
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Core Mathematical Equations & Curve */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-[#E2E6EE] rounded-xl p-6">
            <h2 className="text-sm font-semibold text-[#0F172A]">
              供应链金融核心代数方程体系
            </h2>
            <p className="text-xs text-[#64748B] mt-1">
              量化刻画“资金流、物流、信息流”三流合一如何决定可贷额度上限、综合资金成本与预期风险损失。
            </p>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                <div className="text-xs font-medium text-[#475569]">1. 授信与可融资额度方程</div>
                <div className="mt-2 font-mono-num text-[13px] text-[#0F172A] leading-relaxed">
                  L = min( C<sub>credit</sub> · λ , α · V<sub>asset</sub> · (1 − σ·z) )
                </div>
                <div className="mt-2 text-[11px] text-[#64748B]">
                  当前上限：<span className="font-mono-num font-semibold text-[#1B4D5C]">{metrics.approvedCreditLimit} 万元</span>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                <div className="text-xs font-medium text-[#475569]">2. 综合有效年化利率方程</div>
                <div className="mt-2 font-mono-num text-[13px] text-[#0F172A] leading-relaxed">
                  r<sub>eff</sub> = r<sub>base</sub> + Δr(S<sub>3f</sub>) + f<sub>srv</sub> · (360 / T)
                </div>
                <div className="mt-2 text-[11px] text-[#64748B]">
                  当前折算年化：<span className="font-mono-num font-semibold text-[#1B4D5C]">{effectiveModelApr}%</span>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                <div className="text-xs font-medium text-[#475569]">3. 现金周转周期改善方程</div>
                <div className="mt-2 font-mono-num text-[13px] text-[#0F172A] leading-relaxed">
                  CCC = DIO + DSO − DPO &nbsp;→&nbsp; ΔWC = (ΔCCC / 360) · Rev
                </div>
                <div className="mt-2 text-[11px] text-[#64748B]">
                  CCC 变化：<span className="font-mono-num font-semibold text-[#0D9488]">{metrics.cccBefore}天 → {metrics.cccAfter}天</span>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                <div className="text-xs font-medium text-[#475569]">4. 预期风险损失方程</div>
                <div className="mt-2 font-mono-num text-[13px] text-[#0F172A] leading-relaxed">
                  EL = PD(S, C<sub>core</sub>) × LGD(α, σ) × EAD
                </div>
                <div className="mt-2 text-[11px] text-[#64748B]">
                  基准预期损失：<span className="font-mono-num font-semibold text-[#0F172A]">{metrics.baselineEl} 万元</span>
                </div>
              </div>
            </div>
          </section>

          <section className="bg-white border border-[#E2E6EE] rounded-xl p-6">
            <div className="mb-4">
              <h2 className="text-sm font-semibold text-[#0F172A]">
                期限弹性切片曲线：融资期限 T 与综合年化成本
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                手续费固定比例在短账期下会显著抬高折算年化利率（移动鼠标悬停查看各期限数值）。
              </p>
            </div>
            <LineCurveChart
              series={[
                {
                  name: '有效年化利率 (%)',
                  color: '#1B4D5C',
                  points: termCurveData.aprSeries,
                  fillArea: true,
                },
              ]}
              xLabels={termCurveData.labels}
              yUnit="%"
              height={215}
              referenceLineY={{
                value: params.baseRatePct + 2.5,
                label: '行业合意成本基准',
                color: '#0D9488',
              }}
            />
          </section>
        </div>

        {/* Right: Tri-flow Donut & Interactive Parameter Sliders */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-[#E2E6EE] rounded-xl p-6">
            <h2 className="text-sm font-semibold text-[#0F172A] mb-4">
              三流协同贡献切片分布
            </h2>
            <DonutSliceChart
              slices={[
                {
                  label: '信息流透明度',
                  value: Number((params.infoTransparency * 0.34).toFixed(1)),
                  color: '#1B4D5C',
                  sublabel: 'ERP订单与电子确权穿透',
                },
                {
                  label: '物流/仓储可控度',
                  value: Number((params.logisticsControl * 0.31).toFixed(1)),
                  color: '#2B6CB0',
                  sublabel: '物联网监管与封闭货权',
                },
                {
                  label: '核心企业信用传导',
                  value: Number((params.coreCreditStrength * 0.35).toFixed(1)),
                  color: '#0D9488',
                  sublabel: '核心主体确权与兜底能力',
                },
              ]}
              centerLabel="耦合总分"
              centerValue={`${triFlowScore.toFixed(1)}`}
              unit="分"
              size={172}
            />
          </section>

          <section className="bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#0F172A]">模型参数实时调节</h2>
            <SliderControl
              label="信息流数字化透明度"
              value={params.infoTransparency}
              min={30}
              max={100}
              unit="%"
              hint="决定订单、发票与应收确权核验效率"
              onChange={(v) => updateParams({ infoTransparency: v })}
            />
            <SliderControl
              label="物流与货权封闭可控度"
              value={params.logisticsControl}
              min={30}
              max={100}
              unit="%"
              hint="影响存货质押与动产监管折价系数"
              onChange={(v) => updateParams({ logisticsControl: v })}
            />
            <SliderControl
              label="核心企业信用传导强度"
              value={params.coreCreditStrength}
              min={30}
              max={100}
              unit="%"
              hint="高信用核心企业可显著压降风险溢价 Δr"
              onChange={(v) => updateParams({ coreCreditStrength: v })}
            />
            <SliderControl
              label="LPR 市场基准利率"
              value={params.baseRatePct}
              min={2.5}
              max={6.5}
              step={0.05}
              unit="%"
              onChange={(v) => updateParams({ baseRatePct: v })}
            />
            <SliderControl
              label="标准融资期限 T"
              value={params.termDays}
              min={30}
              max={240}
              step={5}
              unit="天"
              onChange={(v) => updateParams({ termDays: v })}
            />
          </section>
        </div>
      </div>
    </div>
  );
};
