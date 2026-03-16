'use client';

import { useEffect, useRef } from 'react';
import { Search, SlidersHorizontal, ArrowUpDown, X } from 'lucide-react';

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'todo', label: 'To Do' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
];

const SORT_OPTIONS = [
  { value: 'createdAt', label: 'Date created' },
  { value: 'title', label: 'Title' },
];

export default function TaskFilters({ filters, onChange }) {
  const searchRef = useRef(null);
  const debounceRef = useRef(null);

  function handleSearchChange(e) {
    const value = e.target.value;
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      onChange({ search: value, page: 1 });
    }, 300);
    // Update input value immediately for UI
    searchRef.current.value = value;
  }

  function clearSearch() {
    if (searchRef.current) searchRef.current.value = '';
    onChange({ search: '', page: 1 });
  }

  function toggleSortOrder() {
    onChange({ sortOrder: filters.sortOrder === 'asc' ? 'desc' : 'asc', page: 1 });
  }

  useEffect(() => {
    return () => clearTimeout(debounceRef.current);
  }, []);

  return (
    <div className="space-y-3">
      {/* Status filter tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-navy-800/50 border border-navy-700/50 w-fit">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => onChange({ status: tab.value, page: 1 })}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 ${
              filters.status === tab.value
                ? 'bg-sky-500 text-navy-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-navy-700/50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search + Sort row */}
      <div className="flex items-center gap-3 flex-wrap">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
          <input
            ref={searchRef}
            type="search"
            defaultValue={filters.search}
            onChange={handleSearchChange}
            placeholder="Search tasks…"
            className="input-base pl-9 pr-9 py-2.5 text-sm"
            aria-label="Search tasks"
          />
          {filters.search && (
            <button
              onClick={clearSearch}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Sort field */}
        <div className="flex items-center gap-2">
          <SlidersHorizontal size={14} className="text-slate-500" />
          <select
            value={filters.sortBy}
            onChange={(e) => onChange({ sortBy: e.target.value, page: 1 })}
            className="bg-navy-800 border border-navy-700 text-slate-300 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-sky-500 cursor-pointer appearance-none"
            aria-label="Sort by"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>

          {/* Sort order toggle */}
          <button
            onClick={toggleSortOrder}
            className={`p-2 rounded-lg border transition-all duration-200 ${
              filters.sortOrder === 'asc'
                ? 'border-sky-500/50 text-sky-400 bg-sky-500/10'
                : 'border-navy-700 text-slate-400 hover:border-slate-600 hover:text-slate-200 bg-navy-800'
            }`}
            aria-label={`Sort ${filters.sortOrder === 'asc' ? 'ascending' : 'descending'}`}
            title={filters.sortOrder === 'asc' ? 'Ascending' : 'Descending'}
          >
            <ArrowUpDown size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
