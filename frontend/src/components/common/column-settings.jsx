import { useState } from 'react';
import { Columns3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { getStorageKey } from '@/lib/utils/storage-key';

const ACTIONS_KEY = '__actions';

function loadHiddenColumns(key) {
  if (!key) return [];
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function useColumnSettings(columns, { actionsLabel, enabled = true, tableKey } = {}) {
  const dataColumns = columns.filter(({ key }) => key !== '__selection');
  const options = actionsLabel ? [...dataColumns, { key: ACTIONS_KEY, label: actionsLabel }] : dataColumns;
  let storageKey;
  if (enabled && options.length > 1 && typeof window !== 'undefined') {
    try {
      storageKey = getStorageKey(`table-columns:${window.location.pathname}:${tableKey ?? JSON.stringify(options.map(({ key }) => key))}`);
    } catch { /* Column settings remain usable for this visit. */ }
  }

  const [preferences, setPreferences] = useState(() => ({ storageKey, hidden: loadHiddenColumns(storageKey) }));
  const savedHidden = preferences.storageKey === storageKey ? preferences.hidden : loadHiddenColumns(storageKey);
  const hidden = enabled && dataColumns.some(({ key }) => !savedHidden.includes(key)) ? savedHidden : [];
  const visibleColumns = columns.filter(({ key }) => !hidden.includes(key) || key === '__selection');
  const visibleDataCount = visibleColumns.filter(({ key }) => key !== '__selection').length;

  const save = (next) => {
    setPreferences({ storageKey, hidden: next });
    try { if (storageKey) localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Keep the current view usable. */ }
  };

  const settings = enabled && options.length > 1 && (
    <div className="flex justify-end border-b border-border px-4 py-2">
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm"><Columns3 aria-hidden="true" className="size-4" />列设置</Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-52 space-y-2 p-3" role="group" aria-label="显示列">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium">显示列</span>
            <Button variant="link" size="sm" className="h-auto px-0 py-1" disabled={!hidden.length} onClick={() => save([])}>恢复默认</Button>
          </div>
          <div className="grid max-h-64 gap-2 overflow-y-auto px-1 pb-1">
            {options.map(({ key, label }) => (
              <Checkbox key={key} checked={!hidden.includes(key)}
                disabled={key !== ACTIONS_KEY && visibleDataCount === 1 && !hidden.includes(key)}
                onCheckedChange={(checked) => save(checked ? hidden.filter((id) => id !== key) : [...hidden, key])}
              >{label ?? key}</Checkbox>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );

  return { visibleColumns, showActions: Boolean(actionsLabel) && !hidden.includes(ACTIONS_KEY), settings };
}
