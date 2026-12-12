import { ComputedLabMetrics, LabStateParams } from '../types/lab';

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function computeLabMetrics(p: LabStateParams): ComputedLabMetrics {
  // 1. Five-dimension credit evaluation weighted score
  const weights = {
    operatingHealth: 0.2,
    solvencyLiquidity: 0.18,
    tradeFulfillment: 0.22,
    coreEnterpriseTransfer: 0.25,
    collateralCoverage: 0.15,
  };

  const triFlowSynergyBonus =
    ((p.infoTransparency + p.logisticsControl + p.coreCreditStrength) / 300 - 0.75) * 8;

  const rawScore =
    p.creditDimensions.operatingHealth * weights.operatingHealth +
    p.creditDimensions.solvencyLiquidity * weights.solvencyLiquidity +
    p.creditDimensions.tradeFulfillment * weights.tradeFulfillment +
    p.creditDimensions.coreEnterpriseTransfer * weights.coreEnterpriseTransfer +
    p.creditDimensions.collateralCoverage * weights.collateralCoverage +
    triFlowSynergyBonus;

  const compositeCreditScore = Number(clamp(rawScore, 35, 99).toFixed(1));

  let creditGrade: ComputedLabMetrics['creditGrade'] = 'BB';
  if (compositeCreditScore >= 90) creditGrade = 'AAA';
  else if (compositeCreditScore >= 82) creditGrade = 'AA';
  else if (compositeCreditScore >= 73) creditGrade = 'A';
  else if (compositeCreditScore >= 62) creditGrade = 'BBB';

  const creditMultiplier = Number(
    (0.65 + 1.15 / (1 + Math.exp(-(compositeCreditScore - 70) / 10))).toFixed(3)
  );

  // 2. Receivables & Factoring
  const arConfirmed = p.receivableAmount * (p.confirmRatio / 100);
  const arGrossFinancing = arConfirmed * (p.arAdvanceRatio / 100);
  const arInterestCost =
    arGrossFinancing * (p.receivableRate / 100) * (p.receivableTermDays / 360);
  const arFeeCost = arGrossFinancing * (p.factoringFeeRate / 100);
  const recourseRiskSpread = p.recourseType === 'non_recourse' ? 0.35 : 0;
  const arNetFinancing = Math.max(0, arGrossFinancing - arInterestCost - arFeeCost);
  const arEffectiveApr = Number(
    (
      p.receivableRate +
      p.factoringFeeRate * (360 / Math.max(p.receivableTermDays, 15)) +
      recourseRiskSpread
    ).toFixed(2)
  );

  // 3. Inventory Pledge
  const custodyBonus =
    p.custodyMode === 'standard_receipt' ? 1.04 : p.custodyMode === 'dynamic_pool' ? 1.0 : 0.94;
  const volDiscount = Math.max(0.55, 1 - (p.inventoryVolatility / 100) * 0.9);
  const invMaxLoan = Number(
    (p.inventoryValue * (p.pledgeRatio / 100) * custodyBonus * volDiscount).toFixed(2)
  );
  const invSafetyCushion = Number((p.inventoryValue - invMaxLoan).toFixed(2));
  const custodyCostPct =
    p.custodyMode === 'dynamic_pool' ? 0.95 : p.custodyMode === 'standard_receipt' ? 0.65 : 0.8;
  const invEffectiveApr = Number(
    (p.inventoryRate + custodyCostPct + p.inventoryVolatility * 0.06).toFixed(2)
  );

  // 4. Order & Prepayment Financing
  const orderFundingGap = Number(
    (p.orderAmount * (1 - p.ownCapitalRatio / 100)).toFixed(2)
  );
  const repurchaseMultiplier = 0.72 + (p.repurchaseCoveragePct / 100) * 0.25;
  const orderBankFinancing = Number(
    (orderFundingGap * repurchaseMultiplier * (1 - p.marginDepositRatio / 250)).toFixed(2)
  );
  const orderEffectiveApr = Number(
    (p.orderRate + 0.85 + (p.marginDepositRatio / 100) * 1.4).toFixed(2)
  );

  // 5. Consolidated Credit Ceiling & Totals
  const rawAssetBase = p.receivableAmount * 0.58 + p.inventoryValue * 0.45 + p.orderAmount * 0.42;
  const approvedCreditLimit = Number((rawAssetBase * creditMultiplier).toFixed(1));
  const rawTotalProductCapacity = arGrossFinancing + invMaxLoan + orderBankFinancing;
  const totalFinancingAvailable = Number(
    Math.min(approvedCreditLimit, rawTotalProductCapacity).toFixed(1)
  );

  const weightSum = Math.max(arGrossFinancing + invMaxLoan + orderBankFinancing, 1);
  const blendedApr = Number(
    (
      (arGrossFinancing * arEffectiveApr +
        invMaxLoan * invEffectiveApr +
        orderBankFinancing * orderEffectiveApr) /
      weightSum
    ).toFixed(2)
  );

  // 6. Cash Conversion Cycle (CCC) Improvement
  const cccBefore = Number((p.dioDays + p.dsoDays - p.dpoDays).toFixed(1));
  const improvementFactor = clamp(p.targetTurnImprovementPct / 100, 0.05, 0.75);
  const dsoAfter = p.dsoDays * (1 - 0.72 * improvementFactor * (p.arAdvanceRatio / 100));
  const dioAfter = p.dioDays * (1 - 0.35 * improvementFactor * (p.pledgeRatio / 100));
  const cccAfter = Number((dioAfter + dsoAfter - p.dpoDays).toFixed(1));
  const workingCapitalReleased = Number(
    (
      Math.max(0, cccBefore - cccAfter) /
      360 *
      (p.receivableAmount + p.orderAmount * 0.85)
    ).toFixed(1)
  );

  // 7. Baseline & Stressed Risk Metrics (PD, LGD, EL)
  const coreCreditMitigation = (p.coreCreditStrength / 100) * 0.42;
  const baselinePdPct = Number(
    clamp(
      (0.55 + (100 - compositeCreditScore) * 0.14) * (1 - coreCreditMitigation),
      0.35,
      18.5
    ).toFixed(2)
  );

  const collateralCoverageRatio = clamp(
    (arConfirmed + p.inventoryValue * 0.85 + p.orderAmount * (p.repurchaseCoveragePct / 100) * 0.5) /
      Math.max(totalFinancingAvailable, 1),
    0.5,
    1.8
  );
  const baselineLgdPct = Number(
    clamp(62 - (collateralCoverageRatio - 0.6) * 28, 18, 72).toFixed(1)
  );
  const baselineEl = Number(
    (totalFinancingAvailable * (baselinePdPct / 100) * (baselineLgdPct / 100)).toFixed(2)
  );

  // Stress transmission multipliers
  const downgradeMultiplier = 1 + p.stress.coreRatingDowngradeSteps * 0.42;
  const overdueFactor = 1 + (p.stress.buyerOverdueShockPct / 100) * 1.95;
  const orderCancelFactor = 1 + (p.stress.orderCancelPct / 100) * 1.15;
  const rateShockFactor = 1 + (p.stress.rateHikeBps / 1000) * 0.65;

  const stressedPdPct = Number(
    clamp(
      baselinePdPct * downgradeMultiplier * overdueFactor * orderCancelFactor * rateShockFactor,
      0.5,
      46.0
    ).toFixed(2)
  );

  const stressedCollateralDrop = p.stress.collateralPriceDropPct / 100;
  const stressedLgdPct = Number(
    clamp(baselineLgdPct + stressedCollateralDrop * 38 + p.stress.coreRatingDowngradeSteps * 5.5, 22, 88).toFixed(1)
  );

  const stressedEl = Number(
    (totalFinancingAvailable * (stressedPdPct / 100) * (stressedLgdPct / 100)).toFixed(2)
  );

  const capitalAdequacyBufferPct = Number(
    clamp(14.5 - (stressedEl / Math.max(totalFinancingAvailable, 1)) * 100 * 0.75, 2.0, 16.0).toFixed(1)
  );

  return {
    compositeCreditScore,
    creditGrade,
    creditMultiplier,
    approvedCreditLimit,
    arNetFinancing: Number(arNetFinancing.toFixed(1)),
    arFeeCost: Number(arFeeCost.toFixed(2)),
    arInterestCost: Number(arInterestCost.toFixed(2)),
    arEffectiveApr,
    invMaxLoan,
    invSafetyCushion,
    invEffectiveApr,
    orderFundingGap,
    orderBankFinancing,
    orderEffectiveApr,
    totalFinancingAvailable,
    blendedApr,
    cccBefore,
    cccAfter,
    workingCapitalReleased,
    baselinePdPct,
    baselineLgdPct,
    baselineEl,
    stressedPdPct,
    stressedLgdPct,
    stressedEl,
    capitalAdequacyBufferPct,
  };
}
