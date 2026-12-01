import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Plus, Search, X } from 'lucide-react';

interface SearchableBrandSelectProps {
  value: string;
  options: string[];
  onChange: (brand: string) => void;
  disabled?: boolean;
  compact?: boolean;
  placeholder?: string;
}

/**
 * Editable, searchable brand dropdown rendered in a body portal so table scroll
 * containers (overflow-auto) never clip the suggestion list.
 */
export const SearchableBrandSelect: React.FC<SearchableBrandSelectProps> = ({
  value,
  options,
  onChange,
  disabled = false,
  compact = false,
  placeholder = 'Select brand',
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuStyle, setMenuStyle] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 220,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const uniqueOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const raw of [...options, value]) {
      const clean = (raw || '').trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push(clean);
      }
    }
    return list;
  }, [options, value]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return uniqueOptions;
    return uniqueOptions.filter((b) => b.toLowerCase().includes(q));
  }, [uniqueOptions, query]);

  const exactMatch = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Boolean(q) && uniqueOptions.some((b) => b.toLowerCase() === q);
  }, [uniqueOptions, query]);

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const menuWidth = Math.max(rect.width, 210);
    const estimatedHeight = 250;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < estimatedHeight && rect.top > spaceBelow;
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - menuWidth - 8);
    const top = openUpward
      ? Math.max(8, rect.top - estimatedHeight - 4)
      : rect.bottom + 4;
    setMenuStyle({ top, left, width: menuWidth });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const timer = window.setTimeout(() => searchInputRef.current?.focus(), 0);

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleReposition = () => updatePosition();

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open]);

  const selectBrand = (brand: string) => {
    const clean = brand.trim();
    if (!clean) return;
    onChange(clean);
    setOpen(false);
    setQuery('');
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={(e) => {
          e.stopPropagation();
          if (disabled) return;
          setQuery('');
          setOpen((prev) => !prev);
        }}
        title="Change brand for this product"
        className={`flex items-center justify-between gap-1.5 rounded-lg border text-left transition ${
          compact ? 'px-2 py-1 text-[11px] min-w-[125px] max-w-[170px]' : 'px-2.5 py-1.5 text-xs min-w-[140px] w-full'
        } ${
          disabled
            ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
            : open
              ? 'bg-white border-amber-500 ring-2 ring-amber-500/20 text-slate-900 font-semibold'
              : 'bg-white border-slate-200 hover:border-amber-400 text-slate-800 font-medium cursor-pointer'
        }`}
      >
        <span className="truncate">{value || placeholder}</span>
        <ChevronDown className={`w-3.5 h-3.5 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180 text-amber-600' : ''}`} />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            onClick={(e) => e.stopPropagation()}
            style={{ top: menuStyle.top, left: menuStyle.left, width: menuStyle.width }}
            className="fixed z-[90] bg-white rounded-xl border border-slate-200 shadow-xl ring-1 ring-black/5 overflow-hidden"
          >
            <div className="p-2 border-b border-slate-100 bg-slate-50">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (filtered.length === 1) {
                        selectBrand(filtered[0]);
                      } else if (query.trim()) {
                        selectBrand(query);
                      }
                    }
                  }}
                  placeholder="Search or type brand..."
                  className="w-full pl-7 pr-7 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    title="Clear search"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            <div className="max-h-44 overflow-y-auto p-1 space-y-0.5">
              {filtered.length === 0 ? (
                <p className="px-2.5 py-2 text-[11px] text-slate-400 text-center">
                  No matching saved brand
                </p>
              ) : (
                filtered.map((brand) => {
                  const isCurrent = value.trim().toLowerCase() === brand.toLowerCase();
                  return (
                    <button
                      type="button"
                      key={brand}
                      onClick={() => selectBrand(brand)}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs text-left transition ${
                        isCurrent
                          ? 'bg-amber-50 text-amber-950 font-semibold'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="truncate">{brand}</span>
                      {isCurrent && <Check className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
                    </button>
                  );
                })
              )}

              {query.trim() && !exactMatch && (
                <button
                  type="button"
                  onClick={() => selectBrand(query)}
                  className="w-full flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-dashed border-amber-300 transition"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Use "{query.trim()}"</span>
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
