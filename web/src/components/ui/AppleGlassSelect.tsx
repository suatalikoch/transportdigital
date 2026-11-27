'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export interface AppleMenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  subtitle?: string;
  group?: string;
}

interface AppleGlassSelectProps {
  items: AppleMenuItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  placeholder?: string;
  prefixIcon?: React.ReactNode;
  className?: string;
  align?: 'left' | 'right';
}

export const AppleGlassSelect: React.FC<AppleGlassSelectProps> = ({
  items,
  selectedId,
  onSelect,
  placeholder = 'Select option...',
  prefixIcon,
  className = '',
  align = 'left'
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedItem = items.find((i) => i.id === selectedId);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // Group items if any item has a group field
  const groupedItems: { [group: string]: AppleMenuItem[] } = {};
  items.forEach((item) => {
    const g = item.group || '';
    if (!groupedItems[g]) groupedItems[g] = [];
    groupedItems[g].push(item);
  });

  return (
    <div ref={containerRef} className={`relative inline-block text-left ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="h-7 px-2.5 rounded-md bg-white/5 hover:bg-white/10 active:scale-95 border border-white/10 flex items-center gap-1.5 text-xs font-medium transition-all select-none focus:outline-none focus:ring-1 focus:ring-sky-500/50"
      >
        {prefixIcon && <span className="opacity-80">{prefixIcon}</span>}
        <span className="truncate max-w-[140px] text-[11px] font-medium text-left">
          {selectedItem ? selectedItem.label : placeholder}
        </span>
        <ChevronDown
          className={`w-3 h-3 opacity-50 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Popover Menu with Authentic macOS Blur and Glass Highlights */}
      {isOpen && (
        <div
          className={`absolute top-full mt-1.5 z-50 min-w-[200px] max-h-[300px] overflow-y-auto rounded-xl p-1 shadow-2xl glass-panel-elevated border border-white/15 animate-in fade-in zoom-in-95 duration-150 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {Object.entries(groupedItems).map(([groupName, groupList], gIdx) => (
            <div key={groupName || `g-${gIdx}`}>
              {groupName && (
                <div className="px-2.5 py-1 text-[10px] font-semibold text-white/40 uppercase tracking-wider">
                  {groupName}
                </div>
              )}
              {groupList.map((item) => {
                const isSelected = item.id === selectedId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelect(item.id);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between transition-colors ${
                      isSelected
                        ? 'bg-sky-500 text-white font-medium shadow-sm'
                        : 'text-white/80 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      {item.icon && <span className="text-xs">{item.icon}</span>}
                      <div className="truncate">
                        <div className="truncate leading-tight text-[11px]">{item.label}</div>
                        {item.subtitle && (
                          <div
                            className={`text-[9px] truncate ${
                              isSelected ? 'text-white/80' : 'text-white/45'
                            }`}
                          >
                            {item.subtitle}
                          </div>
                        )}
                      </div>
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 ml-2 flex-shrink-0" />}
                  </button>
                );
              })}
              {gIdx < Object.keys(groupedItems).length - 1 && (
                <div className="my-1 border-t border-white/10" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
