export type ModuleId =
  | '01'
  | '02'
  | '03'
  | '04'
  | '05'
  | '06'
  | '07'
  | '08'
  | '09'
  | '10'
  | '11'
  | '12';

export interface ModuleNavItem {
  id: ModuleId;
  shortTitle: string;
  fullTitle: string;
  subtitle: string;
  group: '基础认知与结构' | '三大融资产品' | '信用、成本与风控' | '智能求解与评估' | '知识导引';
}

export type StructureMode = 'receivable' | 'inventory' | 'prepayment' | 'hybrid';

export type RecourseType = 'with_recourse' | 'non_recourse';

export type CustodyMode = 'static' | 'dynamic_pool' | 'standard_receipt';

export interface IndustryCase {
  id: string;
  industry: string;
  title: string;
  coreEnterprise: string;
  coreRating: 'AAA' | 'AA+' | 'AA';
  financingEntity: string;
  productFocus: string;
  summary: string;
  painPoints: {
    label: string;
    share: number;
    description: string;
  }[];
  topologyHighlight: string;
  keyMetrics: {
    receivableDays: number;
    inventoryTurnDays: number;
    grossMarginPct: number;
    defaultBenchmarkPct: number;
  };
  presetParams: Partial<LabStateParams>;
}

export interface CreditDimensionScores {
  operatingHealth: number; // 0-100
  solvencyLiquidity: number; // 0-100
  tradeFulfillment: number; // 0-100
  coreEnterpriseTransfer: number; // 0-100
  collateralCoverage: number; // 0-100
}

export interface StressScenario {
  buyerOverdueShockPct: number; // 0-40%
  orderCancelPct: number; // 0-50%
  collateralPriceDropPct: number; // 0-45%
  coreRatingDowngradeSteps: number; // 0-3
  rateHikeBps: number; // 0-300 bps
}

export interface LabStateParams {
  activeCaseId: string;
  // 01 Algebraic Model Weights
  infoTransparency: number; // 0-100
  logisticsControl: number; // 0-100
  coreCreditStrength: number; // 0-100
  baseRatePct: number; // e.g., 3.45%
  termDays: number; // 30-360

  // 03 Structure Designer
  structureMode: StructureMode;
  showCapitalFlow: boolean;
  showLogisticsFlow: boolean;
  showInfoFlow: boolean;
  showCreditChain: boolean;

  // 04 Receivables & Factoring
  receivableAmount: number; // 万元
  receivableTermDays: number; // 天
  confirmRatio: number; // % 确权比例
  arAdvanceRatio: number; // % 融资比例
  receivableRate: number; // % 年化利率
  factoringFeeRate: number; // % 保理手续费率
  recourseType: RecourseType;

  // 05 Inventory Pledge
  inventoryValue: number; // 万元
  custodyMode: CustodyMode;
  pledgeRatio: number; // % 质押率
  inventoryVolatility: number; // % 价格波动率
  inventoryRate: number; // % 融资利率
  warningLinePct: number; // % 警戒线 (e.g., 130%)
  liquidationLinePct: number; // % 平仓线 (e.g., 115%)

  // 06 Order & Prepayment
  orderAmount: number; // 万元
  ownCapitalRatio: number; // % 自有资金比例
  productionCycleDays: number; // 天
  marginDepositRatio: number; // % 保证金比例
  orderRate: number; // % 订单融资利率
  repurchaseCoveragePct: number; // % 核心企业回购担保比例

  // 07 Credit Evaluation
  creditDimensions: CreditDimensionScores;

  // 08 Cost & Cash Flow
  dsoDays: number;
  dioDays: number;
  dpoDays: number;
  taxShieldRatePct: number;
  targetTurnImprovementPct: number;

  // 09 Stress Testing
  stress: StressScenario;
}

export interface ComputedLabMetrics {
  compositeCreditScore: number;
  creditGrade: 'AAA' | 'AA' | 'A' | 'BBB' | 'BB';
  creditMultiplier: number;
  approvedCreditLimit: number;
  arNetFinancing: number;
  arFeeCost: number;
  arInterestCost: number;
  arEffectiveApr: number;
  invMaxLoan: number;
  invSafetyCushion: number;
  invEffectiveApr: number;
  orderFundingGap: number;
  orderBankFinancing: number;
  orderEffectiveApr: number;
  totalFinancingAvailable: number;
  blendedApr: number;
  cccBefore: number;
  cccAfter: number;
  workingCapitalReleased: number;
  baselinePdPct: number;
  baselineLgdPct: number;
  baselineEl: number;
  stressedPdPct: number;
  stressedLgdPct: number;
  stressedEl: number;
  capitalAdequacyBufferPct: number;
}

export interface PythonSolverResult {
  engine: string;
  simulations: number;
  optimalAllocation: {
    receivable: number;
    inventory: number;
    order: number;
    totalFinanced: number;
    creditCeiling: number;
  };
  costMetrics: {
    blendedEapr: number;
    receivableEapr: number;
    inventoryEapr: number;
    orderEapr: number;
    annualInterestSaving: number;
  };
  riskMetrics: {
    baselinePdPct: number;
    stressedPdPct: number;
    expectedLoss: number;
    var95: number;
    var99: number;
    expectedShortfall95: number;
    rarocPct: number;
  };
  sensitivities: {
    dElPerCreditPoint: number;
    dElPerVolatilityPct: number;
    dEaprPerDayTerm: number;
  };
  cashFlow: {
    cccBeforeDays: number;
    cccAfterDays: number;
    cccReductionDays: number;
    workingCapitalReleased: number;
  };
  lossDistributionBuckets: {
    label: string;
    count: number;
    pct: number;
  }[];
  frontierCurve?: {
    creditScore: number;
    expectedLoss: number;
    blendedEapr: number;
  }[];
  consoleOutput?: string;
}

export interface AiDiagnosisResult {
  riskLevel: string;
  executiveSummary: string;
  anomalies: {
    title: string;
    metric: string;
    severity: string;
    explanation: string;
  }[];
  transmissionAnalysis: string;
  optimizationActions: {
    action: string;
    expectedImpact: string;
    priority: string;
  }[];
  focusReply: string;
}

export interface SavedSchemeSnapshot {
  id: string;
  name: string;
  createdAt: string;
  caseTitle: string;
  params: LabStateParams;
  metrics: ComputedLabMetrics;
}
