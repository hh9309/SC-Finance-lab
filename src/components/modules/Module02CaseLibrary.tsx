import React, { useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { INDUSTRY_CASES } from '../../data/cases';
import { useLab } from '../../context/LabContext';
import { DonutSliceChart } from '../charts/LabVisuals';

const SLICE_COLORS = ['#1B4D5C', '#2B6CB0', '#0D9488'];

export const Module02CaseLibrary: React.FC = () => {
  const { params, loadCasePreset, setActiveModule } = useLab();
  const [selectedId, setSelectedId] = useState<string>(params.activeCaseId);

  const selectedCase = INDUSTRY_CASES.find((c) => c.id === selectedId) ?? INDUSTRY_CASES[0];
  const isApplied = params.activeCaseId === selectedCase.id;

  const handleLoadAndGo = (targetModule?: '03' | '04' | '10') => {
    loadCasePreset(selectedCase.id);
    if (targetModule) {
      setActiveModule(targetModule);
    }
  };

  return (
    <div className="space-y-6">
      {/* 6 Industry Case Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {INDUSTRY_CASES.map((item, idx) => {
          const isSelected = item.id === selectedCase.id;
          const isCurrentGlobal = item.id === params.activeCaseId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              className={`text-left p-5 rounded-xl border transition-all ${
                isSelected
                  ? 'bg-white border-[#1B4D5C] ring-1 ring-[#1B4D5C]/20'
                  : 'bg-white border-[#E2E6EE] hover:border-[#CBD5E1]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
                <span>0{idx + 1} · {item.industry}</span>
                {isCurrentGlobal && (
                  <span className="text-[#0D9488] font-medium">当前实验室已载入</span>
                )}
              </div>
              <h3 className="text-sm font-semibold text-[#0F172A] mt-2 leading-snug">
                {item.title}
              </h3>
              <div className="mt-3 text-xs text-[#475569] flex items-center justify-between gap-2">
                <span className="truncate">{item.coreEnterprise}</span>
                <span className="font-mono-num shrink-0 text-[#1B4D5C]">
                  账期 {item.keyMetrics.receivableDays}天
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Case Detail Sheet */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E8EDF3]">
            <div>
              <div className="text-xs text-[#64748B]">
                {selectedCase.industry} · {selectedCase.productFocus}
              </div>
              <h2 className="text-lg font-semibold text-[#0F172A] mt-1">
                {selectedCase.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => handleLoadAndGo()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-[#1B4D5C] text-white hover:bg-[#143B47] transition-colors whitespace-nowrap shrink-0"
            >
              {isApplied ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  已载入全局参数
                </>
              ) : (
                '载入案例至全实验室'
              )}
            </button>
          </div>

          <p className="text-sm text-[#334155] leading-relaxed">{selectedCase.summary}</p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-3 border-y border-[#E8EDF3]">
            <div>
              <div className="text-[11px] text-[#64748B]">核心企业主体</div>
              <div className="text-xs font-semibold text-[#0F172A] mt-1">
                {selectedCase.coreRating} 级龙头
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#64748B]">平均应收账期</div>
              <div className="text-sm font-semibold font-mono-num text-[#0F172A] mt-0.5">
                {selectedCase.keyMetrics.receivableDays} 天
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#64748B]">存货周转天数</div>
              <div className="text-sm font-semibold font-mono-num text-[#0F172A] mt-0.5">
                {selectedCase.keyMetrics.inventoryTurnDays} 天
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#64748B]">行业参考违约率</div>
              <div className="text-sm font-semibold font-mono-num text-[#1B4D5C] mt-0.5">
                {selectedCase.keyMetrics.defaultBenchmarkPct}%
              </div>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-[#0F172A] mb-1.5">核心业务流转拓扑路径</div>
            <div className="p-3.5 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3] text-xs text-[#334155]">
              {selectedCase.topologyHighlight}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => handleLoadAndGo('03')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1B4D5C] bg-[#1B4D5C]/8 rounded-lg hover:bg-[#1B4D5C]/15 transition-colors"
            >
              前往结构设计 <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleLoadAndGo('10')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#334155] bg-[#F1F5F9] rounded-lg hover:bg-[#E2E8F0] transition-colors"
            >
              直接运行 Python / AI 诊断 <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* Pain points slice chart */}
        <section className="lg:col-span-5 bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A]">
              产业链融资痛点结构切片
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              量化该行业上下游企业资金占用与风险来源权重分布
            </p>
          </div>

          <DonutSliceChart
            slices={selectedCase.painPoints.map((pt, i) => ({
              label: pt.label,
              value: pt.share,
              color: SLICE_COLORS[i % SLICE_COLORS.length],
              sublabel: pt.description,
            }))}
            centerLabel="行业毛利率"
            centerValue={`${selectedCase.keyMetrics.grossMarginPct}%`}
            unit="%"
            size={176}
          />

          <div className="pt-3 border-t border-[#E8EDF3] text-xs text-[#475569] space-y-1.5">
            <div className="font-medium text-[#0F172A]">融资主体画像</div>
            <p>授信服务对象：{selectedCase.financingEntity}</p>
            <p>主导金融产品：{selectedCase.productFocus}</p>
          </div>
        </section>
      </div>
    </div>
  );
};
