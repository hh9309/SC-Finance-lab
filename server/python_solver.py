import json
import math
import random
import statistics
import sys

DEFAULT_PARAMS = {
    "receivableAmount": 1600.0,
    "receivableTermDays": 115.0,
    "receivableRate": 4.65,
    "factoringFeeRate": 0.35,
    "confirmRatio": 92.0,
    "arAdvanceRatio": 85.0,
    "inventoryValue": 680.0,
    "pledgeRatio": 60.0,
    "inventoryVolatility": 8.0,
    "inventoryRate": 5.3,
    "orderAmount": 1100.0,
    "ownCapitalRatio": 25.0,
    "orderRate": 5.5,
    "creditScore": 84.8,
    "coreCreditWeight": 92.0,
    "stressShockPct": 13.5,
    "dsoDays": 115.0,
    "dioDays": 64.0,
    "dpoDays": 38.0,
    "seed": 42,
}


def clamp(val: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, val))


def solve_supply_chain_finance(params: dict) -> dict:
    p = {**DEFAULT_PARAMS, **params}

    ar_amount = float(p["receivableAmount"])
    ar_term = float(p["receivableTermDays"])
    ar_rate = float(p["receivableRate"]) / 100.0
    factoring_fee = float(p["factoringFeeRate"]) / 100.0
    confirm_ratio = float(p["confirmRatio"]) / 100.0
    ar_advance_ratio = float(p["arAdvanceRatio"]) / 100.0

    inv_value = float(p["inventoryValue"])
    pledge_ratio = float(p["pledgeRatio"]) / 100.0
    inv_vol = float(p["inventoryVolatility"]) / 100.0
    inv_rate = float(p["inventoryRate"]) / 100.0

    order_amount = float(p["orderAmount"])
    own_cap_ratio = float(p["ownCapitalRatio"]) / 100.0
    order_rate = float(p["orderRate"]) / 100.0

    credit_score = float(p["creditScore"])
    core_credit_weight = float(p["coreCreditWeight"]) / 100.0
    stress_shock = float(p["stressShockPct"]) / 100.0
    seed = int(p["seed"])

    # 1. Financing Capacity Bounds
    ar_limit = ar_amount * confirm_ratio * ar_advance_ratio
    inv_limit = inv_value * pledge_ratio * (1.0 - 0.5 * inv_vol)
    order_limit = order_amount * (1.0 - own_cap_ratio) * 0.85

    credit_multiplier = 0.65 + 1.15 / (1.0 + math.exp(-(credit_score - 70.0) / 10.0))
    total_credit_cap = (ar_amount * 0.55 + inv_value * 0.45 + order_amount * 0.40) * credit_multiplier

    # 2. Effective Annualized Cost (EAPR)
    eapr_ar = (ar_rate + factoring_fee * (360.0 / max(ar_term, 15.0))) * 100.0
    eapr_inv = (inv_rate + 0.0085 + inv_vol * 0.08) * 100.0
    eapr_order = (order_rate + 0.0110) * 100.0

    # 3. Cost-Minimizing Financing Mix Allocation
    target_demand = min(total_credit_cap, (ar_limit + inv_limit + order_limit) * 0.78)
    channels = [
        {"key": "receivable", "name": "AR Factoring", "cap": ar_limit, "eapr": eapr_ar},
        {"key": "inventory", "name": "Inventory Pledge", "cap": inv_limit, "eapr": eapr_inv},
        {"key": "order", "name": "Order Prepayment", "cap": order_limit, "eapr": eapr_order},
    ]
    channels.sort(key=lambda x: x["eapr"])

    remaining = target_demand
    allocation = {}
    weighted_cost_sum = 0.0
    for ch in channels:
        alloc = min(ch["cap"], max(0.0, remaining))
        allocation[ch["key"]] = round(alloc, 2)
        weighted_cost_sum += alloc * ch["eapr"]
        remaining -= alloc

    blended_eapr = weighted_cost_sum / max(target_demand, 1e-6)

    # 4. Monte Carlo Risk Simulation (2,000 paths)
    rng = random.Random(seed)
    base_pd = clamp(0.006 + (100.0 - credit_score) * 0.0014 * (1.0 - 0.45 * core_credit_weight), 0.003, 0.25)
    stressed_pd = clamp(base_pd * (1.0 + stress_shock * 2.4), 0.005, 0.48)

    losses = []
    n_sims = 2000
    rho = 0.24
    for _ in range(n_sims):
        z_macro = rng.gauss(0.0, 1.0)
        z_price = rng.gauss(0.0, 1.0)
        price_drop = max(0.0, -inv_vol * z_price + stress_shock * 0.45)

        cond_default = (math.sqrt(rho) * z_macro + math.sqrt(1.0 - rho) * rng.gauss(0.0, 1.0)) > (
            2.35 - 5.2 * stressed_pd
        )
        if cond_default:
            collateral_recovery = (
                allocation.get("receivable", 0.0) * 0.72 * (1.0 - 0.35 * stress_shock)
                + allocation.get("inventory", 0.0) * max(0.2, (1.0 - price_drop) * 0.85)
                + allocation.get("order", 0.0) * 0.48
            )
            net_loss = max(0.0, target_demand - collateral_recovery)
        else:
            net_loss = 0.0
        losses.append(net_loss)

    losses.sort()
    expected_loss = statistics.mean(losses)
    var_95 = losses[int(0.95 * n_sims)]
    var_99 = losses[int(0.99 * n_sims)]
    tail_losses = [l for l in losses if l >= var_95]
    es_95 = statistics.mean(tail_losses) if tail_losses else var_95

    # 5. Risk-Cost Frontier across Credit Score 60 -> 95
    frontier_curve = []
    for s_val in [60, 65, 70, 75, 80, 85, 90, 95]:
        pd_s = clamp(0.006 + (100.0 - s_val) * 0.0014 * (1.0 - 0.45 * core_credit_weight), 0.003, 0.25)
        st_pd = clamp(pd_s * (1.0 + stress_shock * 2.4), 0.005, 0.48)
        el_s = target_demand * st_pd * 0.38
        apr_s = blended_eapr + (credit_score - s_val) * 0.065
        frontier_curve.append(
            {
                "creditScore": s_val,
                "expectedLoss": round(el_s, 2),
                "blendedEapr": round(max(3.2, apr_s), 2),
            }
        )

    # 6. Loss Histogram Buckets
    loss_buckets = [
        {"label": "0", "count": sum(1 for l in losses if l == 0), "pct": round(sum(1 for l in losses if l == 0) / n_sims * 100, 1)},
        {"label": "0-50", "count": sum(1 for l in losses if 0 < l <= 50), "pct": round(sum(1 for l in losses if 0 < l <= 50) / n_sims * 100, 1)},
        {"label": "50-200", "count": sum(1 for l in losses if 50 < l <= 200), "pct": round(sum(1 for l in losses if 50 < l <= 200) / n_sims * 100, 1)},
        {"label": "200-500", "count": sum(1 for l in losses if 200 < l <= 500), "pct": round(sum(1 for l in losses if 200 < l <= 500) / n_sims * 100, 1)},
        {"label": ">500", "count": sum(1 for l in losses if l > 500), "pct": round(sum(1 for l in losses if l > 500) / n_sims * 100, 1)},
    ]

    # 7. Marginal Sensitivities & CCC Cash Flow
    d_el_d_score = -target_demand * 0.00085
    d_el_d_vol = allocation.get("inventory", 0.0) * 0.14 * stressed_pd
    d_cost_d_term = -factoring_fee * (360.0 / (max(ar_term, 15.0) ** 2)) * 100.0

    ccc_before = float(p["dioDays"]) + float(p["dsoDays"]) - float(p["dpoDays"])
    ccc_after = (
        float(p["dsoDays"]) * (1.0 - 0.62 * ar_advance_ratio)
        + float(p["dioDays"]) * (1.0 - 0.25 * pledge_ratio)
        - float(p["dpoDays"])
    )
    cash_released = max(0.0, (ccc_before - ccc_after) / 360.0 * (ar_amount + order_amount))

    raroc_pct = ((target_demand * (blended_eapr / 100.0) - expected_loss) / max(var_99 - expected_loss, 10.0)) * 100.0

    console_lines = [
        "================================================================",
        "Supply Chain Finance Quantitative Solver (Python 3.11)",
        "================================================================",
        f"Total Financed Principal : {target_demand:8.2f} (10k CNY)  [Cap: {total_credit_cap:.2f}]",
        f"Blended Effective APR    : {blended_eapr:8.2f} %",
        f"Optimal Mix              : AR={allocation.get('receivable', 0):.2f} | Inv={allocation.get('inventory', 0):.2f} | Order={allocation.get('order', 0):.2f}",
        f"Risk Metrics (N=2,000)   : Base PD={base_pd*100:.2f}% | Stressed PD={stressed_pd*100:.2f}% | EL={expected_loss:.2f}",
        f"Tail Risk & Return       : VaR95={var_95:.2f} | VaR99={var_99:.2f} | RAROC={raroc_pct:.2f}%",
        f"Cash Conversion Cycle    : {ccc_before:.1f}d -> {ccc_after:.1f}d (Released: {cash_released:.2f})",
        "================================================================",
    ]

    return {
        "engine": "Python 3.11 供应链金融量化求解器",
        "simulations": n_sims,
        "optimalAllocation": {
            "receivable": allocation.get("receivable", 0.0),
            "inventory": allocation.get("inventory", 0.0),
            "order": allocation.get("order", 0.0),
            "totalFinanced": round(target_demand, 2),
            "creditCeiling": round(total_credit_cap, 2),
        },
        "costMetrics": {
            "blendedEapr": round(blended_eapr, 2),
            "receivableEapr": round(eapr_ar, 2),
            "inventoryEapr": round(eapr_inv, 2),
            "orderEapr": round(eapr_order, 2),
            "annualInterestSaving": round(target_demand * max(0.0, (0.088 - blended_eapr / 100.0)), 2),
        },
        "riskMetrics": {
            "baselinePdPct": round(base_pd * 100.0, 2),
            "stressedPdPct": round(stressed_pd * 100.0, 2),
            "expectedLoss": round(expected_loss, 2),
            "var95": round(var_95, 2),
            "var99": round(var_99, 2),
            "expectedShortfall95": round(es_95, 2),
            "rarocPct": round(raroc_pct, 2),
        },
        "sensitivities": {
            "dElPerCreditPoint": round(d_el_d_score, 3),
            "dElPerVolatilityPct": round(d_el_d_vol, 3),
            "dEaprPerDayTerm": round(d_cost_d_term, 4),
        },
        "cashFlow": {
            "cccBeforeDays": round(ccc_before, 1),
            "cccAfterDays": round(ccc_after, 1),
            "cccReductionDays": round(ccc_before - ccc_after, 1),
            "workingCapitalReleased": round(cash_released, 2),
        },
        "lossDistributionBuckets": loss_buckets,
        "frontierCurve": frontier_curve,
        "consoleOutput": "\n".join(console_lines),
    }


def plot_figures(result: dict) -> None:
    try:
        import matplotlib.pyplot as plt
    except ImportError:
        print("[Note] Install matplotlib (`pip install matplotlib`) to render figures.")
        return

    fig, axes = plt.subplots(1, 3, figsize=(15, 4.4))

    # Subplot 1: Optimal Financing Mix Bar Chart (English Labels)
    alloc = result["optimalAllocation"]
    labels = ["AR Factoring", "Inventory", "Order Prepay"]
    values = [alloc["receivable"], alloc["inventory"], alloc["order"]]
    bars = axes[0].bar(
        labels,
        values,
        color=["#1B4D5C", "#0D9488", "#2B6CB0"],
        label="Principal (10k CNY)",
    )
    for bar, val in zip(bars, values):
        axes[0].text(
            bar.get_x() + bar.get_width() / 2,
            val + max(values, default=1) * 0.02,
            f"{val:.1f}",
            ha="center",
            va="bottom",
            fontsize=8.5,
        )
    axes[0].set_title("Optimal Financing Mix Allocation")
    axes[0].set_xlabel("Financing Channel")
    axes[0].set_ylabel("Principal (10k CNY)")
    axes[0].legend(loc="upper right", fontsize=8)
    axes[0].grid(axis="y", linestyle="--", alpha=0.35)

    # Subplot 2: Monte Carlo Loss Distribution (English Labels)
    buckets = result["lossDistributionBuckets"]
    b_labels = [b["label"] for b in buckets]
    b_pcts = [b["pct"] for b in buckets]
    axes[1].bar(
        b_labels,
        b_pcts,
        color=["#0D9488", "#2B6CB0", "#D97706", "#DC2626", "#7F1D1D"],
        label="Path Share (%)",
    )
    axes[1].set_title("Monte Carlo Loss Distribution (N=2,000)")
    axes[1].set_xlabel("Loss Bucket (10k CNY)")
    axes[1].set_ylabel("Probability (%)")
    axes[1].legend(loc="upper right", fontsize=8)
    axes[1].grid(axis="y", linestyle="--", alpha=0.35)

    # Subplot 3: Risk-Cost Frontier vs. Credit Score (English Labels)
    scores = [pt["creditScore"] for pt in result["frontierCurve"]]
    els = [pt["expectedLoss"] for pt in result["frontierCurve"]]
    aprs = [pt["blendedEapr"] for pt in result["frontierCurve"]]
    ax2 = axes[2].twinx()
    l1 = axes[2].plot(
        scores, els, marker="o", color="#DC2626", label="Expected Loss (10k CNY)"
    )
    l2 = ax2.plot(
        scores, aprs, marker="s", linestyle="--", color="#1B4D5C", label="Blended EAPR (%)"
    )
    axes[2].set_title("Risk-Cost Frontier by Credit Score")
    axes[2].set_xlabel("Composite Credit Score")
    axes[2].set_ylabel("Expected Loss (10k CNY)")
    ax2.set_ylabel("Effective APR (%)")
    lines = l1 + l2
    axes[2].legend(lines, [l.get_label() for l in lines], loc="upper right", fontsize=8)
    axes[2].grid(True, linestyle="--", alpha=0.35)

    plt.tight_layout()
    plt.show()


if __name__ == "__main__":
    if "--json" in sys.argv:
        raw = sys.stdin.read()
        payload = json.loads(raw) if raw.strip() else {}
        res = solve_supply_chain_finance(payload)
        sys.stdout.write(json.dumps(res, ensure_ascii=False))
    else:
        res = solve_supply_chain_finance(DEFAULT_PARAMS)
        print(res["consoleOutput"])
        plot_figures(res)
