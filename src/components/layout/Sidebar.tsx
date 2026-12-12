import React from 'react';
import { Check, X } from 'lucide-react';
import { MODULE_NAV_ITEMS } from '../../data/cases';
import { useLab } from '../../context/LabContext';
import { ModuleNavItem } from '../../types/lab';

const GROUPS: ModuleNavItem['group'][] = [
  '基础认知与结构',
  '三大融资产品',
  '信用、成本与风控',
  '智能求解与评估',
  '知识导引',
];

export const Sidebar: React.FC<{
  mobileOpen: boolean;
  onCloseMobile: () => void;
}> = ({ mobileOpen, onCloseMobile }) => {
  const { activeModule, setActiveModule, visitedModules } = useLab();

  const navContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E2E6EE]">
      <div className="px-5 py-5 border-b border-[#E2E6EE] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="font-serif-editorial text-base font-semibold text-[#0F172A] tracking-tight whitespace-nowrap truncate">
            供应链金融实验室
          </div>
          <div className="text-[11px] text-[#64748B] mt-0.5 whitespace-nowrap truncate">
            建模 · 产品 · 风控 · 决策
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="关闭导航"
          className="lg:hidden p-1.5 text-[#64748B] hover:text-[#0F172A] rounded-md"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {GROUPS.map((group) => {
          const items = MODULE_NAV_ITEMS.filter((m) => m.group === group);
          return (
            <div key={group}>
              <div className="px-2.5 mb-1.5 text-[11px] font-medium text-[#64748B]">
                {group}
              </div>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const isActive = activeModule === item.id;
                  const isVisited = visitedModules.has(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveModule(item.id);
                        onCloseMobile();
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left text-[13px] transition-colors ${
                        isActive
                          ? 'bg-[#1B4D5C] text-white font-medium'
                          : 'text-[#334155] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                      }`}
                    >
                      <span className="truncate">{item.shortTitle}</span>
                      {isVisited && !isActive && (
                        <Check className="w-3.5 h-3.5 text-[#0D9488] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="px-5 py-3.5 border-t border-[#E2E6EE] text-[11px] text-[#64748B] flex items-center justify-between">
        <span>实验进度</span>
        <span className="font-mono-num font-medium text-[#0F172A]">
          {visitedModules.size} / 12 模块
        </span>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[264px] shrink-0 h-screen sticky top-0">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0F172A]/30 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative w-[272px] max-w-[85vw] h-full z-10 shadow-xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
