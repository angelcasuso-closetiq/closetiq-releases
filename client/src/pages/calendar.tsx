import { useState, useMemo } from "react";
import { Layout } from "@/components/layout";
import { useCalendar, useLogOutfit, useRemoveLog, type CalendarEntry } from "@/hooks/use-calendar";
import { useOutfits } from "@/hooks/use-outfits";
import { useClothes } from "@/hooks/use-clothes";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft, ChevronRight, Plus, Trash2, X,
  AlertTriangle, CalendarDays, CheckCircle2, Flame,
} from "lucide-react";
import { Button } from "@/components/ui-elements";
import type { Clothing } from "@shared/schema";

// ── Date helpers ──────────────────────────────────────────────────────────────
function toYMD(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function todayYMD() { return toYMD(new Date()); }
function parseYMD(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function diffDays(a: string, b: string) {
  return Math.round((parseYMD(b).getTime() - parseYMD(a).getTime()) / 86400000);
}
function monthLabel(year: number, month: number) {
  return new Date(year, month, 1).toLocaleString("default", { month: "long", year: "numeric" });
}
function daysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}
function firstDayOfWeek(year: number, month: number) {
  return new Date(year, month, 1).getDay(); // 0=Sun
}

// ── Tiny outfit thumbnail ─────────────────────────────────────────────────────
function OutfitThumb({ clothes }: { clothes: Clothing[] }) {
  if (clothes.length === 0) {
    return <div className="w-full h-full bg-primary/20 rounded-md" />;
  }
  if (clothes.length === 1) {
    return <img src={clothes[0].imageUrl} className="w-full h-full object-cover rounded-md" alt="" />;
  }
  return (
    <div className="w-full h-full grid grid-cols-2 gap-px rounded-md overflow-hidden">
      {clothes.slice(0, 2).map((c, i) => (
        <img key={i} src={c.imageUrl} className="w-full h-full object-cover" alt="" />
      ))}
    </div>
  );
}

// ── Outfit picker sheet ───────────────────────────────────────────────────────
function OutfitPickerSheet({
  date,
  entries,
  onClose,
  onSelect,
  onRemove,
  currentOutfitId,
  isPending,
}: {
  date: string;
  entries: CalendarEntry[];
  onClose: () => void;
  onSelect: (outfitId: number | null) => void;
  onRemove: () => void;
  currentOutfitId: number | null | undefined;
  isPending: boolean;
}) {
  const { data: outfits = [] } = useOutfits();
  const today = todayYMD();
  const isToday = date === today;
  const isFuture = date > today;

  // Build a map of outfitId → last worn date (excluding this date)
  const lastWornMap = useMemo(() => {
    const map: Record<number, string> = {};
    for (const e of entries) {
      if (e.date === date || !e.outfitId) continue;
      const existing = map[e.outfitId];
      if (!existing || e.date > existing) map[e.outfitId] = e.date;
    }
    return map;
  }, [entries, date]);

  const displayDate = parseYMD(date).toLocaleDateString("default", {
    weekday: "long", month: "long", day: "numeric",
  });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm flex items-end"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
        className="w-full max-w-md mx-auto bg-background rounded-t-3xl shadow-2xl max-h-[85vh] flex flex-col"
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 bg-border rounded-full" />
        </div>

        {/* Header */}
        <div className="px-6 pt-3 pb-4 flex items-start justify-between border-b border-border/50">
          <div>
            <h2 className="text-lg font-bold">{isToday ? "Today's Outfit" : displayDate}</h2>
            {isFuture && <p className="text-sm text-muted-foreground">Can't log future dates</p>}
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-secondary transition-colors"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {isFuture ? (
          <div className="px-6 py-12 text-center text-muted-foreground">
            <CalendarDays className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>Future dates can't be logged yet.</p>
          </div>
        ) : (
          <>
            {/* Current log remove */}
            {currentOutfitId != null && (
              <div className="px-6 pt-4">
                <button
                  onClick={onRemove}
                  className="w-full flex items-center justify-center gap-2 text-sm text-destructive border border-destructive/30 rounded-xl py-2.5 hover:bg-destructive/5 transition-colors"
                  data-testid="button-remove-log"
                >
                  <Trash2 className="w-4 h-4" /> Remove log for this day
                </button>
              </div>
            )}

            {/* Outfit list */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
              {outfits.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">
                  <p>No saved outfits yet.</p>
                  <p className="text-sm mt-1">Create outfits in the Lookbook tab first.</p>
                </div>
              ) : (
                outfits.map((outfit) => {
                  const lastWorn = outfit.id ? lastWornMap[outfit.id] : undefined;
                  const daysSince = lastWorn ? diffDays(lastWorn, date) : null;
                  const wornRecently = daysSince !== null && daysSince <= 14;
                  const isSelected = currentOutfitId === outfit.id;

                  return (
                    <button
                      key={outfit.id}
                      onClick={() => !isPending && onSelect(outfit.id)}
                      data-testid={`outfit-option-${outfit.id}`}
                      className={`w-full flex items-center gap-3 p-3 rounded-2xl border text-left transition-all ${
                        isSelected
                          ? "border-primary bg-primary/5 shadow-sm"
                          : wornRecently
                            ? "border-amber-300/60 bg-amber-50/40 dark:bg-amber-900/10"
                            : "border-border hover:border-primary/40 hover:bg-secondary/30"
                      }`}
                    >
                      {/* Thumbnail */}
                      <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-secondary">
                        {outfit.clothes.length > 0 ? (
                          <OutfitThumb clothes={outfit.clothes.slice(0, 2)} />
                        ) : (
                          <div className="w-full h-full bg-primary/10" />
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm truncate">{outfit.name || "Untitled Look"}</p>
                        {wornRecently && (
                          <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1 mt-0.5">
                            <AlertTriangle className="w-3 h-3" />
                            Worn {daysSince} day{daysSince !== 1 ? "s" : ""} ago
                          </p>
                        )}
                        {!wornRecently && lastWorn && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Last worn {diffDays(lastWorn, todayYMD())} days ago
                          </p>
                        )}
                        {!lastWorn && (
                          <p className="text-xs text-muted-foreground mt-0.5">Never worn</p>
                        )}
                      </div>

                      {isSelected && (
                        <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}

// ── Main calendar page ────────────────────────────────────────────────────────
export default function CalendarPage() {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [pickerDate, setPickerDate] = useState<string | null>(null);

  const { data: entries = [], isLoading } = useCalendar();
  const { data: outfits = [] } = useOutfits();
  const logMutation = useLogOutfit();
  const removeMutation = useRemoveLog();

  // Map date → entry for O(1) lookup
  const entryByDate = useMemo(() => {
    const m: Record<string, CalendarEntry> = {};
    for (const e of entries) m[e.date] = e;
    return m;
  }, [entries]);

  // Map outfitId → clothes for rendering thumbnails
  const outfitClothesMap = useMemo(() => {
    const m: Record<number, Clothing[]> = {};
    for (const o of outfits) m[o.id] = o.clothes;
    return m;
  }, [outfits]);

  // Streak: consecutive days logged ending today (going backwards)
  const streak = useMemo(() => {
    let count = 0;
    const cursor = new Date();
    while (true) {
      const key = toYMD(cursor);
      if (!entryByDate[key]) break;
      count++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return count;
  }, [entryByDate]);

  // Repeat radar: outfits worn in the last 14 days
  const recentlyWorn = useMemo(() => {
    const today = todayYMD();
    const cutoff = toYMD(new Date(Date.now() - 14 * 86400000));
    const seen = new Set<number>();
    const result: { entry: CalendarEntry; daysAgo: number }[] = [];
    for (const e of entries) {
      if (e.date < cutoff || e.date > today || !e.outfitId) continue;
      if (!seen.has(e.outfitId)) {
        seen.add(e.outfitId);
        result.push({ entry: e, daysAgo: diffDays(e.date, today) });
      }
    }
    return result.sort((a, b) => a.daysAgo - b.daysAgo);
  }, [entries]);

  // Calendar grid construction
  const firstDay = firstDayOfWeek(viewYear, viewMonth);
  const days = daysInMonth(viewYear, viewMonth);
  const today = todayYMD();

  const prevMonth = () => {
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0); }
    else setViewMonth(m => m + 1);
  };

  const handleDayTap = (dayStr: string) => {
    if (dayStr > today) return; // ignore future
    setPickerDate(dayStr);
  };

  const handleSelectOutfit = async (outfitId: number | null) => {
    if (!pickerDate) return;
    await logMutation.mutateAsync({ date: pickerDate, outfitId });
    setPickerDate(null);
  };

  const handleRemoveLog = async () => {
    if (!pickerDate) return;
    await removeMutation.mutateAsync(pickerDate);
    setPickerDate(null);
  };

  const currentEntry = pickerDate ? entryByDate[pickerDate] : undefined;

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <Layout title="Calendar">
      <div className="px-6 py-5 pb-32 space-y-6">

        {/* Streak banner */}
        {streak > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 bg-primary text-primary-foreground rounded-2xl px-5 py-3.5"
            data-testid="streak-banner"
          >
            <Flame className="w-6 h-6 shrink-0" />
            <div>
              <p className="font-bold text-sm">{streak}-day logging streak!</p>
              <p className="text-xs text-primary-foreground/80">Keep it up — you're on a roll.</p>
            </div>
          </motion.div>
        )}

        {/* Log today button */}
        <Button
          type="button"
          className="w-full"
          onClick={() => setPickerDate(today)}
          data-testid="button-log-today"
        >
          <Plus className="w-4 h-4 mr-2" />
          {entryByDate[today] ? "Update Today's Outfit" : "Log Today's Outfit"}
        </Button>

        {/* Month navigation */}
        <div className="flex items-center justify-between">
          <button
            onClick={prevMonth}
            className="p-2 rounded-full hover:bg-secondary transition-colors"
            data-testid="button-prev-month"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="font-bold text-base" data-testid="month-label">
            {monthLabel(viewYear, viewMonth)}
          </h2>
          <button
            onClick={nextMonth}
            className="p-2 rounded-full hover:bg-secondary transition-colors"
            data-testid="button-next-month"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Day-of-week headers */}
        <div className="grid grid-cols-7 gap-1 text-center">
          {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(d => (
            <div key={d} className="text-[10px] font-semibold text-muted-foreground py-1">{d}</div>
          ))}

          {/* Empty cells before first day */}
          {Array.from({ length: firstDay }).map((_, i) => (
            <div key={`empty-${i}`} />
          ))}

          {/* Day cells */}
          {Array.from({ length: days }).map((_, i) => {
            const dayNum = i + 1;
            const dayStr = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
            const entry = entryByDate[dayStr];
            const isToday2 = dayStr === today;
            const isFuture = dayStr > today;
            const clothes = entry?.outfitId ? (outfitClothesMap[entry.outfitId] ?? []) : [];

            return (
              <button
                key={dayStr}
                onClick={() => handleDayTap(dayStr)}
                disabled={isFuture}
                data-testid={`day-${dayStr}`}
                className={`aspect-square rounded-xl relative overflow-hidden transition-all ${
                  isFuture
                    ? "opacity-25 cursor-default"
                    : entry
                      ? "ring-2 ring-primary/60 shadow-sm"
                      : "hover:bg-secondary/50 active:bg-secondary"
                } ${isToday2 ? "ring-2 ring-primary shadow-md" : ""}`}
              >
                {/* Outfit thumbnail as background */}
                {entry && clothes.length > 0 && (
                  <div className="absolute inset-0 opacity-80">
                    <OutfitThumb clothes={clothes} />
                  </div>
                )}

                {/* Day number */}
                <div className={`relative z-10 w-full h-full flex items-center justify-center ${
                  entry && clothes.length > 0 ? "text-white drop-shadow font-bold" : ""
                }`}>
                  <span
                    className={`text-xs font-semibold ${
                      isToday2
                        ? "w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-[10px]"
                        : entry
                          ? "text-white"
                          : "text-foreground"
                    }`}
                  >
                    {dayNum}
                  </span>
                </div>

                {/* Dot indicator when outfit logged but no clothes images */}
                {entry && clothes.length === 0 && (
                  <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-primary" />
                )}
              </button>
            );
          })}
        </div>

        {/* Repeat Radar */}
        {recentlyWorn.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <h3 className="font-bold text-sm">Repeat Radar</h3>
              <span className="text-xs text-muted-foreground">— worn in the last 14 days</span>
            </div>
            <div className="space-y-2">
              {recentlyWorn.map(({ entry, daysAgo }) => {
                const outfit = outfits.find(o => o.id === entry.outfitId);
                if (!outfit) return null;
                return (
                  <div
                    key={entry.id}
                    className="flex items-center gap-3 bg-amber-50/60 dark:bg-amber-900/10 border border-amber-200/60 dark:border-amber-800/40 rounded-2xl p-3"
                    data-testid={`radar-outfit-${outfit.id}`}
                  >
                    <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-secondary">
                      <OutfitThumb clothes={outfit.clothes.slice(0, 2)} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{outfit.name || "Untitled Look"}</p>
                      <p className="text-xs text-amber-600 dark:text-amber-400">
                        Worn {daysAgo === 0 ? "today" : `${daysAgo} day${daysAgo !== 1 ? "s" : ""} ago`}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Empty month placeholder */}
        {!isLoading && entries.length === 0 && (
          <div className="text-center py-6 px-4 bg-secondary/20 rounded-3xl border border-dashed border-border">
            <CalendarDays className="w-10 h-10 mx-auto mb-3 text-muted-foreground opacity-50" />
            <p className="text-sm text-muted-foreground">
              No outfits logged yet. Tap <strong>Log Today's Outfit</strong> to start your style history.
            </p>
          </div>
        )}
      </div>

      {/* Outfit picker sheet */}
      <AnimatePresence>
        {pickerDate && (
          <OutfitPickerSheet
            date={pickerDate}
            entries={entries}
            onClose={() => setPickerDate(null)}
            onSelect={handleSelectOutfit}
            onRemove={handleRemoveLog}
            currentOutfitId={currentEntry?.outfitId}
            isPending={logMutation.isPending || removeMutation.isPending}
          />
        )}
      </AnimatePresence>
    </Layout>
  );
}
