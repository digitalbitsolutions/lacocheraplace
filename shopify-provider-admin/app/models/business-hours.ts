export const BUSINESS_HOURS_SCHEMA_VERSION = 1;

export const WEEK_DAYS = [
  "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
] as const;

export type WeekDay = (typeof WEEK_DAYS)[number];
export type DayStatus = "open" | "closed" | "open_24h";

export type BusinessHoursInterval = {
  start: string;
  end: string;
  ends_next_day: boolean;
};

export type BusinessHoursDay = {
  status: DayStatus;
  intervals: BusinessHoursInterval[];
};

export type BusinessHours = {
  schema_version: typeof BUSINESS_HOURS_SCHEMA_VERSION;
  timezone: string;
  weekly_hours: Record<WeekDay, BusinessHoursDay>;
};

const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const TIMEZONES = new Set(Intl.supportedValuesOf("timeZone"));

export function defaultBusinessHours(timezone = "America/Lima"): BusinessHours {
  return {
    schema_version: BUSINESS_HOURS_SCHEMA_VERSION,
    timezone,
    weekly_hours: Object.fromEntries(
      WEEK_DAYS.map((day) => [day, { status: "closed", intervals: [] }]),
    ) as Record<WeekDay, BusinessHoursDay>,
  };
}

export function copyBusinessHoursDay(hours: BusinessHours, source: WeekDay, targets: WeekDay[]) {
  const copy = (day: BusinessHoursDay): BusinessHoursDay => ({ ...day, intervals: day.intervals.map((interval) => ({ ...interval })) });
  const sourceDay = copy(hours.weekly_hours[source]);
  return {
    ...hours,
    weekly_hours: {
      ...hours.weekly_hours,
      ...Object.fromEntries(targets.filter((day) => day !== source).map((day) => [day, copy(sourceDay)])),
    },
  };
}

function minutes(value: string) {
  const [hours, mins] = value.split(":").map(Number);
  return hours * 60 + mins;
}

function isWeekDay(value: string): value is WeekDay {
  return (WEEK_DAYS as readonly string[]).includes(value);
}

export function validateBusinessHours(value: unknown): string[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return ["El horario debe ser un objeto JSON."];
  const hours = value as Partial<BusinessHours>;
  const errors: string[] = [];
  if (hours.schema_version !== BUSINESS_HOURS_SCHEMA_VERSION) errors.push("La versión del horario no es compatible.");
  if (typeof hours.timezone !== "string" || !TIMEZONES.has(hours.timezone)) errors.push("Selecciona una zona horaria IANA válida.");
  if (!hours.weekly_hours || typeof hours.weekly_hours !== "object" || Array.isArray(hours.weekly_hours)) {
    return [...errors, "Debes configurar los siete días de la semana."];
  }

  const weekly = hours.weekly_hours as Record<string, unknown>;
  const keys = Object.keys(weekly);
  if (keys.length !== WEEK_DAYS.length || keys.some((key) => !isWeekDay(key))) errors.push("El horario debe incluir exactamente los siete días.");

  const absoluteIntervals: Array<{ start: number; end: number; label: string }> = [];
  for (const [dayIndex, day] of WEEK_DAYS.entries()) {
    const schedule = weekly[day] as Partial<BusinessHoursDay> | undefined;
    if (!schedule || typeof schedule !== "object" || Array.isArray(schedule)) {
      errors.push(`Falta la configuración de ${day}.`);
      continue;
    }
    if (!["open", "closed", "open_24h"].includes(String(schedule.status)) || !Array.isArray(schedule.intervals)) {
      errors.push(`La configuración de ${day} no es válida.`);
      continue;
    }
    if (schedule.status === "closed" && schedule.intervals.length) errors.push(`${day} está cerrado y no puede tener tramos.`);
    if (schedule.status === "open_24h" && schedule.intervals.length) errors.push(`${day} es de 24 horas y no puede tener tramos.`);
    if (schedule.status === "open" && !schedule.intervals.length) errors.push(`${day} debe tener al menos un tramo.`);

    const seen = new Set<string>();
    for (const [index, interval] of schedule.intervals.entries()) {
      if (!interval || typeof interval !== "object" || Array.isArray(interval)) {
        errors.push(`El tramo ${index + 1} de ${day} no es válido.`);
        continue;
      }
      const item = interval as Partial<BusinessHoursInterval>;
      if (!TIME_PATTERN.test(String(item.start)) || !TIME_PATTERN.test(String(item.end)) || typeof item.ends_next_day !== "boolean") {
        errors.push(`El tramo ${index + 1} de ${day} debe usar horas HH:mm.`);
        continue;
      }
      const start = minutes(item.start!);
      const end = minutes(item.end!);
      if (start === end) {
        errors.push(`El tramo ${index + 1} de ${day} no puede tener duración cero.`);
        continue;
      }
      if (item.ends_next_day !== (end < start)) {
        errors.push(`Indica correctamente si el tramo ${index + 1} de ${day} termina al día siguiente.`);
        continue;
      }
      const signature = `${item.start}-${item.end}-${item.ends_next_day}`;
      if (seen.has(signature)) errors.push(`${day} tiene tramos duplicados.`);
      seen.add(signature);
      const absoluteStart = dayIndex * 1440 + start;
      absoluteIntervals.push({ start: absoluteStart, end: absoluteStart + (item.ends_next_day ? end + 1440 - start : end - start), label: day });
    }
    if (schedule.status === "open_24h") absoluteIntervals.push({ start: dayIndex * 1440, end: (dayIndex + 1) * 1440, label: day });
  }

  for (let i = 0; i < absoluteIntervals.length; i += 1) {
    for (let j = i + 1; j < absoluteIntervals.length; j += 1) {
      const a = absoluteIntervals[i];
      const b = absoluteIntervals[j];
      const overlaps = (left: typeof a, right: typeof b) => left.start < right.end && right.start < left.end;
      if (overlaps(a, b) || overlaps(a, { ...b, start: b.start + 10080, end: b.end + 10080 }) || overlaps({ ...a, start: a.start + 10080, end: a.end + 10080 }, b)) {
        errors.push(`Hay tramos solapados entre ${a.label} y ${b.label}.`);
      }
    }
  }
  return [...new Set(errors)];
}

export function parseBusinessHours(raw: string): BusinessHours | null {
  if (!raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw);
    return validateBusinessHours(parsed).length ? null : parsed as BusinessHours;
  } catch {
    return null;
  }
}

type LegacyOpeningHours = {
  version?: unknown;
  timezone?: unknown;
  days?: Array<{
    day?: unknown;
    enabled?: unknown;
    periods?: Array<{ opens?: unknown; closes?: unknown }>;
  }>;
};

/** Converts the public-registration JSON into the current business_hours contract. */
export function parseLegacyOpeningHours(raw: string): BusinessHours | null {
  if (!raw.trim()) return null;
  try {
    const legacy = JSON.parse(raw) as LegacyOpeningHours;
    if (!Array.isArray(legacy.days)) return null;
    const timezone = typeof legacy.timezone === "string" && TIMEZONES.has(legacy.timezone)
      ? legacy.timezone
      : "America/Lima";
    const byDay = new Map(legacy.days
      .filter((entry) => entry && typeof entry.day === "string" && isWeekDay(entry.day))
      .map((entry) => [entry.day as WeekDay, entry]));
    if (byDay.size !== WEEK_DAYS.length) return null;
    const weeklyHours = Object.fromEntries(WEEK_DAYS.map((day) => {
      const entry = byDay.get(day)!;
      if (entry.enabled !== true) return [day, { status: "closed", intervals: [] }];
      const intervals = (Array.isArray(entry.periods) ? entry.periods : []).map((period) => ({
        start: String(period.opens || ""),
        end: String(period.closes || ""),
        ends_next_day: false,
      }));
      return [day, { status: "open", intervals }];
    })) as Record<WeekDay, BusinessHoursDay>;
    const converted: BusinessHours = { schema_version: BUSINESS_HOURS_SCHEMA_VERSION, timezone, weekly_hours: weeklyHours };
    return validateBusinessHours(converted).length ? null : converted;
  } catch {
    return null;
  }
}

export function resolveBusinessHours(businessHours: string, openingHours = ""): BusinessHours | null {
  return parseBusinessHours(businessHours) || parseLegacyOpeningHours(openingHours);
}

export function assertBusinessHours(raw: string) {
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { throw new Error("El horario estructurado no contiene JSON válido."); }
  const errors = validateBusinessHours(parsed);
  if (errors.length) throw new Error(errors[0]);
  return parsed as BusinessHours;
}
