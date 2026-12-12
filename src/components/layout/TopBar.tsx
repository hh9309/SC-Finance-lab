import React, { useState } from 'react';
import { BookmarkPlus, Menu, RotateCcw } from 'lucide-react';
import { INDUSTRY_CASES, MODULE_NAV_ITEMS } from '../../data/cases';
import { useLab } from '../../context/LabContext';

export const TopBar: React.FC<{
  onOpenMobileNav: () => void;
}> = ({ onOpenMobileNav }) => {
  const { activeModule, setActiveModule, params, loadCasePreset, saveCurrentScheme, resetLab } =
    useLab();
  const [savedNotice, setSavedNotice] = useState(false);

  const currentModule = MODULE_NAV_ITEMS.find((m) => m.id === activeModule) ?? MODULE_NAV_ITEMS[0];

  const handleSaveScheme = () => {
    saveCurrentScheme();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <header className="sticky top-0 z-30 bg-[#F7F8FA]/90 backdrop-blur-md border-b border-[#E2E6EE] px-4 sm:px-7 py-3">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileNav}
            aria-label="打开导航菜单"
            className="lg:hidden p-2 -ml-1 text-[#334155] hover:bg-white rounded-lg border border-[#E2E6EE]"
          >
            <Menu className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="text-xs text-[#64748B] truncate">{currentModule.group}</div>
            <h1 className="text-base sm:text-lg font-semibold text-[#0F172A] truncate">
              {currentModule.fullTitle}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden md:flex items-center gap-2">
            <label htmlFor="case-switcher" className="text-xs text-[#64748B] whitespace-nowrap">
              行业场景
            </label>
            <select
              id="case-switcher"
              value={params.activeCaseId}
              onChange={(e) => loadCasePreset(e.target.value)}
              className="text-xs bg-white border border-[#DCE3EC] rounded-lg px-2.5 py-1.5 text-[#0F172A] focus:outline-none focus:border-[#1B4D5C]"
            >
              {INDUSTRY_CASES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.industry}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={resetLab}
            title="重置实验室默认参数"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#475569] bg-white border border-[#DCE3EC] rounded-lg hover:bg-[#F1F5F9] transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            重置
          </button>

          <button
            type="button"
            onClick={handleSaveScheme}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#1B4D5C] rounded-lg hover:bg-[#143B47] transition-colors whitespace-nowrap shrink-0"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            {savedNotice ? '已存至方案对比' : '保存方案快照'}
          </button>

          {activeModule !== '11' && (
            <button
              type="button"
              onClick={() => setActiveModule('11')}
              className="hidden xl:inline-flex items-center px-3 py-1.5 text-xs font-medium text-[#1B4D5C] bg-[#1B4D5C]/8 rounded-lg hover:bg-[#1B4D5C]/15 transition-colors whitespace-nowrap shrink-0"
            >
              评估报告
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
