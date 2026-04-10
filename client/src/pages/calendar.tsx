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
import { useT } from "@/i18n/LanguageContext";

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
  return new Date(year, month, 1).getDay();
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
  const { t } = useT();
  const today = todayYMD();
  const isToday = date === today;
  const isFuture = date > today;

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
            <h2 className="text-lg font-bold">
              {isToday ? t.calendar.picker.todayTitle : displayDate}
            </h2>
            {isFuture && <p className="text-sm text-muted-foreground">{t.calendar.picker.futureDateMsg}</p>}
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
            <p>{t.calendar.picker.futureDateMsg}</p>
          </div>
        ) : (
          <>
            {currentOutfitId != null && (
              <div className="px-6 pt-4">
                <button
                  onClick={onRemove}
                  className="w-full flex items-center justify-center gap-2 text-sm text-destructive border border-destructive/30 rounded-xl py-2.5 hover:bg-destructive/5 transition-colors"
                  data-testid="button-remove-log"
                >
                  <Trash2 className="w-4 h-4" /> {t.calendar.picker.removeLog}
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
              {outfits.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">
                  <p>{t.calendar.picker.noOutfits}</p>
                  <p className="text-sm mt-1">{t.calendar.picker.noOutfitsHint}</p>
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
                      <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-secondary">
                        {outfit.clothes.length > 0 ? (
                          <OutfitThumb clothes={outfit.clothes.slice(0, 2)} />
                        ) : (
                          <div className="w-full h-full bg-primary/10" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm truncate">{outfit.name || t.outfits.untitled}</p>
                        {wornRecently && daysSince !== null && (
                          <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1 mt-0.5">
                            <AlertTriangle className="w-3 h-3" />
                            {t.calendar.picker.wornRecently(daysSince)}
                          </p>
                        )}
                        {!wornRecently && lastWorn && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {t.calendar.picker.lastWorn(diffDays(lastWorn, todayYMD()))}
                          </p>
                        )}
                        {!lastWorn && (
                          <p className="text-xs text-muted-foreground mt-0.5">{t.calendar.picker.neverWorn}</p>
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
  const { t } = useT();
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [pickerDate, setPickerDate] = useState<string | null>(null);
  const [detailOutfit, setDetailOutfit] = useState<any>(null);
  const [zoomedCloth, setZoomedCloth] = useState<any>(null);

  const { data: entries = [], isLoading } = useCalendar();
  const { data: outfits = [] } = useOutfits();
  const logMutation = useLogOutfit();
  const removeMutation = useRemoveLog();

  const entryByDate = useMemo(() => {
    const m: Record<string, CalendarEntry> = {};
    for (const e of entries) m[e.date] = e;
    return m;
  }, [entries]);

  const outfitClothesMap = useMemo(() => {
    const m: Record<number, Clothing[]> = {};
    for (const o of outfits) m[o.id] = o.clothes;
    return m;
  }, [outfits]);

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
    if (dayStr > today) return;
    const entry = entryByDate[dayStr];
    if (entry?.outfitId) {
      const outfit = outfits.find(o => o.id === entry.outfitId);
      if (outfit) { setDetailOutfit(outfit); return; }
    }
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

  return (
    <Layout title={t.calendar.title}>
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
              <p className="font-bold text-sm">{t.calendar.streak(streak)}</p>
              <p className="text-xs text-primary-foreground/80">{t.calendar.streakSubtitle}</p>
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
          {entryByDate[today] ? t.calendar.updateToday : t.calendar.logToday}
        </Button>

        {/* Month navigation */}
        <div className="flex items-center justify-between">
          <button
            onClick={prevMonth}
            className="p-2 rounded-full hover:bg-secondary transition-colors"
            aria-label={t.calendar.prevMonth}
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
            aria-label={t.calendar.nextMonth}
            data-testid="button-next-month"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Day-of-week headers */}
        <div className="grid grid-cols-7 gap-1 text-center">
          {t.calendar.weekdays.map(d => (
            <div key={d} className="text-[10px] font-semibold text-muted-foreground py-1">{d}</div>
          ))}

          {Array.from({ length: firstDay }).map((_, i) => (
            <div key={`empty-${i}`} />
          ))}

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
                {entry && clothes.length > 0 && (
                  <div className="absolute inset-0 opacity-80">
                    <OutfitThumb clothes={clothes} />
                  </div>
                )}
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
              <h3 className="font-bold text-sm">{t.calendar.repeatRadar}</h3>
              <span className="text-xs text-muted-foreground">{t.calendar.repeatRadarHint}</span>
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
                      <p className="font-semibold text-sm truncate">{outfit.name || t.outfits.untitled}</p>
                      <p className="text-xs text-amber-600 dark:text-amber-400">
                        {daysAgo === 0 ? t.calendar.wornToday : t.calendar.wornDaysAgo(daysAgo)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Empty placeholder */}
        {!isLoading && entries.length === 0 && (
          <div className="text-center py-6 px-4 bg-secondary/20 rounded-3xl border border-dashed border-border">
            <CalendarDays className="w-10 h-10 mx-auto mb-3 text-muted-foreground opacity-50" />
            <p className="text-sm text-muted-foreground">
              {t.calendar.empty} <strong>{t.calendar.emptyBold}</strong> {t.calendar.emptyEnd}
            </p>
          </div>
        )}
      </div>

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
    {/* Outfit Detail Modal */}
      <AnimatePresence>
        {detailOutfit && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/80 flex flex-col"
            onClick={() => setDetailOutfit(null)}
          >
            <div className="flex justify-between items-center p-4">
              <h2 className="text-white font-bold text-lg">{detailOutfit.name || "Outfit"}</h2>
              <button className="text-white p-2" onClick={() => setDetailOutfit(null)}><X className="w-6 h-6" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3" onClick={e => e.stopPropagation()}>
              {detailOutfit.clothes.map((c: any, i: number) => (
                <div key={i} className="bg-white/10 rounded-2xl p-3 flex gap-3 items-center cursor-pointer" onClick={() => setZoomedCloth(c)}>
                  <img src={c.imageUrl} className="w-20 h-20 object-cover rounded-xl" alt="" />
                  <div className="text-white">
                    <p className="font-semibold capitalize">{c.detectedType || c.category}</p>
                    <p className="text-sm text-white/70 capitalize">{c.color} · {c.style}</p>
                    {c.brand && <p className="text-sm text-white/70">{c.brand}</p>}
                    {c.fabric && <p className="text-sm text-white/70 capitalize">{c.fabric}</p>}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cloth Zoom Modal */}
      <AnimatePresence>
        {zoomedCloth && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-black/95 flex flex-col"
            onClick={() => setZoomedCloth(null)}
          >
            <button className="absolute top-4 right-4 text-white p-2 z-10" onClick={() => setZoomedCloth(null)}>
              <X className="w-6 h-6" />
            </button>
            <div className="flex-1 flex items-center justify-center p-4 overflow-hidden" onClick={e => e.stopPropagation()}>
              <img src={zoomedCloth.imageUrl} className="w-full object-contain rounded-2xl" style={{ touchAction: 'pinch-zoom', maxHeight: '65vh' }} alt="" />
            </div>
            <div className="p-6 text-white space-y-2" onClick={e => e.stopPropagation()}>
              <p className="font-bold text-xl capitalize">{zoomedCloth.detectedType || zoomedCloth.category}</p>
              <div className="flex flex-wrap gap-2">
                {zoomedCloth.color && <span className="bg-white/20 px-3 py-1 rounded-full text-sm capitalize">{zoomedCloth.color}</span>}
                {zoomedCloth.style && <span className="bg-white/20 px-3 py-1 rounded-full text-sm capitalize">{zoomedCloth.style}</span>}
                {zoomedCloth.brand && <span className="bg-white/20 px-3 py-1 rounded-full text-sm">{zoomedCloth.brand}</span>}
                {zoomedCloth.fabric && <span className="bg-white/20 px-3 py-1 rounded-full text-sm capitalize">{zoomedCloth.fabric}</span>}
                {zoomedCloth.season && <span className="bg-white/20 px-3 py-1 rounded-full text-sm capitalize">{zoomedCloth.season}</span>}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </Layout>
  );
}
