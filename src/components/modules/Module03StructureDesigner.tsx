import React, { useState } from 'react';
import { useLab } from '../../context/LabContext';
import { StructureMode } from '../../types/lab';
import { SankeyFlowChart, StackedSliceBar } from '../charts/LabVisuals';

interface PartyNode {
  id: string;
  name: string;
  role: string;
  x: number;
  y: number;
  creditImpact: string;
  responsibility: string;
}

const PARTIES: PartyNode[] = [
  {
    id: 'supplier',
    name: '上游供应商',
    role: '应收债权出让方 / 备料融资人',
    x: 95,
    y: 120,
    creditImpact: '借助核心企业确权降本增信',
    responsibility: '提供真实贸易发票、合同与交货单据，发起保理或订单融资申请。',
  },
  {
    id: 'core',
    name: '核心企业',
    role: '产业链链主 · 信用锚点',
    x: 320,
    y: 70,
    creditImpact: '提供主体信用传导与电子确权',
    responsibility: '签发应付账款确权凭证、承担先票后货回购担保或协同账期管理。',
  },
  {
    id: 'logistics',
    name: '第三方物流 / 监管方',
    role: '动产与仓单货权托管方',
    x: 320,
    y: 235,
    creditImpact: '封闭货权、防范重复质押与损耗',
    responsibility: '负责质押物入库验收、物联网监控、标准仓单签发及按银行指令放货。',
  },
  {
    id: 'distributor',
    name: '下游经销商',
    role: '预付款 / 保兑仓融资人',
    x: 545,
    y: 120,
    creditImpact: '以销定融，缓解集中提货占资',
    responsibility: '缴存保证金向核心企业订货，销售回款优先归集至银行监管专户。',
  },
  {
    id: 'bank',
    name: '商业银行 / 保理商',
    role: '资金供给与风控中枢',
    x: 320,
    y: 152,
    creditImpact: '整合三流数据完成风险定价',
    responsibility: '核定综合授信上限，执行闭环放款、盯市预警与回款自动清分。',
  },
];

const MODE_LABELS: { id: StructureMode; label: string; desc: string }[] = [
  {
    id: 'receivable',
    label: '应收账款保理模式',
    desc: '聚焦上游供应商对核心企业的已确权应收账款转让融资。',
  },
  {
    id: 'inventory',
    label: '存货质押监管模式',
    desc: '聚焦第三方物流监管仓内的动产或标准仓单质押授信。',
  },
  {
    id: 'prepayment',
    label: '预付款保兑仓模式',
    desc: '聚焦下游经销商向核心企业集中采购时的银行承兑与提货权控制。',
  },
  {
    id: 'hybrid',
    label: '全链条混合协同模式',
    desc: '打通上游保理、在库质押与下游预付，实现产业链全周期资金闭环。',
  },
];

export const Module03StructureDesigner: React.FC = () => {
  const { params, updateParams, metrics } = useLab();
  const [selectedPartyId, setSelectedPartyId] = useState<string>('core');

  const selectedParty = PARTIES.find((p) => p.id === selectedPartyId) ?? PARTIES[1];
  const currentMode = MODE_LABELS.find((m) => m.id === params.structureMode) ?? MODE_LABELS[0];

  const creditTransferShare = Math.round(params.coreCreditStrength * 0.48);
  const collateralShare = Math.round(params.logisticsControl * 0.32);
  const infoVerifyShare = Math.round(params.infoTransparency * 0.2);

  return (
    <div className="space-y-6">
      {/* Mode selector & Flow Layer Switches */}
      <section className="bg-white border border-[#E2E6EE] rounded-xl p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F1F5F9] rounded-lg">
          {MODE_LABELS.map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => updateParams({ structureMode: mode.id })}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                params.structureMode === mode.id
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[#334155]">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={params.showCapitalFlow}
              onChange={(e) => updateParams({ showCapitalFlow: e.target.checked })}
              className="accent-[#1B4D5C]"
            />
            资金流向
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={params.showLogisticsFlow}
              onChange={(e) => updateParams({ showLogisticsFlow: e.target.checked })}
              className="accent-[#0D9488]"
            />
            货物/仓单流
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={params.showInfoFlow}
              onChange={(e) => updateParams({ showInfoFlow: e.target.checked })}
              className="accent-[#2B6CB0]"
            />
            确权信息流
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={params.showCreditChain}
              onChange={(e) => updateParams({ showCreditChain: e.target.checked })}
              className="accent-[#D97706]"
            />
            信用传导链
          </label>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Multi-party Topology Canvas */}
        <section className="lg:col-span-8 bg-white border border-[#E2E6EE] rounded-xl p-6">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">
                多主体交易结构拓扑图（点击节点查看权责切片）
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">{currentMode.desc}</p>
            </div>
          </div>

          <div className="bg-[#F8FAFC] border border-[#E8EDF3] rounded-xl p-3 overflow-x-auto">
            <svg viewBox="0 0 640 295" className="w-full min-w-[520px] h-auto">
              <defs>
                <marker
                  id="arrow-capital"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#1B4D5C" />
                </marker>
                <marker
                  id="arrow-logistics"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#0D9488" />
                </marker>
                <marker
                  id="arrow-info"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#2B6CB0" />
                </marker>
              </defs>

              {/* Logistics Flow */}
              {params.showLogisticsFlow && (
                <g opacity={params.structureMode === 'receivable' ? 0.45 : 0.95}>
                  <path
                    d="M 155 100 Q 210 55 255 68"
                    fill="none"
                    stroke="#0D9488"
                    strokeWidth="2"
                    markerEnd="url(#arrow-logistics)"
                  />
                  <path
                    d="M 385 68 Q 445 65 490 100"
                    fill="none"
                    stroke="#0D9488"
                    strokeWidth="2"
                    markerEnd="url(#arrow-logistics)"
                  />
                  <path
                    d="M 320 96 L 320 206"
                    fill="none"
                    stroke="#0D9488"
                    strokeWidth="1.75"
                    strokeDasharray="4 3"
                  />
                </g>
              )}

              {/* Capital Flow */}
              {params.showCapitalFlow && (
                <g>
                  {(params.structureMode === 'receivable' || params.structureMode === 'hybrid') && (
                    <path
                      d="M 255 148 L 155 130"
                      fill="none"
                      stroke="#1B4D5C"
                      strokeWidth="2.2"
                      markerEnd="url(#arrow-capital)"
                    />
                  )}
                  {(params.structureMode === 'prepayment' || params.structureMode === 'hybrid') && (
                    <path
                      d="M 385 148 L 485 130"
                      fill="none"
                      stroke="#1B4D5C"
                      strokeWidth="2.2"
                      markerEnd="url(#arrow-capital)"
                    />
                  )}
                  <path
                    d="M 320 98 L 320 124"
                    fill="none"
                    stroke="#1B4D5C"
                    strokeWidth="2"
                    markerEnd="url(#arrow-capital)"
                  />
                </g>
              )}

              {/* Information / Confirmation Flow */}
              {params.showInfoFlow && (
                <g>
                  <path
                    d="M 272 86 L 272 132"
                    fill="none"
                    stroke="#2B6CB0"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                    markerEnd="url(#arrow-info)"
                  />
                  <path
                    d="M 365 225 L 365 178"
                    fill="none"
                    stroke="#2B6CB0"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                    markerEnd="url(#arrow-info)"
                  />
                </g>
              )}

              {/* Credit Transfer Chain */}
              {params.showCreditChain && (
                <g opacity="0.85">
                  <path
                    d="M 260 60 Q 170 40 105 92"
                    fill="none"
                    stroke="#D97706"
                    strokeWidth="1.6"
                    strokeDasharray="5 4"
                  />
                  <path
                    d="M 380 60 Q 470 40 535 92"
                    fill="none"
                    stroke="#D97706"
                    strokeWidth="1.6"
                    strokeDasharray="5 4"
                  />
                </g>
              )}

              {/* Party Nodes */}
              {PARTIES.map((node) => {
                const isSelected = node.id === selectedPartyId;
                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    className="cursor-pointer"
                    onClick={() => setSelectedPartyId(node.id)}
                  >
                    <rect
                      x="-64"
                      y="-24"
                      width="128"
                      height="48"
                      rx="8"
                      fill={isSelected ? '#1B4D5C' : '#FFFFFF'}
                      stroke={isSelected ? '#1B4D5C' : '#CBD5E1'}
                      strokeWidth={isSelected ? '2' : '1.25'}
                    />
                    <text
                      x="0"
                      y="-4"
                      textAnchor="middle"
                      className={`text-[12px] font-semibold ${
                        isSelected ? 'fill-white' : 'fill-[#0F172A]'
                      }`}
                    >
                      {node.name}
                    </text>
                    <text
                      x="0"
                      y="13"
                      textAnchor="middle"
                      className={`text-[9.5px] ${
                        isSelected ? 'fill-white/80' : 'fill-[#64748B]'
                      }`}
                    >
                      {node.role.slice(0, 12)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-5 text-[11px] text-[#475569]">
            <span className="flex items-center gap-1.5">
              <span className="w-4 h-0.5 bg-[#1B4D5C]" /> 银行放款/回款闭环资金流
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-4 h-0.5 bg-[#0D9488]" /> 实物交付与仓单货权流
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-4 h-0.5 border-t border-dashed border-[#2B6CB0]" /> 确权与物联网监管信息流
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-4 h-0.5 border-t border-dashed border-[#D97706]" /> 核心信用溢价传导链
            </span>
          </div>
        </section>

        {/* Right: Participant Role Inspector & Credit Enhancement Slice */}
        <div className="lg:col-span-4 space-y-6">
          <section className="bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-4">
            <div className="text-xs text-[#64748B]">参与主体权责切片</div>
            <div>
              <h3 className="text-base font-semibold text-[#0F172A]">{selectedParty.name}</h3>
              <div className="text-xs text-[#1B4D5C] mt-0.5">{selectedParty.role}</div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#F7F8FA] border border-[#E8EDF3] text-xs text-[#334155] leading-relaxed">
              {selectedParty.responsibility}
            </div>
            <div className="text-xs text-[#475569]">
              <span className="font-medium text-[#0F172A]">风控增信机制：</span>
              {selectedParty.creditImpact}
            </div>
          </section>

          <section className="bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A]">信用增级来源切片</h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                反映当前结构下核心信用、动产押品与数据确权对授信的贡献占比
              </p>
            </div>
            <StackedSliceBar
              segments={[
                { label: '核心信用传导', value: creditTransferShare, color: '#1B4D5C' },
                { label: '货物/仓单抵质押', value: collateralShare, color: '#0D9488' },
                { label: '数据确权穿透', value: infoVerifyShare, color: '#2B6CB0' },
              ]}
              unit="分"
            />
          </section>
        </div>
      </div>

      {/* Three-Flow Capital Sankey Flow */}
      <section className="bg-white border border-[#E2E6EE] rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">
              三流资金桑基流向图（确权授信 → 银行放款 → 上下游分配 → 回款闭环）
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              量化呈现核心企业确权额度经保理、仓单与预付通道向产业链上下游注入资金的体量切分、息费留存损耗及销售回款闭环归集路径
            </p>
          </div>
          <span className="text-xs font-mono-num text-[#1B4D5C]">
            当前模式：{currentMode.label} · 授信上限 {metrics.approvedCreditLimit} 万元
          </span>
        </div>
        <SankeyFlowChart params={params} metrics={metrics} />
      </section>
    </div>
  );
};
