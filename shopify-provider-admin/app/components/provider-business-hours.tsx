import { useMemo, useState } from "react";
import {
  defaultBusinessHours,
  copyBusinessHoursDay,
  parseBusinessHours,
  validateBusinessHours,
  WEEK_DAYS,
  type BusinessHours,
  type WeekDay,
} from "../models/business-hours";

const DAY_LABELS: Record<WeekDay, string> = {
  monday: "Lunes", tuesday: "Martes", wednesday: "Miércoles", thursday: "Jueves",
  friday: "Viernes", saturday: "Sábado", sunday: "Domingo",
};
const TIMEZONES = ["America/Lima", "Europe/Madrid"];

export function ProviderBusinessHours({ value, country, disabled }: { value: string; country: string; disabled?: boolean }) {
  const fallbackTimezone = country.toLocaleLowerCase("es").includes("espa") ? "Europe/Madrid" : "America/Lima";
  const storedHours = parseBusinessHours(value);
  const [hours, setHours] = useState<BusinessHours>(() => storedHours || defaultBusinessHours(fallbackTimezone));
  const [configured, setConfigured] = useState(Boolean(storedHours));
  const [copyFrom, setCopyFrom] = useState<WeekDay>("monday");
  const [targets, setTargets] = useState<WeekDay[]>(["tuesday", "wednesday", "thursday", "friday"]);
  const errors = useMemo(() => configured ? validateBusinessHours(hours) : [], [configured, hours]);
  const hasStructuredHours = Boolean(storedHours);

  const update = (updater: (current: BusinessHours) => BusinessHours) => {
    setConfigured(true);
    setHours((current) => updater(current));
  };
  const updateDay = (day: WeekDay, updater: (current: BusinessHoursDay) => BusinessHoursDay) => update((current) => ({
    ...current,
    weekly_hours: { ...current.weekly_hours, [day]: updater(current.weekly_hours[day]) },
  }));
  const setStatus = (day: WeekDay, checked: boolean) => updateDay(day, (current) => checked
    ? { status: "open", intervals: current.intervals.length ? current.intervals : [{ start: "09:00", end: "18:00", ends_next_day: false }] }
    : { status: "closed", intervals: [] });
  const setAllDay = (day: WeekDay, checked: boolean) => updateDay(day, (current) => checked
    ? { status: "open_24h", intervals: [] }
    : { status: "open", intervals: [{ start: "09:00", end: "18:00", ends_next_day: false }] });
  const copy = (days: WeekDay[]) => update((current) => copyBusinessHoursDay(current, copyFrom, days));

  return <section style={section} aria-labelledby="business-hours-heading">
    <style>{`@media (max-width: 640px) {
      .provider-hours-header { display: none !important; }
      .provider-hours-row { grid-template-columns: 1fr !important; gap: 9px !important; }
    }`}</style>
    <input name="businessHours" type="hidden" value={configured ? JSON.stringify(hours) : ""} readOnly />
    <h2 id="business-hours-heading" style={{ margin: 0, fontSize: 27 }}>Horario de atención</h2>
    <p style={subtitle}>Configura cuándo está abierto tu taller. Los horarios comerciales no limitan las compras online.</p>
    {!hasStructuredHours && value.trim() ? <p style={legacyNotice}>El horario anterior se conserva sin cambios. Configura y guarda este horario estructurado para usarlo en adelante.</p> : null}
    <div style={toolbar}>
      <label style={compactLabel}>Zona horaria
        <select value={hours.timezone} onChange={(event) => update((current) => ({ ...current, timezone: event.target.value }))} disabled={disabled} style={select}>
          {TIMEZONES.map((timezone) => <option key={timezone} value={timezone}>{timezone}</option>)}
        </select>
      </label>
      <label style={compactLabel}>Copiar horario de
        <select value={copyFrom} onChange={(event) => setCopyFrom(event.target.value as WeekDay)} disabled={disabled} style={select}>
          {WEEK_DAYS.map((day) => <option key={day} value={day}>{DAY_LABELS[day]}</option>)}
        </select>
      </label>
      <button type="button" onClick={() => copy(["monday", "tuesday", "wednesday", "thursday", "friday"])} disabled={disabled} style={secondaryButton}>Copiar a lunes–viernes</button>
      <button type="button" onClick={() => copy([...WEEK_DAYS])} disabled={disabled} style={secondaryButton}>Copiar a toda la semana</button>
    </div>
    <div style={targetRow} aria-label="Días de destino para copiar horario">
      {WEEK_DAYS.map((day) => <label key={day} style={targetLabel}><input type="checkbox" checked={targets.includes(day)} disabled={disabled || day === copyFrom} onChange={() => setTargets((current) => current.includes(day) ? current.filter((item) => item !== day) : [...current, day])} />{DAY_LABELS[day]}</label>)}
      <button type="button" onClick={() => copy(targets)} disabled={disabled || !targets.length} style={secondaryButton}>Copiar a días seleccionados</button>
    </div>
    <div style={table}>
      <div className="provider-hours-header" style={{ ...row, ...headerRow }}><strong>Día</strong><strong>Abierto</strong><strong>Tramos</strong></div>
      {WEEK_DAYS.map((day) => {
        const schedule = hours.weekly_hours[day];
        const open = schedule.status !== "closed";
        return <div key={day} className="provider-hours-row" style={row}>
          <strong>{DAY_LABELS[day]}</strong>
          <label style={toggleLabel}><input type="checkbox" checked={open} onChange={(event) => setStatus(day, event.target.checked)} disabled={disabled} /><span style={toggle(open)} aria-hidden="true"><span style={thumb(open)} /></span><span>{open ? "Abierto" : "Cerrado"}</span></label>
          <div style={intervals}>
            {schedule.status === "closed" ? <span style={closed}>Cerrado</span> : schedule.status === "open_24h" ? <div style={intervalRow}><span style={allDay}>24 horas</span><button type="button" onClick={() => setAllDay(day, false)} disabled={disabled} style={linkButton}>Cambiar a tramos</button></div> : <>
              {schedule.intervals.map((interval, index) => <div key={`${day}-${index}`} style={intervalRow}>
                <input aria-label={`Inicio de ${DAY_LABELS[day]}, tramo ${index + 1}`} type="time" value={interval.start} onChange={(event) => updateDay(day, (current) => ({ ...current, intervals: current.intervals.map((item, itemIndex) => itemIndex === index ? { ...item, start: event.target.value, ends_next_day: item.end < event.target.value } : item) }))} disabled={disabled} style={timeInput} />
                <span>a</span>
                <input aria-label={`Fin de ${DAY_LABELS[day]}, tramo ${index + 1}`} type="time" value={interval.end} onChange={(event) => updateDay(day, (current) => ({ ...current, intervals: current.intervals.map((item, itemIndex) => itemIndex === index ? { ...item, end: event.target.value, ends_next_day: event.target.value < item.start } : item) }))} disabled={disabled} style={timeInput} />
                <label style={nextDay}><input type="checkbox" checked={interval.ends_next_day} onChange={(event) => updateDay(day, (current) => ({ ...current, intervals: current.intervals.map((item, itemIndex) => itemIndex === index ? { ...item, ends_next_day: event.target.checked } : item) }))} disabled={disabled} />Termina al día siguiente</label>
                <button type="button" aria-label={`Eliminar tramo ${index + 1} de ${DAY_LABELS[day]}`} onClick={() => updateDay(day, (current) => ({ ...current, intervals: current.intervals.filter((_, itemIndex) => itemIndex !== index) }))} disabled={disabled} style={deleteButton}>Eliminar</button>
              </div>)}
              <div style={actions}><button type="button" onClick={() => updateDay(day, (current) => ({ ...current, intervals: [...current.intervals, { start: "09:00", end: "18:00", ends_next_day: false }] }))} disabled={disabled} style={linkButton}>+ Añadir tramo</button><button type="button" onClick={() => setAllDay(day, true)} disabled={disabled} style={linkButton}>24 horas</button></div>
            </>}
          </div>
        </div>;
      })}
    </div>
    {errors.length ? <div role="alert" style={errorBox}><strong>Revisa el horario:</strong><ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>{errors.map((error) => <li key={error}>{error}</li>)}</ul></div> : <p role="status" style={valid}>{configured ? "Horario válido. Se guardará junto con el perfil." : "Horario aún no configurado. El valor anterior, si existe, se conserva."}</p>}
  </section>;
}

const section = { marginTop: 24, padding: 20, border: "1px solid #d9e2ec", borderRadius: 16, background: "#fff" };
const subtitle = { margin: "6px 0 16px", color: "#52667a" };
const legacyNotice = { margin: "0 0 16px", padding: 10, borderRadius: 8, color: "#6b4f00", background: "#fff7d6" };
const toolbar = { display: "flex", flexWrap: "wrap" as const, gap: 10, alignItems: "end", marginBottom: 10 };
const compactLabel = { display: "grid", gap: 4, fontSize: 13, fontWeight: 700 };
const select = { padding: "9px 10px", border: "1px solid #9fb3c8", borderRadius: 8, font: "inherit", background: "white" };
const secondaryButton = { padding: "9px 11px", border: "1px solid #9fb3c8", borderRadius: 8, background: "white", color: "#102a43", font: "inherit", fontWeight: 700, cursor: "pointer" };
const targetRow = { display: "flex", flexWrap: "wrap" as const, gap: 8, alignItems: "center", marginBottom: 16 };
const targetLabel = { fontSize: 13, whiteSpace: "nowrap" as const };
const table = { border: "1px solid #d9e2ec", borderRadius: 10, overflow: "hidden" };
const row = { display: "grid", gridTemplateColumns: "minmax(90px, .7fr) minmax(150px, 1fr) minmax(300px, 3fr)", gap: 12, alignItems: "start", padding: "12px", borderTop: "1px solid #e6edf5" };
const headerRow = { borderTop: 0, background: "#f3f6fa", alignItems: "center" };
const toggleLabel = { display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 600, cursor: "pointer" };
const toggle = (checked: boolean) => ({ width: 38, height: 22, padding: 2, borderRadius: 99, background: checked ? "#0b5fff" : "#9fb3c8", display: "inline-flex", justifyContent: checked ? "flex-end" : "flex-start", boxSizing: "border-box" as const });
const thumb = (_checked: boolean) => ({ width: 18, height: 18, borderRadius: "50%", background: "white" });
const intervals = { display: "grid", gap: 8 };
const intervalRow = { display: "flex", flexWrap: "wrap" as const, gap: 8, alignItems: "center" };
const timeInput = { padding: 8, border: "1px solid #b7c5d3", borderRadius: 7, font: "inherit" };
const nextDay = { fontSize: 12, display: "flex", alignItems: "center", gap: 4 };
const deleteButton = { border: 0, background: "transparent", color: "#b42318", font: "inherit", cursor: "pointer", padding: 4 };
const linkButton = { border: 0, background: "transparent", color: "#0b5fff", font: "inherit", fontWeight: 700, cursor: "pointer", padding: 2 };
const actions = { display: "flex", gap: 14, flexWrap: "wrap" as const };
const closed = { padding: "7px 10px", borderRadius: 7, background: "#f1f4f8", color: "#52667a", fontWeight: 700, width: "fit-content" };
const allDay = { padding: "7px 10px", borderRadius: 7, background: "#e7f7ec", color: "#16803c", fontWeight: 700 };
const errorBox = { marginTop: 14, padding: 12, borderRadius: 8, background: "#fff1f0", color: "#b42318" };
const valid = { margin: "14px 0 0", color: "#16803c", fontWeight: 600 };
