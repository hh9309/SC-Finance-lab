import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_LAB_PARAMS, INDUSTRY_CASES } from '../data/cases';
import {
  AiDiagnosisResult,
  ComputedLabMetrics,
  LabStateParams,
  ModuleId,
  PythonSolverResult,
  SavedSchemeSnapshot,
} from '../types/lab';
import { computeLabMetrics } from '../utils/financeEngine';

interface LabContextValue {
  activeModule: ModuleId;
  setActiveModule: (id: ModuleId) => void;
  visitedModules: Set<ModuleId>;
  params: LabStateParams;
  updateParams: (patch: Partial<LabStateParams>) => void;
  loadCasePreset: (caseId: string) => void;
  resetLab: () => void;
  metrics: ComputedLabMetrics;
  pythonResult: PythonSolverResult | null;
  setPythonResult: (res: PythonSolverResult | null) => void;
  aiDiagnosis: AiDiagnosisResult | null;
  setAiDiagnosis: (res: AiDiagnosisResult | null) => void;
  savedSchemes: SavedSchemeSnapshot[];
  saveCurrentScheme: (customName?: string) => void;
  seedSampleSchemes: () => void;
  removeScheme: (id: string) => void;
}

const STORAGE_KEY_SCHEMES = 'scf_lab_saved_schemes_v1';

const LabContext = createContext<LabContextValue | null>(null);

function isValidSavedScheme(item: unknown): item is SavedSchemeSnapshot {
  if (!item || typeof item !== 'object') return false;
  const s = item as Partial<SavedSchemeSnapshot>;
  return Boolean(
    typeof s.id === 'string' &&
      typeof s.name === 'string' &&
      s.params &&
      typeof s.params.receivableAmount === 'number' &&
      s.metrics &&
      typeof s.metrics.approvedCreditLimit === 'number' &&
      typeof s.metrics.blendedApr === 'number'
  );
}

export const LabProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeModule, setActiveModuleState] = useState<ModuleId>('01');
  const [visitedModules, setVisitedModules] = useState<Set<ModuleId>>(new Set(['01']));
  const [params, setParams] = useState<LabStateParams>(DEFAULT_LAB_PARAMS);
  const [pythonResult, setPythonResult] = useState<PythonSolverResult | null>(null);
  const [aiDiagnosis, setAiDiagnosis] = useState<AiDiagnosisResult | null>(null);
  const [savedSchemes, setSavedSchemes] = useState<SavedSchemeSnapshot[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SCHEMES);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter(isValidSavedScheme).slice(0, 4);
        }
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SCHEMES, JSON.stringify(savedSchemes));
    } catch {
      // ignore storage errors
    }
  }, [savedSchemes]);

  const setActiveModule = (id: ModuleId) => {
    setActiveModuleState(id);
    setVisitedModules((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const updateParams = (patch: Partial<LabStateParams>) => {
    setParams((prev) => ({
      ...prev,
      ...patch,
      creditDimensions: patch.creditDimensions
        ? { ...prev.creditDimensions, ...patch.creditDimensions }
        : prev.creditDimensions,
      stress: patch.stress ? { ...prev.stress, ...patch.stress } : prev.stress,
    }));
  };

  const loadCasePreset = (caseId: string) => {
    const found = INDUSTRY_CASES.find((c) => c.id === caseId);
    if (!found) return;
    setParams({
      ...DEFAULT_LAB_PARAMS,
      ...found.presetParams,
      activeCaseId: found.id,
      creditDimensions: found.presetParams.creditDimensions
        ? { ...DEFAULT_LAB_PARAMS.creditDimensions, ...found.presetParams.creditDimensions }
        : DEFAULT_LAB_PARAMS.creditDimensions,
      stress: found.presetParams.stress
        ? { ...DEFAULT_LAB_PARAMS.stress, ...found.presetParams.stress }
        : DEFAULT_LAB_PARAMS.stress,
    });
    setPythonResult(null);
    setAiDiagnosis(null);
  };

  const resetLab = () => {
    setParams(DEFAULT_LAB_PARAMS);
    setPythonResult(null);
    setAiDiagnosis(null);
  };

  const metrics = useMemo(() => computeLabMetrics(params), [params]);

  const saveCurrentScheme = (customName?: string) => {
    const activeCase = INDUSTRY_CASES.find((c) => c.id === params.activeCaseId);
    const existingNames = new Set(savedSchemes.map((s) => s.name));
    let autoName = '融资实验方案 A';
    for (let i = 0; i < 26; i++) {
      const candidate = `融资实验方案 ${String.fromCharCode(65 + i)}`;
      if (!existingNames.has(candidate)) {
        autoName = candidate;
        break;
      }
    }
    const newSnapshot: SavedSchemeSnapshot = {
      id: `scheme_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: customName?.trim() || autoName,
      createdAt: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
      caseTitle: activeCase ? activeCase.industry : '自定义场景',
      params: JSON.parse(JSON.stringify(params)) as LabStateParams,
      metrics: { ...metrics },
    };
    setSavedSchemes((prev) => [newSnapshot, ...prev].slice(0, 4));
  };

  const seedSampleSchemes = () => {
    const activeCase = INDUSTRY_CASES.find((c) => c.id === params.activeCaseId);
    const caseLabel = activeCase ? activeCase.industry : '当前场景';
    const nowTime = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });

    const schemeAParams: LabStateParams = {
      ...params,
      structureMode: 'receivable',
      confirmRatio: Math.min(98, params.confirmRatio + 4),
      arAdvanceRatio: Math.max(70, params.arAdvanceRatio - 6),
      pledgeRatio: Math.max(45, params.pledgeRatio - 10),
      receivableRate: Math.max(3.4, Number((params.receivableRate - 0.35).toFixed(2))),
      marginDepositRatio: Math.min(40, params.marginDepositRatio + 6),
    };

    const schemeBParams: LabStateParams = {
      ...params,
      structureMode: 'hybrid',
      targetTurnImprovementPct: Math.min(65, params.targetTurnImprovementPct + 10),
    };

    const schemeCParams: LabStateParams = {
      ...params,
      structureMode: 'inventory',
      arAdvanceRatio: Math.min(94, params.arAdvanceRatio + 6),
      pledgeRatio: Math.min(80, params.pledgeRatio + 14),
      ownCapitalRatio: Math.max(12, params.ownCapitalRatio - 8),
      inventoryValue: Math.round(params.inventoryValue * 1.25),
      orderAmount: Math.round(params.orderAmount * 1.2),
      stress: {
        ...params.stress,
        collateralPriceDropPct: Math.min(40, params.stress.collateralPriceDropPct + 6),
      },
    };

    const samples: SavedSchemeSnapshot[] = [
      {
        id: `sample_a_${Date.now()}`,
        name: '方案 A · 低成本保理优先',
        createdAt: nowTime,
        caseTitle: caseLabel,
        params: schemeAParams,
        metrics: computeLabMetrics(schemeAParams),
      },
      {
        id: `sample_b_${Date.now() + 1}`,
        name: '方案 B · 三流均衡协同',
        createdAt: nowTime,
        caseTitle: caseLabel,
        params: schemeBParams,
        metrics: computeLabMetrics(schemeBParams),
      },
      {
        id: `sample_c_${Date.now() + 2}`,
        name: '方案 C · 高杠杆扩容配置',
        createdAt: nowTime,
        caseTitle: caseLabel,
        params: schemeCParams,
        metrics: computeLabMetrics(schemeCParams),
      },
    ];

    setSavedSchemes(samples);
  };

  const removeScheme = (id: string) => {
    setSavedSchemes((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <LabContext.Provider
      value={{
        activeModule,
        setActiveModule,
        visitedModules,
        params,
        updateParams,
        loadCasePreset,
        resetLab,
        metrics,
        pythonResult,
        setPythonResult,
        aiDiagnosis,
        setAiDiagnosis,
        savedSchemes,
        saveCurrentScheme,
        seedSampleSchemes,
        removeScheme,
      }}
    >
      {children}
    </LabContext.Provider>
  );
};

export function useLab(): LabContextValue {
  const ctx = useContext(LabContext);
  if (!ctx) throw new Error('useLab 必须在 LabProvider 内部使用');
  return ctx;
}
