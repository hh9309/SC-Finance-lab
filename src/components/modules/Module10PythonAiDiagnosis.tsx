import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Eye,
  EyeOff,
  MessageSquare,
  Play,
  Send,
  Settings,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react';
import { INDUSTRY_CASES } from '../../data/cases';
import { useLab } from '../../context/LabContext';
import { AiDiagnosisResult, PythonSolverResult } from '../../types/lab';
import {
  AI_MODELS,
  ModelChoice,
  chatWithBrowserDirect,
  diagnoseWithBrowserDirect,
  getModelMeta,
  getStoredKey,
  hasApiKey,
  loadConfirmedModel,
  loadStoredKeys,
  saveConfirmedModel,
  saveStoredKey,
} from '../../utils/aiBrowserClient';
import { PyRuntimeKind, runSolver } from '../../utils/pythonRuntime';
import {
  DonutSliceChart,
  LineCurveChart,
  StackedSliceBar,
} from '../charts/LabVisuals';
// 构建期直接内联 Python 源码：保证代码区始终可见、可复制，
// 不依赖后端接口，开发态与打包后均可正常展示。
import pythonSolverSource from '../../../server/python_solver.py?raw';

const FOCUS_PRESETS = [
  '全面识别三流错配、质押跌价与核心企业信用传导风险',
  '聚焦如何优化融资组合比例，压降综合年化资金成本',
  '检验极端压力情景下银行授信安全边界与补仓缓释措施',
];

const QUICK_QUESTIONS = [
  '如何降低当前方案的综合融资成本？',
  '存货质押率设在多少能兼顾额度与安全垫？',
  '若核心企业信用下调1级，对授信有何影响？',
];

type OutputTab = 'all' | 'figures' | 'table' | 'console';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  modelLabel?: string;
}

export const Module10PythonAiDiagnosis: React.FC = () => {
  const {
    params,
    metrics,
    pythonResult,
    setPythonResult,
    aiDiagnosis,
    setAiDiagnosis,
  } = useLab();

  const pythonSourceTemplate = pythonSolverSource;
  const [showSource, setShowSource] = useState<boolean>(true);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [outputTab, setOutputTab] = useState<OutputTab>('all');
  const [pyLoading, setPyLoading] = useState<boolean>(false);
  const [pyError, setPyError] = useState<string | null>(null);
  const [pyRuntime, setPyRuntime] = useState<PyRuntimeKind | null>(null);

  const [focusPrompt, setFocusPrompt] = useState<string>(FOCUS_PRESETS[0]);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // 大模型设置（浏览器直连调用）状态
  const [showModelSettings, setShowModelSettings] = useState<boolean>(false);
  const [draftModel, setDraftModel] = useState<ModelChoice>('deepseek-pro');
  const [confirmedModel, setConfirmedModel] = useState<ModelChoice>(() =>
    loadConfirmedModel()
  );
  // 当前会话各模型的 API-Key（仅存于 sessionStorage，不落盘、不上传第三方）
  const [apiKeys, setApiKeys] = useState<Record<string, string>>(() => loadStoredKeys());
  const [showKey, setShowKey] = useState<boolean>(false);

  // Interactive AI Q&A dialogue state
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState<string>('');
  const [chatLoading, setChatLoading] = useState<boolean>(false);
  const [chatError, setChatError] = useState<string | null>(null);

  useEffect(() => {
    // 进入模块时，从当前浏览器会话同步已保存的模型选择与 API-Key
    setConfirmedModel(loadConfirmedModel());
    setApiKeys(loadStoredKeys());
  }, []);

  const currentSolverPayload = useMemo(
    () => ({
      receivableAmount: params.receivableAmount,
      receivableTermDays: params.receivableTermDays,
      receivableRate: params.receivableRate,
      factoringFeeRate: params.factoringFeeRate,
      confirmRatio: params.confirmRatio,
      arAdvanceRatio: params.arAdvanceRatio,
      inventoryValue: params.inventoryValue,
      pledgeRatio: params.pledgeRatio,
      inventoryVolatility: params.inventoryVolatility,
      inventoryRate: params.inventoryRate,
      orderAmount: params.orderAmount,
      ownCapitalRatio: params.ownCapitalRatio,
      orderRate: params.orderRate,
      creditScore: metrics.compositeCreditScore,
      coreCreditWeight: params.coreCreditStrength,
      stressShockPct: Number(
        (
          (params.stress.buyerOverdueShockPct +
            params.stress.collateralPriceDropPct +
            params.stress.coreRatingDowngradeSteps * 8) /
          2
        ).toFixed(2)
      ),
      dsoDays: params.dsoDays,
      dioDays: params.dioDays,
      dpoDays: params.dpoDays,
      seed: 42,
    }),
    [params, metrics.compositeCreditScore]
  );

  const runnablePythonCode = useMemo(() => {
    if (!pythonSourceTemplate) return '';
    const formattedDefaults = `DEFAULT_PARAMS = ${JSON.stringify(currentSolverPayload, null, 4)}`;
    return pythonSourceTemplate.replace(
      /DEFAULT_PARAMS\s*=\s*\{[\s\S]*?\}/,
      formattedDefaults
    );
  }, [pythonSourceTemplate, currentSolverPayload]);

  const buildLabSnapshot = () => {
    const activeCase = INDUSTRY_CASES.find((c) => c.id === params.activeCaseId);
    return {
      industry: activeCase?.industry ?? '自定义行业',
      coreEnterprise: activeCase?.coreEnterprise ?? '核心企业',
      structureMode: params.structureMode,
      creditGrade: metrics.creditGrade,
      compositeCreditScore: metrics.compositeCreditScore,
      approvedCreditLimit: metrics.approvedCreditLimit,
      receivable: {
        amount: params.receivableAmount,
        termDays: params.receivableTermDays,
        confirmRatio: params.confirmRatio,
        advanceRatio: params.arAdvanceRatio,
        effectiveApr: metrics.arEffectiveApr,
      },
      inventory: {
        value: params.inventoryValue,
        pledgeRatio: params.pledgeRatio,
        volatility: params.inventoryVolatility,
        effectiveApr: metrics.invEffectiveApr,
      },
      order: {
        amount: params.orderAmount,
        ownCapitalRatio: params.ownCapitalRatio,
        effectiveApr: metrics.orderEffectiveApr,
      },
      cashFlow: {
        cccBefore: metrics.cccBefore,
        cccAfter: metrics.cccAfter,
        workingCapitalReleased: metrics.workingCapitalReleased,
      },
      stress: {
        ...params.stress,
        stressedPdPct: metrics.stressedPdPct,
        stressedLgdPct: metrics.stressedLgdPct,
        stressedEl: metrics.stressedEl,
      },
    };
  };

  const handleCopyCode = async () => {
    if (!runnablePythonCode) return;
    try {
      await navigator.clipboard.writeText(runnablePythonCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = runnablePythonCode;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    }
  };

  const runPythonCode = async () => {
    setPyLoading(true);
    setPyError(null);
    setPyRuntime(null);
    try {
      // 优先使用项目内 Node 服务端的真实 Python；
      // 静态部署环境下自动回退到浏览器内置 Python（Pyodide），保证部署后仍可运行。
      const { result, runtime } = await runSolver(currentSolverPayload, pythonSourceTemplate);
      setPythonResult(result as PythonSolverResult);
      setPyRuntime(runtime);
    } catch (err: unknown) {
      setPyError(err instanceof Error ? err.message : 'Python 引擎调用异常');
    } finally {
      setPyLoading(false);
    }
  };

  const runAiDiagnosis = async () => {
    const apiKey = getStoredKey(confirmedModel);
    if (!apiKey) {
      setAiError('未配置 API-Key，请点击右上角齿轮进入「大模型设置」输入并确认后再调用。');
      setShowModelSettings(true);
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const data = await diagnoseWithBrowserDirect({
        model: confirmedModel,
        apiKey,
        labSnapshot: buildLabSnapshot(),
        pythonResult,
        focusPrompt,
      });
      setAiDiagnosis(data as AiDiagnosisResult);
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'AI 风险诊断请求失败');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSendQuestion = async (overrideQuestion?: string) => {
    const q = (overrideQuestion ?? chatInput).trim();
    if (!q || chatLoading) return;

    const apiKey = getStoredKey(confirmedModel);
    if (!apiKey) {
      setChatError('未配置 API-Key，请点击齿轮进入「大模型设置」输入并确认后再提问。');
      setShowModelSettings(true);
      return;
    }

    const nextUserMsg: ChatMessage = { role: 'user', content: q };
    const updatedHistory = [...chatHistory, nextUserMsg];
    setChatHistory(updatedHistory);
    if (!overrideQuestion) setChatInput('');
    setChatLoading(true);
    setChatError(null);

    try {
      const data = await chatWithBrowserDirect({
        model: confirmedModel,
        apiKey,
        question: q,
        history: chatHistory,
        labSnapshot: buildLabSnapshot(),
        pythonResult,
      });
      setChatHistory([
        ...updatedHistory,
        {
          role: 'assistant',
          content: data.reply,
          modelLabel: data.modelLabel,
        },
      ]);
    } catch (err: unknown) {
      setChatError(err instanceof Error ? err.message : '大模型问答请求失败');
    } finally {
      setChatLoading(false);
    }
  };

  const activeModelLabel = getModelMeta(confirmedModel).label;
  const confirmedHasKey = hasApiKey(confirmedModel);

  // 大模型设置弹窗：当前草稿模型与对应 API-Key
  const draftMeta = getModelMeta(draftModel);
  const draftKey = apiKeys[draftModel] ?? '';

  const openModelSettings = () => {
    setDraftModel(confirmedModel);
    setShowKey(false);
    setShowModelSettings(true);
  };

  // 确认大模型：将 API-Key 写入当前浏览器会话（sessionStorage）并切换模型
  const handleConfirmModel = () => {
    const key = draftKey.trim();
    if (!key) return;
    saveStoredKey(draftModel, key);
    saveConfirmedModel(draftModel);
    setConfirmedModel(draftModel);
    setApiKeys(loadStoredKeys());
    setShowModelSettings(false);
    setShowKey(false);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Python 3.11 Numerical Solver & Output Window */}
        <section className="xl:col-span-7 bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E8EDF3]">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">
                Python 数值优化与蒙特卡洛仿真引擎
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                内置可移植求解脚本（项目内直接运行，也可一键复制至外部 Python 环境运行出图）
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSource((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#334155] bg-[#F1F5F9] rounded-lg hover:bg-[#E2E8F0] transition-colors whitespace-nowrap"
              >
                <Code2 className="w-3.5 h-3.5" />
                {showSource ? '收起代码' : '展开代码'}
              </button>
              <button
                type="button"
                onClick={handleCopyCode}
                disabled={!runnablePythonCode}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1B4D5C] bg-[#1B4D5C]/8 rounded-lg hover:bg-[#1B4D5C]/15 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#0D9488]" />
                    已复制代码
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    复制代码
                  </>
                )}
              </button>
              <button
                type="button"
                disabled={pyLoading}
                onClick={runPythonCode}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#1B4D5C] rounded-lg hover:bg-[#143B47] disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" />
                {pyLoading ? '运行中...' : '运行代码'}
              </button>
            </div>
          </div>

          {showSource && (
            <div className="rounded-lg overflow-hidden border border-[#1E293B]">
              <div className="bg-[#1E293B] px-3.5 py-2 flex items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
                <span className="font-mono-num">
                  scf_solver.py · 已同步当前实验参数 ·{' '}
                  {runnablePythonCode ? runnablePythonCode.split('\n').length : 0} 行
                </span>
                <span className="whitespace-nowrap">
                  图标题/图例/坐标轴均为英文 · 支持独立运行
                </span>
              </div>
              <div className="bg-[#0F172A] text-[#E2E8F0] p-4 overflow-auto max-h-[420px] text-[11px] font-mono-num leading-relaxed">
                <pre>{runnablePythonCode || 'Python 源码加载中...'}</pre>
              </div>
            </div>
          )}

          {pyError && (
            <div className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626]">
              {pyError}
            </div>
          )}

          {/* Dedicated Output Window */}
          <div className="border border-[#E2E6EE] rounded-xl overflow-hidden">
            <div className="bg-[#F8FAFC] px-4 py-2.5 border-b border-[#E2E6EE] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
                <Terminal className="w-3.5 h-3.5 text-[#1B4D5C]" />
                <span>输出窗口</span>
                {pyRuntime && (
                  <span className="font-normal text-[10px] text-[#64748B] bg-[#F1F5F9] border border-[#E2E8F0] rounded px-1.5 py-0.5">
                    {pyRuntime === 'browser'
                      ? '浏览器内置 Python (Pyodide)'
                      : '项目内 Python 服务端'}
                  </span>
                )}
              </div>
              {pythonResult && (
                <div className="flex items-center gap-1 p-0.5 bg-[#E2E8F0]/60 rounded-md">
                  {(
                    [
                      { id: 'all', label: '全部输出' },
                      { id: 'figures', label: '图表 (EN)' },
                      { id: 'table', label: '数据表' },
                      { id: 'console', label: '终端日志' },
                    ] as { id: OutputTab; label: string }[]
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setOutputTab(tab.id)}
                      className={`px-2.5 py-1 text-[11px] rounded transition-colors ${
                        outputTab === tab.id
                          ? 'bg-white text-[#0F172A] font-medium shadow-xs'
                          : 'text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {!pythonResult && !pyLoading && (
              <div className="py-12 px-4 text-center space-y-3 bg-white">
                <p className="text-xs text-[#64748B]">
                  点击上方「运行代码」，输出窗口将展示英文标注的量化图表、核心指标数据表及终端运行日志。
                </p>
                <button
                  type="button"
                  onClick={runPythonCode}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1B4D5C] rounded-lg hover:bg-[#143B47]"
                >
                  <Play className="w-3.5 h-3.5" /> 运行代码
                </button>
              </div>
            )}

            {pyLoading && (
              <div className="py-12 text-center space-y-1.5 text-xs text-[#64748B] bg-white">
                <div>正在执行 Python 数值优化与蒙特卡洛仿真...</div>
                <div className="text-[11px] text-[#94A3B8]">
                  静态部署下首次运行需加载浏览器内置 Python 运行时（约 10MB），请稍候
                </div>
              </div>
            )}

            {pythonResult && !pyLoading && (
              <div className="p-5 bg-white space-y-6">
                {(outputTab === 'all' || outputTab === 'figures') && (
                  <div className="space-y-5">
                    <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E8EDF3] space-y-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-xs font-semibold text-[#0F172A]">
                          Figure 1: Optimal Financing Mix Allocation (10k CNY)
                        </h3>
                        <span className="text-[11px] font-mono-num text-[#64748B]">
                          Blended EAPR: {pythonResult.costMetrics.blendedEapr}%
                        </span>
                      </div>
                      <DonutSliceChart
                        slices={[
                          {
                            label: 'AR Factoring',
                            value: pythonResult.optimalAllocation.receivable,
                            color: '#1B4D5C',
                            sublabel: `EAPR ${pythonResult.costMetrics.receivableEapr}%`,
                          },
                          {
                            label: 'Inventory Pledge',
                            value: pythonResult.optimalAllocation.inventory,
                            color: '#0D9488',
                            sublabel: `EAPR ${pythonResult.costMetrics.inventoryEapr}%`,
                          },
                          {
                            label: 'Order Prepayment',
                            value: pythonResult.optimalAllocation.order,
                            color: '#2B6CB0',
                            sublabel: `EAPR ${pythonResult.costMetrics.orderEapr}%`,
                          },
                        ]}
                        centerLabel="Total Principal"
                        centerValue={`${pythonResult.optimalAllocation.totalFinanced}`}
                        unit=" (10k)"
                        size={160}
                      />
                    </div>

                    {pythonResult.frontierCurve && pythonResult.frontierCurve.length > 0 && (
                      <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E8EDF3] space-y-2">
                        <h3 className="text-xs font-semibold text-[#0F172A]">
                          Figure 2: Risk-Cost Frontier vs. Composite Credit Score
                        </h3>
                        <LineCurveChart
                          series={[
                            {
                              name: 'Expected Loss (10k CNY)',
                              color: '#DC2626',
                              points: pythonResult.frontierCurve.map((pt) => ({
                                x: pt.creditScore,
                                y: pt.expectedLoss,
                              })),
                              fillArea: true,
                            },
                            {
                              name: 'Blended EAPR (%)',
                              color: '#1B4D5C',
                              points: pythonResult.frontierCurve.map((pt) => ({
                                x: pt.creditScore,
                                y: pt.blendedEapr,
                              })),
                              dashed: true,
                            },
                          ]}
                          xLabels={pythonResult.frontierCurve.map((pt) => `${pt.creditScore}`)}
                          xLabelTitle="Composite Credit Score (Points)"
                          yLabelTitle="Loss (10k CNY) / Rate (%)"
                          height={200}
                        />
                      </div>
                    )}

                    <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E8EDF3] space-y-2.5">
                      <h3 className="text-xs font-semibold text-[#0F172A]">
                        Figure 3: Monte Carlo Default Loss Distribution (N=2,000 Paths)
                      </h3>
                      <StackedSliceBar
                        segments={pythonResult.lossDistributionBuckets.map((b, i) => ({
                          label: `Loss ${b.label} (10k)`,
                          value: b.pct,
                          color: ['#0D9488', '#2B6CB0', '#D97706', '#DC2626', '#7F1D1D'][i % 5],
                        }))}
                        unit="%"
                      />
                    </div>
                  </div>
                )}

                {(outputTab === 'all' || outputTab === 'table') && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-[#0F172A]">
                      量化求解结果数据表（Table Output）
                    </h3>
                    <div className="overflow-x-auto border border-[#E8EDF3] rounded-lg">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-[#F8FAFC] border-b border-[#E8EDF3] text-[#64748B] text-left">
                            <th className="py-2 px-3 font-medium">指标名称</th>
                            <th className="py-2 px-3 font-medium">Indicator (EN)</th>
                            <th className="py-2 px-3 font-medium text-right">求解数值</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F5F9]">
                          <tr>
                            <td className="py-2 px-3 text-[#0F172A]">最优组合融资总额</td>
                            <td className="py-2 px-3 text-[#64748B] font-mono-num">Total Financed</td>
                            <td className="py-2 px-3 text-right font-mono-num font-semibold text-[#1B4D5C]">
                              {pythonResult.optimalAllocation.totalFinanced} 万元
                            </td>
                          </tr>
                          <tr>
                            <td className="py-2 px-3 text-[#0F172A]">加权有效年化利率</td>
                            <td className="py-2 px-3 text-[#64748B] font-mono-num">Blended EAPR</td>
                            <td className="py-2 px-3 text-right font-mono-num font-semibold">
                              {pythonResult.costMetrics.blendedEapr}%
                            </td>
                          </tr>
                          <tr>
                            <td className="py-2 px-3 text-[#0F172A]">压力后年化违约概率</td>
                            <td className="py-2 px-3 text-[#64748B] font-mono-num">Stressed PD</td>
                            <td className="py-2 px-3 text-right font-mono-num">
                              {pythonResult.riskMetrics.stressedPdPct}%
                            </td>
                          </tr>
                          <tr>
                            <td className="py-2 px-3 text-[#0F172A]">蒙特卡洛预期损失</td>
                            <td className="py-2 px-3 text-[#64748B] font-mono-num">Expected Loss (EL)</td>
                            <td className="py-2 px-3 text-right font-mono-num">
                              {pythonResult.riskMetrics.expectedLoss} 万元
                            </td>
                          </tr>
                          <tr>
                            <td className="py-2 px-3 text-[#0F172A]">95% / 99% 在险价值</td>
                            <td className="py-2 px-3 text-[#64748B] font-mono-num">VaR 95% / VaR 99%</td>
                            <td className="py-2 px-3 text-right font-mono-num text-[#DC2626]">
                              {pythonResult.riskMetrics.var95} / {pythonResult.riskMetrics.var99} 万元
                            </td>
                          </tr>
                          <tr>
                            <td className="py-2 px-3 text-[#0F172A]">风险调整资本收益率</td>
                            <td className="py-2 px-3 text-[#64748B] font-mono-num">RAROC</td>
                            <td className="py-2 px-3 text-right font-mono-num font-semibold text-[#0D9488]">
                              {pythonResult.riskMetrics.rarocPct}%
                            </td>
                          </tr>
                          <tr>
                            <td className="py-2 px-3 text-[#0F172A]">边际敏感度 (信用分 / 波动率)</td>
                            <td className="py-2 px-3 text-[#64748B] font-mono-num">dEL/dScore · dEL/dVol</td>
                            <td className="py-2 px-3 text-right font-mono-num">
                              {pythonResult.sensitivities.dElPerCreditPoint} 万/分 · +{pythonResult.sensitivities.dElPerVolatilityPct} 万/%
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {(outputTab === 'all' || outputTab === 'console') && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-[#0F172A]">
                      终端标准输出（Console Output）
                    </h3>
                    <div className="bg-[#0F172A] text-[#CBD5E1] rounded-lg p-3.5 overflow-x-auto text-[11px] font-mono-num leading-relaxed">
                      <pre>
                        {pythonResult.consoleOutput ||
                          `python3 scf_solver.py -> Total Financed: ${pythonResult.optimalAllocation.totalFinanced}, Blended EAPR: ${pythonResult.costMetrics.blendedEapr}%`}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Right: AI Risk Diagnosis + Model Gear Settings + Interactive Q&A Dialogue */}
        <section className="xl:col-span-5 bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-5">
          {/* Header with Gear Icon on Far Right */}
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E8EDF3]">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[#0F172A]">
                AI 智能风控诊断与结构优化顾问
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                当前模型：{activeModelLabel} · 浏览器直连调用
                {confirmedHasKey ? (
                  <span className="ml-1 text-[#0D9488]">· API-Key 已就绪</span>
                ) : (
                  <span className="ml-1 text-[#D97706]">· 未配置 API-Key（禁止调用）</span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={aiLoading || !confirmedHasKey}
                onClick={runAiDiagnosis}
                title={
                  confirmedHasKey ? '生成 AI 诊断' : '请先在大模型设置中配置 API-Key'
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1B4D5C] rounded-lg hover:bg-[#143B47] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {aiLoading ? '诊断中...' : '生成 AI 诊断'}
              </button>
              <button
                type="button"
                onClick={openModelSettings}
                title="大模型设置"
                aria-label="大模型设置"
                className={`p-2 rounded-lg border transition-colors ${
                  showModelSettings
                    ? 'bg-[#1B4D5C] text-white border-[#1B4D5C]'
                    : 'bg-[#F8FAFC] text-[#475569] border-[#DCE3EC] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
                }`}
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 大模型设置（浏览器直连调用）模态弹窗 */}
          {showModelSettings && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]"
              onClick={() => setShowModelSettings(false)}
            >
              <div
                className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-[#E2E6EE] overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header */}
                <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-b border-[#E8EDF3]">
                  <div className="flex items-center gap-2">
                    <Settings className="w-4 h-4 text-[#1B4D5C]" />
                    <h3 className="text-sm font-semibold text-[#0F172A]">
                      大模型设置（浏览器直连调用）
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowModelSettings(false)}
                    aria-label="关闭设置"
                    className="text-[#64748B] hover:text-[#0F172A] transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Body */}
                <div className="px-5 py-4 space-y-4">
                  {/* Step 1: 手工输入 API-Key */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-[#0F172A]">
                      1. 手工输入 API-Key（必填，未配置前禁止调用）
                    </div>
                    <div className="relative">
                      <input
                        type={showKey ? 'text' : 'password'}
                        value={draftKey}
                        onChange={(e) =>
                          setApiKeys((prev) => ({ ...prev, [draftModel]: e.target.value }))
                        }
                        placeholder={draftMeta.keyPlaceholder}
                        autoComplete="off"
                        spellCheck={false}
                        className="w-full text-xs bg-[#F8FAFC] border border-[#DCE3EC] rounded-lg px-3 py-2.5 pr-10 text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1B4D5C] focus:ring-2 focus:ring-[#1B4D5C]/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowKey((v) => !v)}
                        aria-label={showKey ? '隐藏密钥' : '显示密钥'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A]"
                      >
                        {showKey ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Step 2: 选择大模型 */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-[#0F172A]">2. 选择大模型</div>
                    <div className="grid grid-cols-1 gap-2">
                      {AI_MODELS.map((m) => {
                        const isSelected = draftModel === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setDraftModel(m.id)}
                            className={`relative p-3 rounded-lg border text-left transition-colors ${
                              isSelected
                                ? 'bg-[#ECFDF5] border-[#10B981] ring-1 ring-[#10B981]/20'
                                : 'bg-white border-[#E2E8F0] hover:border-[#CBD5E1]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div
                                  className={`text-xs font-semibold ${
                                    isSelected ? 'text-[#065F46]' : 'text-[#0F172A]'
                                  }`}
                                >
                                  {m.label}
                                </div>
                                <div className="text-[11px] text-[#64748B] mt-0.5 font-mono-num truncate">
                                  {m.displayModelId} · {m.endpoint}
                                </div>
                              </div>
                              {isSelected && (
                                <Check className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 安全提示 */}
                  <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <p className="text-[11px] text-[#64748B] leading-relaxed">
                      <span className="font-medium text-[#475569]">安全提示：</span>
                      API-Key 仅保存于当前浏览器会话（sessionStorage），由浏览器直接向所选模型官方接口发起 HTTPS 请求，不会经过或存储于第三方服务器。
                    </p>
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-t border-[#E8EDF3] bg-[#FAFBFC]">
                  <button
                    type="button"
                    onClick={() => setShowModelSettings(false)}
                    className="px-4 py-2 text-xs font-medium text-[#475569] bg-white border border-[#DCE3EC] rounded-lg hover:bg-[#F1F5F9] transition-colors"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    disabled={!draftKey.trim()}
                    onClick={handleConfirmModel}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#10B981] rounded-lg hover:bg-[#059669] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    3. 确认大模型
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Diagnosis Focus Selection */}
          <div className="space-y-2.5">
            <div className="text-xs font-medium text-[#334155]">诊断聚焦方向</div>
            <div className="flex flex-wrap gap-2">
              {FOCUS_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setFocusPrompt(preset)}
                  className={`text-left text-[11px] px-2.5 py-1.5 rounded-md border transition-colors ${
                    focusPrompt === preset
                      ? 'bg-[#1B4D5C]/8 border-[#1B4D5C] text-[#1B4D5C] font-medium'
                      : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#475569] hover:bg-[#F1F5F9]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <textarea
              value={focusPrompt}
              onChange={(e) => setFocusPrompt(e.target.value)}
              rows={2}
              placeholder="输入自定义风控审查重点..."
              className="w-full text-xs bg-[#F8FAFC] border border-[#DCE3EC] rounded-lg px-3 py-2 text-[#0F172A] focus:outline-none focus:border-[#1B4D5C]"
            />
          </div>

          {aiError && (
            <div className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626]">
              {aiError}
            </div>
          )}

          {!aiDiagnosis && !aiLoading && (
            <div className="py-7 text-center space-y-2.5 bg-[#F8FAFC] rounded-lg border border-dashed border-[#CBD5E1]">
              <p className="text-xs text-[#475569] px-4">
                建议先点击左侧「运行代码」获取定量指标，再点击上方「生成 AI 诊断」。
              </p>
            </div>
          )}

          {aiDiagnosis && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0F172A]">总体风险研判</span>
                  <span
                    className={`text-xs font-semibold ${
                      aiDiagnosis.riskLevel.includes('高')
                        ? 'text-[#DC2626]'
                        : aiDiagnosis.riskLevel.includes('中')
                        ? 'text-[#D97706]'
                        : 'text-[#0D9488]'
                    }`}
                  >
                    {aiDiagnosis.riskLevel}
                  </span>
                </div>
                <p className="text-xs text-[#334155] leading-relaxed">
                  {aiDiagnosis.executiveSummary}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[#0F172A] mb-2">
                  异常指标识别与风控诊断
                </h3>
                <div className="divide-y divide-[#EEF2F6] border border-[#E8EDF3] rounded-lg">
                  {aiDiagnosis.anomalies.map((item, idx) => (
                    <div key={idx} className="p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-[#0F172A]">{item.title}</span>
                        <span className="font-mono-num text-[#475569]">
                          {item.metric} ·{' '}
                          <span
                            className={
                              item.severity === '预警'
                                ? 'text-[#DC2626] font-semibold'
                                : item.severity === '关注'
                                ? 'text-[#D97706] font-semibold'
                                : 'text-[#0D9488]'
                            }
                          >
                            {item.severity}
                          </span>
                        </span>
                      </div>
                      <p className="text-[#475569] leading-relaxed">{item.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3] space-y-1.5 text-xs">
                <div className="font-semibold text-[#0F172A]">风险传导机理解析</div>
                <p className="text-[#334155] leading-relaxed">
                  {aiDiagnosis.transmissionAnalysis}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[#0F172A] mb-2">
                  可执行风控缓释与优化建议
                </h3>
                <div className="space-y-2">
                  {aiDiagnosis.optimizationActions.map((act, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg border border-[#E8EDF3] flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="font-medium text-[#0F172A]">{act.action}</div>
                        <div className="text-[#475569]">预期效果：{act.expectedImpact}</div>
                      </div>
                      <span className="text-[11px] font-medium text-[#1B4D5C] shrink-0">
                        {act.priority}优先级
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Interactive AI Q&A Dialogue Panel */}
          <div className="pt-4 border-t border-[#E8EDF3] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                <MessageSquare className="w-3.5 h-3.5 text-[#1B4D5C]" />
                <span>大模型问答对话框</span>
              </div>
              <span className="text-[11px] text-[#64748B]">{activeModelLabel}</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSendQuestion(q)}
                  className="text-[11px] px-2.5 py-1 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors text-left"
                >
                  {q}
                </button>
              ))}
            </div>

            {chatHistory.length > 0 && (
              <div className="max-h-60 overflow-y-auto space-y-2.5 p-3 rounded-lg bg-[#F8FAFC] border border-[#E8EDF3]">
                {chatHistory.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`text-xs leading-relaxed p-2.5 rounded-lg ${
                      msg.role === 'user'
                        ? 'bg-[#1B4D5C] text-white ml-6'
                        : 'bg-white border border-[#E2E8F0] text-[#1E293B] mr-4'
                    }`}
                  >
                    <div className="text-[10px] opacity-75 mb-0.5">
                      {msg.role === 'user' ? '我的提问' : msg.modelLabel || activeModelLabel}
                    </div>
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                  </div>
                ))}
                {chatLoading && (
                  <div className="text-xs text-[#64748B] px-2">正在思考并结合当前参数解答...</div>
                )}
              </div>
            )}

            {chatError && (
              <div className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626]">
                {chatError}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendQuestion();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="结合当前实验参数向大模型提问..."
                className="flex-1 text-xs bg-[#F8FAFC] border border-[#DCE3EC] rounded-lg px-3 py-2 text-[#0F172A] focus:outline-none focus:border-[#1B4D5C]"
              />
              <button
                type="submit"
                disabled={chatLoading || !chatInput.trim() || !confirmedHasKey}
                title={
                  confirmedHasKey ? '发送问题' : '请先在大模型设置中配置 API-Key'
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1B4D5C] rounded-lg hover:bg-[#143B47] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" /> 发送
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
};
