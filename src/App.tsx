import React, { useState } from 'react';
import { LabProvider, useLab } from './context/LabContext';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { Module01AlgebraicModel } from './components/modules/Module01AlgebraicModel';
import { Module02CaseLibrary } from './components/modules/Module02CaseLibrary';
import { Module03StructureDesigner } from './components/modules/Module03StructureDesigner';
import { Module04ReceivablesFactoring } from './components/modules/Module04ReceivablesFactoring';
import { Module05InventoryPledge } from './components/modules/Module05InventoryPledge';
import { Module06OrderPrepayment } from './components/modules/Module06OrderPrepayment';
import { Module07CreditRating } from './components/modules/Module07CreditRating';
import { Module08CostCashflow } from './components/modules/Module08CostCashflow';
import { Module09StressTesting } from './components/modules/Module09StressTesting';
import { Module10PythonAiDiagnosis } from './components/modules/Module10PythonAiDiagnosis';
import { Module11ReportExport } from './components/modules/Module11ReportExport';
import { Module12KnowledgeGuide } from './components/modules/Module12KnowledgeGuide';
import { MODULE_NAV_ITEMS } from './data/cases';

const ModuleViewport: React.FC = () => {
  const { activeModule, setActiveModule } = useLab();
  const currentIdx = MODULE_NAV_ITEMS.findIndex((m) => m.id === activeModule);
  const prevMod = currentIdx > 0 ? MODULE_NAV_ITEMS[currentIdx - 1] : null;
  const nextMod =
    currentIdx >= 0 && currentIdx < MODULE_NAV_ITEMS.length - 1
      ? MODULE_NAV_ITEMS[currentIdx + 1]
      : null;

  const renderModule = () => {
    switch (activeModule) {
      case '01':
        return <Module01AlgebraicModel />;
      case '02':
        return <Module02CaseLibrary />;
      case '03':
        return <Module03StructureDesigner />;
      case '04':
        return <Module04ReceivablesFactoring />;
      case '05':
        return <Module05InventoryPledge />;
      case '06':
        return <Module06OrderPrepayment />;
      case '07':
        return <Module07CreditRating />;
      case '08':
        return <Module08CostCashflow />;
      case '09':
        return <Module09StressTesting />;
      case '10':
        return <Module10PythonAiDiagnosis />;
      case '11':
        return <Module11ReportExport />;
      case '12':
        return <Module12KnowledgeGuide />;
      default:
        return <Module01AlgebraicModel />;
    }
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-7 py-6 space-y-6">
      {renderModule()}

      {/* Clean module sequence navigation footer */}
      <div className="no-print pt-4 border-t border-[#E2E6EE] flex items-center justify-between gap-4 text-xs">
        {prevMod ? (
          <button
            type="button"
            onClick={() => setActiveModule(prevMod.id)}
            className="text-[#475569] hover:text-[#0F172A] transition-colors truncate"
          >
            ← 上一模块：{prevMod.shortTitle}
          </button>
        ) : (
          <span />
        )}
        {nextMod ? (
          <button
            type="button"
            onClick={() => setActiveModule(nextMod.id)}
            className="text-[#1B4D5C] font-medium hover:text-[#143B47] transition-colors truncate"
          >
            下一模块：{nextMod.shortTitle} →
          </button>
        ) : (
          <span className="text-[#64748B]">已完成全部 12 个模块探索</span>
        )}
      </div>
    </div>
  );
};

export default function App() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <LabProvider>
      <div className="min-h-screen flex bg-[#F7F8FA] text-[#0F172A]">
        <Sidebar
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
        />
        <div className="flex-1 min-w-0 flex flex-col">
          <TopBar onOpenMobileNav={() => setMobileNavOpen(true)} />
          <main className="flex-1">
            <ModuleViewport />
          </main>
        </div>
      </div>
    </LabProvider>
  );
}
