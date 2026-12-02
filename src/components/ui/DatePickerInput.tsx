import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn, formatDisplayDate, getLocalDateStr } from '../../lib/utils';

interface DatePickerInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  required?: boolean;
  placeholder?: string;
  className?: string;
  yearRange?: [number, number];
  ariaLabel?: string;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function parseYmd(ymd: string): { year: number; month: number; day: number } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return null;
  const [y, m, d] = ymd.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  return { year: y, month: m - 1, day: d };
}

function toYmd(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function DatePickerInput({
  id,
  value,
  onChange,
  min,
  max,
  required = false,
  placeholder = 'Select date',
  className,
  yearRange,
  ariaLabel,
}: DatePickerInputProps) {
  const todayStr = getLocalDateStr(0);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 288,
  });

  const initialParsed = parseYmd(value) ?? parseYmd(max && max < todayStr ? max : min && min > todayStr ? min : todayStr)!;
  const [viewYear, setViewYear] = useState(initialParsed.year);
  const [viewMonth, setViewMonth] = useState(initialParsed.month);

  useEffect(() => {
    if (!open) return;
    const target = parseYmd(value) ?? parseYmd(max && max < todayStr ? max : min && min > todayStr ? min : todayStr)!;
    setViewYear(target.year);
    setViewMonth(target.month);
  }, [open, value, min, max, todayStr]);

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const popWidth = 296;
    const popHeight = 336;
    const spaceBelow = window.innerHeight - rect.bottom;
    const top = spaceBelow >= popHeight + 8 ? rect.bottom + 6 : Math.max(8, rect.top - popHeight - 6);
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - popWidth - 8);
    setCoords({ top, left, width: popWidth });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const onResizeOrScroll = () => updatePosition();
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('resize', onResizeOrScroll);
    window.addEventListener('scroll', onResizeOrScroll, true);
    document.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('resize', onResizeOrScroll);
      window.removeEventListener('scroll', onResizeOrScroll, true);
      document.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open]);

  const years = useMemo(() => {
    const curYear = new Date().getFullYear();
    const minY = yearRange?.[0] ?? (min ? Number(min.slice(0, 4)) : curYear - 30);
    const maxY = yearRange?.[1] ?? (max ? Number(max.slice(0, 4)) : curYear + 5);
    const low = Math.min(minY, maxY, viewYear);
    const high = Math.max(minY, maxY, viewYear);
    const list: number[] = [];
    for (let y = high; y >= low; y--) list.push(y);
    return list;
  }, [yearRange, min, max, viewYear]);

  const calendarCells = useMemo(() => {
    const firstDow = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells: Array<{ ymd: string; day: number; inMonth: boolean }> = [];
    for (let i = firstDow - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const pm = viewMonth === 0 ? 11 : viewMonth - 1;
      const py = viewMonth === 0 ? viewYear - 1 : viewYear;
      cells.push({ ymd: toYmd(py, pm, d), day: d, inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ ymd: toYmd(viewYear, viewMonth, d), day: d, inMonth: true });
    }
    const remaining = (7 - (cells.length % 7)) % 7;
    for (let d = 1; d <= remaining; d++) {
      const nm = viewMonth === 11 ? 0 : viewMonth + 1;
      const ny = viewMonth === 11 ? viewYear + 1 : viewYear;
      cells.push({ ymd: toYmd(ny, nm, d), day: d, inMonth: false });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const isDisabled = (ymd: string): boolean => {
    if (min && ymd < min) return true;
    if (max && ymd > max) return true;
    return false;
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const todayDisabled = isDisabled(todayStr);

  return (
    <div className="relative">
      {required && (
        <input
          type="text"
          tabIndex={-1}
          aria-hidden="true"
          required
          value={value}
          onChange={() => {}}
          style={{ position: 'absolute', opacity: 0, width: 1, height: 1, pointerEvents: 'none', bottom: 0, left: 0 }}
        />
      )}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'w-full flex items-center justify-between gap-2 rounded-lg border border-[#DCEBE8] bg-white px-3 py-2 text-sm text-left min-h-[42px] cursor-pointer hover:border-[#159D91] focus:outline-none focus:ring-2 focus:ring-[#159D91]/25',
          value ? 'text-[#263B46]' : 'text-[#5B6B74]',
          className
        )}
      >
        <span className="tabular-nums truncate">
          {value ? formatDisplayDate(value) : placeholder}
        </span>
        <Calendar className="w-4 h-4 text-[#087F78] shrink-0" aria-hidden="true" />
      </button>

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            onClick={(e) => e.stopPropagation()}
            style={{ position: 'fixed', top: coords.top, left: coords.left, width: coords.width }}
            className="z-[80] rounded-xl border border-[#DCEBE8] bg-white p-3.5 shadow-xl"
            role="dialog"
            aria-label="Choose date"
          >
            <div className="flex items-center justify-between gap-1.5 mb-3">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Previous month"
                className="p-1.5 rounded-lg text-[#263B46] hover:bg-[#E8F7F4] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Month"
                  value={viewMonth}
                  onChange={(e) => setViewMonth(Number(e.target.value))}
                  className="rounded-md border border-[#DCEBE8] bg-white px-1.5 py-1 text-xs font-semibold text-[#263B46]"
                >
                  {MONTH_NAMES.map((name, idx) => (
                    <option key={name} value={idx}>{name}</option>
                  ))}
                </select>
                <select
                  aria-label="Year"
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                  className="rounded-md border border-[#DCEBE8] bg-white px-1.5 py-1 text-xs font-semibold text-[#263B46] tabular-nums"
                >
                  {years.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Next month"
                className="p-1.5 rounded-lg text-[#263B46] hover:bg-[#E8F7F4] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-1">
              {WEEKDAYS.map((w) => (
                <span key={w} className="text-[11px] font-semibold text-[#5B6B74] py-1">
                  {w}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarCells.map((cell) => {
                const disabled = isDisabled(cell.ymd);
                const selected = value === cell.ymd;
                const isToday = cell.ymd === todayStr;
                return (
                  <button
                    key={cell.ymd}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      onChange(cell.ymd);
                      setOpen(false);
                    }}
                    className={cn(
                      'h-8 w-full rounded-lg text-xs font-medium tabular-nums transition-colors',
                      disabled
                        ? 'text-[#B8C5C3] cursor-not-allowed'
                        : 'cursor-pointer hover:bg-[#E8F7F4]',
                      !cell.inMonth && !disabled && !selected && 'text-[#7C8C94]',
                      cell.inMonth && !disabled && !selected && 'text-[#263B46]',
                      isToday && !selected && 'ring-1 ring-[#087F78] font-semibold',
                      selected && 'bg-[#087F78] text-white font-bold hover:bg-[#066660]'
                    )}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 pt-2.5 border-t border-[#DCEBE8] flex items-center justify-between text-xs">
              {!required ? (
                <button
                  type="button"
                  onClick={() => {
                    onChange('');
                    setOpen(false);
                  }}
                  className="font-semibold text-[#5B6B74] hover:text-[#263B46] cursor-pointer"
                >
                  Clear
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                disabled={todayDisabled}
                onClick={() => {
                  onChange(todayStr);
                  setOpen(false);
                }}
                className={cn(
                  'font-semibold',
                  todayDisabled ? 'text-[#B8C5C3] cursor-not-allowed' : 'text-[#087F78] hover:underline cursor-pointer'
                )}
              >
                Today
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
