import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Download,
  Eye,
  FileJson,
  FileSpreadsheet,
  Printer,
  Trash2,
} from 'lucide-react';
import { DEFAULT_LAB_PARAMS, INDUSTRY_CASES } from '../../data/cases';
import { useLab } from '../../context/LabContext';
import { ComputedLabMetrics, IndustryCase, LabStateParams } from '../../types/lab';
import { clamp, computeLabMetrics } from '../../utils/financeEngine';
import {
  DonutSliceChart,
  MetricStrip,
  MultiSchemeRadarChart,
  MultiSchemeRadarSeries,
  StackedSliceBar,
} from '../charts/LabVisuals';

const STRUCTURE_MODE_LABEL: Record<LabStateParams['structureMode'], string> = {
  receivable: '应收账款保理模式',
  inventory: '存货质押监管模式',
  prepayment: '预付款保兑仓模式',
  hybrid: '全链条混合协同模式',
};

const SLICE_COLORS = ['#1B4D5C', '#2B6CB0', '#0D9488'];

export const Module11ReportExport: React.FC = () => {
  const {
    params,
    metrics,
    pythonResult,
    aiDiagnosis,
    savedSchemes,
    saveCurrentScheme,
    seedSampleSchemes,
    removeScheme,
    loadCasePreset,
  } = useLab();

  const [schemeName, setSchemeName] = useState<string>('');
  const [viewMode, setViewMode] = useState<'overview' | 'preview'>('overview');
  const [overlayLiveScheme, setOverlayLiveScheme] = useState<boolean>(false);

  const activeCase =
    INDUSTRY_CASES.find((c) => c.id === params.activeCaseId) ?? INDUSTRY_CASES[0];

  const triggerDownload = (filename: string, content: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const buildCaseRawRecord = (item: IndustryCase) => {
    const mergedParams: LabStateParams = {
      ...DEFAULT_LAB_PARAMS,
      ...item.presetParams,
      activeCaseId: item.id,
      creditDimensions: item.presetParams.creditDimensions
        ? { ...DEFAULT_LAB_PARAMS.creditDimensions, ...item.presetParams.creditDimensions }
        : DEFAULT_LAB_PARAMS.creditDimensions,
    };
    const baselineMetrics = computeLabMetrics(mergedParams);
    return { item, mergedParams, baselineMetrics };
  };

  const handleDownloadCaseCsv = (item: IndustryCase) => {
    const { mergedParams, baselineMetrics } = buildCaseRawRecord(item);
    const rows: [string, string, string][] = [
      ['字段类别', '参数名称', '原始数值'],
      ['案例基础信息', '行业分类', item.industry],
      ['案例基础信息', '案例标题', item.title],
      ['案例基础信息', '核心企业', item.coreEnterprise],
      ['案例基础信息', '链主信用评级', item.coreRating],
      ['案例基础信息', '融资服务主体', item.financingEntity],
      ['案例基础信息', '主导金融产品', item.productFocus],
      ['痛点切片占比', item.painPoints[0]?.label ?? '痛点1', `${item.painPoints[0]?.share ?? 0}%`],
      ['痛点切片占比', item.painPoints[1]?.label ?? '痛点2', `${item.painPoints[1]?.share ?? 0}%`],
      ['痛点切片占比', item.painPoints[2]?.label ?? '痛点3', `${item.painPoints[2]?.share ?? 0}%`],
      ['行业基准指标', '平均应收账期(天)', String(item.keyMetrics.receivableDays)],
      ['行业基准指标', '存货周转天数(天)', String(item.keyMetrics.inventoryTurnDays)],
      ['行业基准指标', '行业参考毛利率(%)', String(item.keyMetrics.grossMarginPct)],
      ['行业基准指标', '行业参考违约率(%)', String(item.keyMetrics.defaultBenchmarkPct)],
      ['融资原始参数', '应收账款面值(万元)', String(mergedParams.receivableAmount)],
      ['融资原始参数', '核心确权比例(%)', String(mergedParams.confirmRatio)],
      ['融资原始参数', '保理放款比例(%)', String(mergedParams.arAdvanceRatio)],
      ['融资原始参数', '保理年化利率(%)', String(mergedParams.receivableRate)],
      ['融资原始参数', '质押存货现值(万元)', String(mergedParams.inventoryValue)],
      ['融资原始参数', '基准质押率(%)', String(mergedParams.pledgeRatio)],
      ['融资原始参数', '价格波动率(%)', String(mergedParams.inventoryVolatility)],
      ['融资原始参数', '采购订单总额(万元)', String(mergedParams.orderAmount)],
      ['融资原始参数', '自有资金比例(%)', String(mergedParams.ownCapitalRatio)],
      ['测算基准输出', '综合信用评分', `${baselineMetrics.compositeCreditScore} (${baselineMetrics.creditGrade})`],
      ['测算基准输出', '核定授信上限(万元)', String(baselineMetrics.approvedCreditLimit)],
      ['测算基准输出', '可融资金总额(万元)', String(baselineMetrics.totalFinancingAvailable)],
      ['测算基准输出', '加权年化资金成本(%)', String(baselineMetrics.blendedApr)],
      ['测算基准输出', 'CCC缩短天数(天)', (baselineMetrics.cccBefore - baselineMetrics.cccAfter).toFixed(1)],
      ['测算基准输出', '释放营运现金流(万元)', String(baselineMetrics.workingCapitalReleased)],
    ];

    const csvText =
      '\uFEFF' +
      rows
        .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');

    triggerDownload(
      `供应链金融案例原始数据_${item.industry}.csv`,
      csvText,
      'text/csv;charset=utf-8'
    );
  };

  const handleDownloadCaseJson = (item: IndustryCase) => {
    const { mergedParams, baselineMetrics } = buildCaseRawRecord(item);
    const payload = {
      caseId: item.id,
      industry: item.industry,
      title: item.title,
      coreEnterprise: item.coreEnterprise,
      coreRating: item.coreRating,
      financingEntity: item.financingEntity,
      productFocus: item.productFocus,
      painPointSlices: item.painPoints,
      industryBenchmarks: item.keyMetrics,
      topologyHighlight: item.topologyHighlight,
      rawLabPresetParams: mergedParams,
      baselineComputedMetrics: baselineMetrics,
    };
    triggerDownload(
      `供应链金融案例原始数据_${item.industry}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8'
    );
  };

  const handleDownloadAllCasesCsv = () => {
    const headers = [
      '行业分类',
      '核心企业',
      '链主评级',
      '主导融资产品',
      '痛点切片1',
      '痛点切片2',
      '痛点切片3',
      '平均账期(天)',
      '存货周转(天)',
      '应收面值(万)',
      '存货现值(万)',
      '订单总额(万)',
      '信用评分',
      '核定授信(万)',
      '加权利率(%)',
      '释放营运资金(万)',
    ];

    const dataRows = INDUSTRY_CASES.map((item) => {
      const { mergedParams, baselineMetrics } = buildCaseRawRecord(item);
      return [
        item.industry,
        item.coreEnterprise,
        item.coreRating,
        item.productFocus,
        `${item.painPoints[0]?.label}(${item.painPoints[0]?.share}%)`,
        `${item.painPoints[1]?.label}(${item.painPoints[1]?.share}%)`,
        `${item.painPoints[2]?.label}(${item.painPoints[2]?.share}%)`,
        item.keyMetrics.receivableDays,
        item.keyMetrics.inventoryTurnDays,
        mergedParams.receivableAmount,
        mergedParams.inventoryValue,
        mergedParams.orderAmount,
        `${baselineMetrics.compositeCreditScore}(${baselineMetrics.creditGrade})`,
        baselineMetrics.approvedCreditLimit,
        baselineMetrics.blendedApr,
        baselineMetrics.workingCapitalReleased,
      ];
    });

    const csvText =
      '\uFEFF' +
      [headers, ...dataRows]
        .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');

    triggerDownload(
      '供应链金融六大实战案例汇总原始数据.csv',
      csvText,
      'text/csv;charset=utf-8'
    );
  };

  const triFlowScore = useMemo(
    () =>
      Number(
        (
          params.infoTransparency * 0.34 +
          params.logisticsControl * 0.31 +
          params.coreCreditStrength * 0.35
        ).toFixed(1)
      ),
    [params.infoTransparency, params.logisticsControl, params.coreCreditStrength]
  );

  const reportGeneratedTime = useMemo(() => new Date().toLocaleString('zh-CN'), []);

  const handleExportMarkdown = () => {
    const lines = [
      `# 供应链金融实验方案综合评估报告`,
      ``,
      `- **生成时间**：${reportGeneratedTime}`,
      `- **行业场景**：${activeCase.industry} · ${activeCase.title}`,
      `- **链主核心企业**：${activeCase.coreEnterprise}`,
      ``,
      `## 第一部分：行业背景与业务结构设计`,
      `- 融资服务主体：${activeCase.financingEntity}`,
      `- 当前业务结构模式：**${STRUCTURE_MODE_LABEL[params.structureMode]}**`,
      `- 主导金融产品方案：${activeCase.productFocus}`,
      `- 核心流转路径：${activeCase.topologyHighlight}`,
      `- 产业链痛点切片：${activeCase.painPoints.map((p) => `${p.label}(${p.share}%)`).join(' · ')}`,
      ``,
      `## 第二部分：供应链金融代数模型与核心参数`,
      `- 三流协同耦合指数：**${triFlowScore} 分**（信息透明 ${params.infoTransparency}% · 物流可控 ${params.logisticsControl}% · 核心传导 ${params.coreCreditStrength}%）`,
      `- 市场基准利率 LPR：${params.baseRatePct}% · 标准融资期限：${params.termDays} 天`,
      `- 信用乘数 λ：**${metrics.creditMultiplier}×**`,
      ``,
      `## 第三部分：三大融资产品测算与额度切分`,
      `- 应收账款保理净融资：**${metrics.arNetFinancing} 万元**（面值 ${params.receivableAmount} 万 · 确权率 ${params.confirmRatio}% · 有效年化 ${metrics.arEffectiveApr}%）`,
      `- 存货与仓单质押可贷：**${metrics.invMaxLoan} 万元**（货值 ${params.inventoryValue} 万 · 质押率 ${params.pledgeRatio}% · 有效年化 ${metrics.invEffectiveApr}%）`,
      `- 订单与预付款授信：**${metrics.orderBankFinancing} 万元**（订单 ${params.orderAmount} 万 · 自有 ${params.ownCapitalRatio}% · 有效年化 ${metrics.orderEffectiveApr}%）`,
      `- 组合可融总规模：**${metrics.totalFinancingAvailable} 万元**`,
      ``,
      `## 第四部分：企业信用评价与授信管理`,
      `- 五维信用分项：经营状况 ${params.creditDimensions.operatingHealth} · 偿债能力 ${params.creditDimensions.solvencyLiquidity} · 交易履约 ${params.creditDimensions.tradeFulfillment} · 核心传导 ${params.creditDimensions.coreEnterpriseTransfer} · 押品覆盖 ${params.creditDimensions.collateralCoverage}`,
      `- 综合信用评分：**${metrics.compositeCreditScore} 分** · 核定信用等级：**${metrics.creditGrade} 级**`,
      `- 核定综合授信上限：**${metrics.approvedCreditLimit} 万元**`,
      ``,
      `## 第五部分：融资成本与现金周转改善分析`,
      `- 加权综合年化资金成本：**${metrics.blendedApr}%**（较传统 8.80% 无增信流贷节约 ${(8.8 - metrics.blendedApr).toFixed(2)} 个百分点）`,
      `- 现金周转周期改善：DSO(${params.dsoDays}天) + DIO(${params.dioDays}天) - DPO(${params.dpoDays}天) = ${metrics.cccBefore} 天 → **${metrics.cccAfter} 天**（缩短 ${(metrics.cccBefore - metrics.cccAfter).toFixed(1)} 天）`,
      `- 预计释放营运资金：**${metrics.workingCapitalReleased} 万元**`,
      ``,
      `## 第六部分：压力测试、量化求解与智能风控决策`,
      `- 基准风险指标：PD ${metrics.baselinePdPct}% · LGD ${metrics.baselineLgdPct}% · 基准 EL ${metrics.baselineEl} 万元`,
      `- 压力情境传导：PD 升至 **${metrics.stressedPdPct}%** · LGD 升至 **${metrics.stressedLgdPct}%** · 压力 EL **${metrics.stressedEl} 万元** · 银行资本缓冲 ${metrics.capitalAdequacyBufferPct}%`,
      pythonResult
        ? `- Python 量化求解：最优年化 ${pythonResult.costMetrics.blendedEapr}% · VaR 95%/99% = ${pythonResult.riskMetrics.var95}/${pythonResult.riskMetrics.var99} 万元 · RAROC ${pythonResult.riskMetrics.rarocPct}%`
        : `- Python 量化求解：尚未在模块 10 触发，可运行蒙特卡洛 2,000 次仿真补充 VaR 分布。`,
      aiDiagnosis
        ? `- AI 风控诊断（${aiDiagnosis.riskLevel}）：${aiDiagnosis.executiveSummary}\n- 优化建议：\n${aiDiagnosis.optimizationActions
            .map((a, i) => `  ${i + 1}. [${a.priority}优先级] ${a.action}（预期效果：${a.expectedImpact}）`)
            .join('\n')}`
        : `- AI 风控诊断：尚未在模块 10 生成，建议启动 AI 智能诊断补充异常识别与风控建议。`,
    ];

    triggerDownload(
      `供应链金融六部分实验评估报告_${activeCase.industry}.md`,
      lines.join('\n'),
      'text/markdown;charset=utf-8'
    );
  };

  const handleExportJson = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      industryCase: activeCase.industry,
      parameters: params,
      computedMetrics: metrics,
      pythonSolverResult: pythonResult,
      aiDiagnosis,
      savedComparisonSchemes: savedSchemes,
    };
    triggerDownload(
      `供应链金融实验报告全量数据_${activeCase.industry}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8'
    );
  };

  const handleSaveNamedScheme = (e: React.FormEvent) => {
    e.preventDefault();
    saveCurrentScheme(schemeName);
    setSchemeName('');
  };

  const radarAxisLabels = ['授信规模', '资金成本优势', 'CCC 改善', '抗压安全垫', 'RAROC'];
  const radarPalette = ['#1B4D5C', '#0D9488', '#D97706', '#2B6CB0'];

  const radarSeries: MultiSchemeRadarSeries[] = useMemo(() => {
    const computeRarocPct = (m: ComputedLabMetrics) => {
      const interestIncome = m.totalFinancingAvailable * (m.blendedApr / 100);
      const economicCap = Math.max(m.stressedEl - m.baselineEl, 12);
      return ((interestIncome - m.baselineEl) / economicCap) * 100;
    };

    const itemsToPlot: { id: string; name: string; metrics: ComputedLabMetrics }[] =
      savedSchemes.length > 0
        ? [
            ...savedSchemes.map((s) => ({ id: s.id, name: s.name, metrics: s.metrics })),
            ...(overlayLiveScheme || savedSchemes.length === 1
              ? [{ id: 'live_current', name: '当前实时方案', metrics }]
              : []),
          ].slice(0, 4)
        : [
            { id: 'live_current', name: '当前实时方案', metrics },
            {
              id: 'industry_baseline',
              name: `${activeCase.industry}基准`,
              metrics: computeLabMetrics({
                ...DEFAULT_LAB_PARAMS,
                ...activeCase.presetParams,
                activeCaseId: activeCase.id,
                creditDimensions: activeCase.presetParams.creditDimensions
                  ? {
                      ...DEFAULT_LAB_PARAMS.creditDimensions,
                      ...activeCase.presetParams.creditDimensions,
                    }
                  : DEFAULT_LAB_PARAMS.creditDimensions,
              }),
            },
          ];

    const maxCreditRef = Math.max(
      2600,
      ...itemsToPlot.map((it) => it.metrics.approvedCreditLimit * 1.12)
    );
    const maxCccDropRef = Math.max(
      35,
      ...itemsToPlot.map((it) => (it.metrics.cccBefore - it.metrics.cccAfter) * 1.15)
    );
    const maxRarocRef = Math.max(
      120,
      ...itemsToPlot.map((it) => computeRarocPct(it.metrics) * 1.12)
    );

    return itemsToPlot.map((item, idx) => {
      const m = item.metrics;
      const cccDrop = Math.max(0, m.cccBefore - m.cccAfter);
      const rarocPct = computeRarocPct(m);

      return {
        id: item.id,
        name: item.name,
        color: radarPalette[idx % radarPalette.length],
        axes: [
          {
            label: '授信规模',
            score: clamp((m.approvedCreditLimit / maxCreditRef) * 95, 20, 98),
            rawText: `${m.approvedCreditLimit}万`,
          },
          {
            label: '资金成本优势',
            score: clamp(100 - (m.blendedApr - 3.5) * 14, 18, 98),
            rawText: `${m.blendedApr}%`,
          },
          {
            label: 'CCC 改善',
            score: clamp((cccDrop / maxCccDropRef) * 95, 18, 98),
            rawText: `-${cccDrop.toFixed(1)}天`,
          },
          {
            label: '抗压安全垫',
            score: clamp((m.capitalAdequacyBufferPct / 16) * 100, 15, 98),
            rawText: `${m.capitalAdequacyBufferPct}%`,
          },
          {
            label: 'RAROC',
            score: clamp((rarocPct / maxRarocRef) * 95, 18, 98),
            rawText: `${rarocPct.toFixed(1)}%`,
          },
        ],
      };
    });
  }, [savedSchemes, overlayLiveScheme, metrics, activeCase]);

  return (
    <div className="space-y-6">
      {/* Top Action & View Switch Bar */}
      <section className="no-print bg-white border border-[#E2E6EE] rounded-xl p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('overview')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'overview'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              评估总览与原始数据
            </button>
            <button
              type="button"
              onClick={() => setViewMode('preview')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'preview'
                  ? 'bg-[#1B4D5C] text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              报告在线预览（六部分）
            </button>
          </div>

          <form onSubmit={handleSaveNamedScheme} className="flex items-center gap-2">
            <input
              type="text"
              value={schemeName}
              onChange={(e) => setSchemeName(e.target.value)}
              placeholder="输入方案名（如：稳健保理）"
              className="text-xs bg-[#F8FAFC] border border-[#DCE3EC] rounded-lg px-3 py-1.5 w-48 text-[#0F172A] focus:outline-none focus:border-[#1B4D5C]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1B4D5C] bg-[#1B4D5C]/8 rounded-lg hover:bg-[#1B4D5C]/15 transition-colors whitespace-nowrap"
            >
              <BookmarkPlus className="w-3.5 h-3.5" /> 纳入对比
            </button>
          </form>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportMarkdown}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0F172A] bg-[#F1F5F9] rounded-lg hover:bg-[#E2E8F0] transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> 导出 Markdown 报告
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0F172A] bg-[#F1F5F9] rounded-lg hover:bg-[#E2E8F0] transition-colors whitespace-nowrap"
          >
            <FileJson className="w-3.5 h-3.5" /> 导出 JSON
          </button>
          <button
            type="button"
            onClick={() => {
              setViewMode('preview');
              setTimeout(() => window.print(), 120);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E293B] transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" /> 打印 / 另存 PDF
          </button>
        </div>
      </section>

      {/* Mode 1: Overview, 6 Case Raw Data Downloads & Comparison Matrix */}
      {viewMode === 'overview' && (
        <div className="space-y-6">
          <MetricStrip
            items={[
              {
                label: '核定信用等级与授信',
                value: `${metrics.creditGrade} · ${metrics.approvedCreditLimit}万`,
                subtext: `信用得分 ${metrics.compositeCreditScore} 分`,
                tone: 'nominal',
              },
              {
                label: '组合加权融资成本',
                value: `${metrics.blendedApr}%`,
                subtext: `可融总规模 ${metrics.totalFinancingAvailable} 万元`,
              },
              {
                label: '营运现金释放',
                value: `${metrics.workingCapitalReleased} 万元`,
                subtext: `CCC 缩短 ${(metrics.cccBefore - metrics.cccAfter).toFixed(1)} 天`,
                tone: 'nominal',
              },
              {
                label: '压力预期损失 / 缓冲',
                value: `${metrics.stressedEl} 万 / ${metrics.capitalAdequacyBufferPct}%`,
                subtext: `压力违约率 ${metrics.stressedPdPct}%`,
                tone: metrics.capitalAdequacyBufferPct < 8 ? 'risk' : 'default',
              },
            ]}
          />

          {/* 6 Industry Cases Raw Data Download Section */}
          <section className="bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E8EDF3]">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  六大实战案例切片与原始数据下载
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  针对六大产业链金融场景分别导出原始 CSV / JSON 数据集，或一键载入生成六部分评估报告
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadAllCasesCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#1B4D5C] bg-[#1B4D5C]/8 rounded-lg hover:bg-[#1B4D5C]/15 transition-colors whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> 汇总下载六大案例 CSV
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {INDUSTRY_CASES.map((item, idx) => {
                const isActive = item.id === params.activeCaseId;
                return (
                  <div
                    key={item.id}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-3.5 transition-colors ${
                      isActive
                        ? 'bg-[#F8FAFC] border-[#1B4D5C]'
                        : 'bg-white border-[#E2E6EE]'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
                        <span>0{idx + 1} · {item.industry}</span>
                        <span className="font-mono-num text-[#1B4D5C] font-medium">
                          {item.coreRating} 链主
                        </span>
                      </div>
                      <h3 className="text-xs font-semibold text-[#0F172A] leading-snug">
                        {item.title}
                      </h3>

                      {/* Pain-point slice bar */}
                      <div className="space-y-1.5 pt-1">
                        <div className="w-full h-2 rounded-full overflow-hidden flex bg-[#EEF2F6]">
                          {item.painPoints.map((pt, pIdx) => (
                            <div
                              key={pt.label}
                              title={`${pt.label}: ${pt.share}%`}
                              style={{
                                width: `${pt.share}%`,
                                backgroundColor: SLICE_COLORS[pIdx % SLICE_COLORS.length],
                              }}
                            />
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10.5px] text-[#64748B]">
                          {item.painPoints.map((pt) => (
                            <span key={pt.label}>
                              {pt.label} {pt.share}%
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] font-mono-num text-[#334155]">
                        <div>
                          <span className="text-[#64748B] block text-[10px]">账期</span>
                          {item.keyMetrics.receivableDays}天
                        </div>
                        <div>
                          <span className="text-[#64748B] block text-[10px]">周转</span>
                          {item.keyMetrics.inventoryTurnDays}天
                        </div>
                        <div>
                          <span className="text-[#64748B] block text-[10px]">违约基准</span>
                          {item.keyMetrics.defaultBenchmarkPct}%
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#E8EDF3] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDownloadCaseCsv(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#0F172A] bg-[#F1F5F9] rounded hover:bg-[#E2E8F0] transition-colors"
                        >
                          <Download className="w-3 h-3" /> CSV 数据
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadCaseJson(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#0F172A] bg-[#F1F5F9] rounded hover:bg-[#E2E8F0] transition-colors"
                        >
                          <FileJson className="w-3 h-3" /> JSON
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          loadCasePreset(item.id);
                          setViewMode('preview');
                        }}
                        className="text-[11px] font-medium text-[#1B4D5C] hover:underline"
                      >
                        预览该案例报告 →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-5 bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-4">
              <h2 className="text-sm font-semibold text-[#0F172A]">当前实验方案融资结构切片</h2>
              <DonutSliceChart
                slices={[
                  { label: '应收账款保理', value: metrics.arNetFinancing, color: '#1B4D5C' },
                  { label: '存货与仓单质押', value: metrics.invMaxLoan, color: '#0D9488' },
                  { label: '订单预付授信', value: metrics.orderBankFinancing, color: '#2B6CB0' },
                ]}
                centerLabel="合计敞口"
                centerValue={`${metrics.totalFinancingAvailable}万`}
                unit="万"
                size={172}
              />
            </section>

            <section className="lg:col-span-7 bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[#0F172A]">六部分报告摘要与快速入口</h2>
                <button
                  type="button"
                  onClick={() => setViewMode('preview')}
                  className="text-xs font-medium text-[#1B4D5C] hover:underline"
                >
                  打开完整六部分报告预览 →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                  <div className="font-semibold text-[#0F172A]">01 业务结构与场景</div>
                  <div className="text-[#475569] mt-1">{activeCase.industry} · {STRUCTURE_MODE_LABEL[params.structureMode]}</div>
                </div>
                <div className="p-3 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                  <div className="font-semibold text-[#0F172A]">02 代数模型耦合指数</div>
                  <div className="text-[#475569] mt-1 font-mono-num">耦合分 {triFlowScore} · λ={metrics.creditMultiplier}×</div>
                </div>
                <div className="p-3 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                  <div className="font-semibold text-[#0F172A]">03 三大融资产品规模</div>
                  <div className="text-[#475569] mt-1 font-mono-num">可融总额 {metrics.totalFinancingAvailable} 万元</div>
                </div>
                <div className="p-3 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                  <div className="font-semibold text-[#0F172A]">04 信用评级与授信</div>
                  <div className="text-[#475569] mt-1 font-mono-num">{metrics.creditGrade} 级 · 上限 {metrics.approvedCreditLimit} 万元</div>
                </div>
                <div className="p-3 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                  <div className="font-semibold text-[#0F172A]">05 成本与周转改善</div>
                  <div className="text-[#475569] mt-1 font-mono-num">利率 {metrics.blendedApr}% · 释放 {metrics.workingCapitalReleased} 万元</div>
                </div>
                <div className="p-3 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                  <div className="font-semibold text-[#0F172A]">06 压力与智能诊断</div>
                  <div className="text-[#475569] mt-1 font-mono-num">压力 EL {metrics.stressedEl} 万 · {aiDiagnosis ? aiDiagnosis.riskLevel : '待AI诊断'}</div>
                </div>
              </div>
              <StackedSliceBar
                segments={[
                  { label: '净释放营运资金', value: metrics.workingCapitalReleased, color: '#0D9488' },
                  { label: '压力下预期损失', value: metrics.stressedEl, color: '#DC2626' },
                ]}
                unit="万元"
              />
            </section>
          </div>

          {/* Multi-Scheme Overlay Radar Chart (Above Comparison Matrix) */}
          <section className="bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E8EDF3]">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  多方案五维雷达对比叠加图（辅助一键决策）
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  围绕“授信规模、资金成本优势、CCC 改善、抗压安全垫、RAROC”五维叠加对比方案轮廓（悬停图例或维度列高亮对应轮廓）
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 no-print">
                {savedSchemes.length >= 2 && savedSchemes.length < 4 && (
                  <button
                    type="button"
                    onClick={() => setOverlayLiveScheme((v) => !v)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      overlayLiveScheme
                        ? 'bg-[#1B4D5C] text-white border-[#1B4D5C]'
                        : 'bg-[#F8FAFC] text-[#334155] border-[#DCE3EC] hover:bg-[#F1F5F9]'
                    }`}
                  >
                    {overlayLiveScheme ? '已叠加当前实时方案' : '+ 叠加当前实时方案'}
                  </button>
                )}
                {savedSchemes.length < 2 && (
                  <button
                    type="button"
                    onClick={seedSampleSchemes}
                    className="px-3 py-1.5 text-xs font-medium text-[#1B4D5C] bg-[#1B4D5C]/8 rounded-lg hover:bg-[#1B4D5C]/15 transition-colors whitespace-nowrap"
                  >
                    一键生成 方案 A / B / C 对比样例
                  </button>
                )}
              </div>
            </div>

            <MultiSchemeRadarChart schemes={radarSeries} axisLabels={radarAxisLabels} />
          </section>

          {/* Multi-scheme Comparison Matrix */}
          <section className="bg-white border border-[#E2E6EE] rounded-xl p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  多融资方案对比决策矩阵（已保存 {savedSchemes.length} 套方案）
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  记录不同参数配置，横向对比信用评级、资金成本与抗压表现
                </p>
              </div>
            </div>

            {savedSchemes.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#64748B] bg-[#F8FAFC] rounded-lg border border-dashed border-[#CBD5E1]">
                暂未保存对比方案。点击上方「纳入对比」即可将当前实验参数存入对比矩阵。
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E6EE] text-[#64748B] text-left">
                      <th className="py-2.5 font-medium">方案名称</th>
                      <th className="py-2.5 font-medium">所属行业</th>
                      <th className="py-2.5 font-medium text-right">信用等级</th>
                      <th className="py-2.5 font-medium text-right">可融总额(万)</th>
                      <th className="py-2.5 font-medium text-right">综合利率</th>
                      <th className="py-2.5 font-medium text-right">释放资金(万)</th>
                      <th className="py-2.5 font-medium text-right">压力EL(万)</th>
                      <th className="py-2.5 font-medium text-right no-print">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {savedSchemes.map((item) => (
                      <tr key={item.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 font-medium text-[#0F172A]">
                          {item.name}
                          <span className="ml-2 text-[11px] font-normal text-[#64748B]">
                            {item.createdAt}
                          </span>
                        </td>
                        <td className="py-3 text-[#475569]">{item.caseTitle}</td>
                        <td className="py-3 text-right font-mono-num font-semibold text-[#1B4D5C]">
                          {item.metrics.creditGrade} ({item.metrics.compositeCreditScore})
                        </td>
                        <td className="py-3 text-right font-mono-num text-[#0F172A]">
                          {item.metrics.totalFinancingAvailable}
                        </td>
                        <td className="py-3 text-right font-mono-num text-[#0F172A]">
                          {item.metrics.blendedApr}%
                        </td>
                        <td className="py-3 text-right font-mono-num text-[#0D9488]">
                          +{item.metrics.workingCapitalReleased}
                        </td>
                        <td className="py-3 text-right font-mono-num text-[#DC2626]">
                          {item.metrics.stressedEl}
                        </td>
                        <td className="py-3 text-right no-print">
                          <button
                            type="button"
                            onClick={() => removeScheme(item.id)}
                            title="删除该方案"
                            className="p-1 text-[#64748B] hover:text-[#DC2626]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Mode 2: Full 6-Part Report Live Document Preview */}
      {viewMode === 'preview' && (
        <article className="bg-white border border-[#E2E6EE] rounded-xl p-6 sm:p-10 max-w-[960px] mx-auto space-y-8">
          <header className="pb-6 border-b border-[#E2E6EE] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="text-xs text-[#64748B]">
                供应链金融WebApp实验室 · 综合实验成果报告
              </div>
              <h2 className="font-serif-editorial text-2xl font-semibold text-[#0F172A] mt-1">
                {activeCase.industry}供应链金融融资与风控评估报告
              </h2>
              <div className="text-xs text-[#475569] mt-2">
                核心企业：{activeCase.coreEnterprise} · 融资主体：{activeCase.financingEntity}
              </div>
            </div>
            <div className="text-xs text-[#64748B] font-mono-num shrink-0">
              生成时间：{reportGeneratedTime}
            </div>
          </header>

          {/* Part 1 */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#1B4D5C]">
              第一部分：行业背景与业务结构设计
            </h3>
            <p className="text-xs text-[#334155] leading-relaxed">{activeCase.summary}</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                <div className="text-[#64748B]">业务结构模式</div>
                <div className="font-medium text-[#0F172A] mt-1">
                  {STRUCTURE_MODE_LABEL[params.structureMode]}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                <div className="text-[#64748B]">主导金融产品</div>
                <div className="font-medium text-[#0F172A] mt-1">{activeCase.productFocus}</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                <div className="text-[#64748B]">行业违约基准</div>
                <div className="font-mono-num font-medium text-[#0F172A] mt-1">
                  {activeCase.keyMetrics.defaultBenchmarkPct}%
                </div>
              </div>
            </div>
            <div className="text-xs text-[#475569] p-3 rounded-lg bg-[#F8FAFC] border border-[#E8EDF3]">
              <span className="font-medium text-[#0F172A]">交易流转闭环：</span>
              {activeCase.topologyHighlight}
            </div>
          </section>

          {/* Part 2 */}
          <section className="space-y-3 pt-2 border-t border-[#F1F5F9]">
            <h3 className="text-sm font-semibold text-[#1B4D5C]">
              第二部分：供应链金融代数模型与三流协同参数
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                <div className="text-[#64748B]">三流耦合指数</div>
                <div className="font-mono-num font-semibold text-[#0F172A] mt-1">
                  {triFlowScore} 分
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                <div className="text-[#64748B]">信息流 / 物流可控</div>
                <div className="font-mono-num font-semibold text-[#0F172A] mt-1">
                  {params.infoTransparency}% / {params.logisticsControl}%
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                <div className="text-[#64748B]">LPR 基准 / 标准期限</div>
                <div className="font-mono-num font-semibold text-[#0F172A] mt-1">
                  {params.baseRatePct}% / {params.termDays}天
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                <div className="text-[#64748B]">授信信用乘数 λ</div>
                <div className="font-mono-num font-semibold text-[#1B4D5C] mt-1">
                  {metrics.creditMultiplier}×
                </div>
              </div>
            </div>
          </section>

          {/* Part 3 */}
          <section className="space-y-3 pt-2 border-t border-[#F1F5F9]">
            <h3 className="text-sm font-semibold text-[#1B4D5C]">
              第三部分：三大融资产品测算与额度切分
            </h3>
            <div className="overflow-x-auto border border-[#E8EDF3] rounded-lg">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E8EDF3] text-[#64748B] text-left">
                    <th className="py-2 px-3 font-medium">融资产品</th>
                    <th className="py-2 px-3 font-medium text-right">基础资产规模(万)</th>
                    <th className="py-2 px-3 font-medium text-right">核定可融金额(万)</th>
                    <th className="py-2 px-3 font-medium text-right">有效年化成本</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  <tr>
                    <td className="py-2.5 px-3 font-medium text-[#0F172A]">应收账款融资与保理</td>
                    <td className="py-2.5 px-3 text-right font-mono-num">{params.receivableAmount}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[#1B4D5C]">
                      {metrics.arNetFinancing}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num">{metrics.arEffectiveApr}%</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-medium text-[#0F172A]">存货质押与仓单融资</td>
                    <td className="py-2.5 px-3 text-right font-mono-num">{params.inventoryValue}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[#0D9488]">
                      {metrics.invMaxLoan}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num">{metrics.invEffectiveApr}%</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-medium text-[#0F172A]">订单融资与预付款融资</td>
                    <td className="py-2.5 px-3 text-right font-mono-num">{params.orderAmount}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[#2B6CB0]">
                      {metrics.orderBankFinancing}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num">{metrics.orderEffectiveApr}%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Part 4 */}
          <section className="space-y-3 pt-2 border-t border-[#F1F5F9]">
            <h3 className="text-sm font-semibold text-[#1B4D5C]">
              第四部分：企业信用评价与授信管理
            </h3>
            <p className="text-xs text-[#334155] leading-relaxed">
              依据经营盈利（{params.creditDimensions.operatingHealth}分）、偿债流动性（
              {params.creditDimensions.solvencyLiquidity}分）、交易履约（
              {params.creditDimensions.tradeFulfillment}分）、核心信用传导（
              {params.creditDimensions.coreEnterpriseTransfer}分）及押品覆盖（
              {params.creditDimensions.collateralCoverage}分）五维模型加权，主体综合得分为{' '}
              <strong className="font-mono-num text-[#0F172A]">
                {metrics.compositeCreditScore} 分
              </strong>
              ，评定为 <strong className="text-[#1B4D5C]">{metrics.creditGrade} 级</strong>，核定授信总额上限为{' '}
              <strong className="font-mono-num text-[#0F172A]">
                {metrics.approvedCreditLimit} 万元
              </strong>
              。
            </p>
            <StackedSliceBar
              segments={[
                {
                  label: '自身基础授信',
                  value: Number((metrics.approvedCreditLimit * 0.42).toFixed(1)),
                  color: '#475569',
                },
                {
                  label: '核心企业增信加成',
                  value: Number((metrics.approvedCreditLimit * 0.36).toFixed(1)),
                  color: '#1B4D5C',
                },
                {
                  label: '押品及货权加成',
                  value: Number((metrics.approvedCreditLimit * 0.22).toFixed(1)),
                  color: '#0D9488',
                },
              ]}
              unit="万元"
            />
          </section>

          {/* Part 5 */}
          <section className="space-y-3 pt-2 border-t border-[#F1F5F9]">
            <h3 className="text-sm font-semibold text-[#1B4D5C]">
              第五部分：融资成本与现金周转改善分析
            </h3>
            <p className="text-xs text-[#334155] leading-relaxed">
              当前组合加权综合年化资金成本为{' '}
              <strong className="font-mono-num text-[#1B4D5C]">{metrics.blendedApr}%</strong>
              ，较传统 8.80% 无增信流贷节约{' '}
              <strong className="font-mono-num text-[#0D9488]">
                {Math.max(0, Number((8.8 - metrics.blendedApr).toFixed(2)))}%
              </strong>
              。企业现金周转周期 CCC 由 {metrics.cccBefore} 天优化至{' '}
              <strong className="font-mono-num">{metrics.cccAfter} 天</strong>，合计缩短{' '}
              <strong className="font-mono-num">
                {(metrics.cccBefore - metrics.cccAfter).toFixed(1)} 天
              </strong>
              ，预计释放可用营运现金流{' '}
              <strong className="font-mono-num text-[#0D9488]">
                {metrics.workingCapitalReleased} 万元
              </strong>
              。
            </p>
          </section>

          {/* Part 6 */}
          <section className="space-y-3 pt-2 border-t border-[#F1F5F9]">
            <h3 className="text-sm font-semibold text-[#1B4D5C]">
              第六部分：压力测试、Python 量化求解与智能风控决策建议
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                <div className="text-[#64748B]">基准 → 压力 PD</div>
                <div className="font-mono-num font-semibold text-[#0F172A] mt-1">
                  {metrics.baselinePdPct}% → {metrics.stressedPdPct}%
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                <div className="text-[#64748B]">基准 → 压力 EL</div>
                <div className="font-mono-num font-semibold text-[#DC2626] mt-1">
                  {metrics.baselineEl} → {metrics.stressedEl} 万
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                <div className="text-[#64748B]">Python VaR 99%</div>
                <div className="font-mono-num font-semibold text-[#0F172A] mt-1">
                  {pythonResult ? `${pythonResult.riskMetrics.var99} 万元` : '待模块10运行'}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3]">
                <div className="text-[#64748B]">银行资本缓冲余量</div>
                <div className="font-mono-num font-semibold text-[#0D9488] mt-1">
                  {metrics.capitalAdequacyBufferPct}%
                </div>
              </div>
            </div>

            {aiDiagnosis ? (
              <div className="p-4 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3] space-y-2 text-xs">
                <div className="font-semibold text-[#0F172A]">
                  AI 智能诊断结论（{aiDiagnosis.riskLevel}）
                </div>
                <p className="text-[#334155] leading-relaxed">{aiDiagnosis.executiveSummary}</p>
                <div className="pt-1 space-y-1 text-[#475569]">
                  {aiDiagnosis.optimizationActions.map((act, idx) => (
                    <div key={idx}>
                      {idx + 1}. [{act.priority}优先级] {act.action}（预期效果：{act.expectedImpact}）
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-dashed border-[#CBD5E1] text-xs text-[#64748B]">
                提示：前往「10 Python求解与AI诊断」运行代码与 AI 风险诊断后，此处将自动嵌入完整 VaR 与专家风控建议。
              </div>
            )}
          </section>
        </article>
      )}
    </div>
  );
};
