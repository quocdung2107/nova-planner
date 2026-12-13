// Static Tailwind class maps for habit colors. Keys are the values stored in
// habits.color — classes must be written out in full so Tailwind can see them.
//
// GĐ5 palette: tuned toward the starlight-violet brand — softer 400-level
// hues instead of saturated 500s, violet first (the default for new habits),
// and sky dropped from the picker (near-duplicate of cyan).
//
// Backward compatibility: habits saved with the old keys (emerald/sky/cyan)
// must keep rendering, so LEGACY_HABIT_COLORS still resolves them. Legacy
// keys are only missing from the picker (HABIT_COLOR_KEYS); editing such a
// habit keeps its color unless the user picks a new one.
export interface HabitColorClasses {
  label: string
  dot: string        // small color dot
  swatch: string     // color-picker swatch button
  filled: string     // filled day circle (done)
  heat: string       // filled heatmap cell (done)
}

export const DEFAULT_HABIT_COLOR = "violet"

/** Colors offered in the picker, brand violet first. */
export const HABIT_COLORS: Record<string, HabitColorClasses> = {
  violet: { label: "Violet", dot: "bg-violet-400", swatch: "bg-violet-400", filled: "bg-violet-400 text-white border-violet-400", heat: "bg-violet-400" },
  cyan:   { label: "Cyan",   dot: "bg-cyan-400",   swatch: "bg-cyan-400",   filled: "bg-cyan-400 text-white border-cyan-400",     heat: "bg-cyan-400" },
  teal:   { label: "Teal",   dot: "bg-teal-400",   swatch: "bg-teal-400",   filled: "bg-teal-400 text-white border-teal-400",     heat: "bg-teal-400" },
  amber:  { label: "Amber",  dot: "bg-amber-400",  swatch: "bg-amber-400",  filled: "bg-amber-400 text-white border-amber-400",   heat: "bg-amber-400" },
  rose:   { label: "Rose",   dot: "bg-rose-400",   swatch: "bg-rose-400",   filled: "bg-rose-400 text-white border-rose-400",     heat: "bg-rose-400" },
  fuchsia:{ label: "Fuchsia",dot: "bg-fuchsia-400",swatch: "bg-fuchsia-400",filled: "bg-fuchsia-400 text-white border-fuchsia-400",heat: "bg-fuchsia-400" },
}

/** Pre-GĐ5 keys still stored on existing habits — resolve, don't offer. */
const LEGACY_HABIT_COLORS: Record<string, HabitColorClasses> = {
  emerald: { label: "Emerald", dot: "bg-emerald-500", swatch: "bg-emerald-500", filled: "bg-emerald-500 text-white border-emerald-500", heat: "bg-emerald-500" },
  sky:     { label: "Sky",     dot: "bg-sky-500",     swatch: "bg-sky-500",     filled: "bg-sky-500 text-white border-sky-500",         heat: "bg-sky-500" },
}

export const HABIT_COLOR_KEYS = Object.keys(HABIT_COLORS)

export function habitColor(color: string): HabitColorClasses {
  return HABIT_COLORS[color] ?? LEGACY_HABIT_COLORS[color] ?? HABIT_COLORS[DEFAULT_HABIT_COLOR]
}
