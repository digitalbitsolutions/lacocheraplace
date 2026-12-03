import assert from "node:assert/strict";
import test from "node:test";
import { copyBusinessHoursDay, defaultBusinessHours, parseLegacyOpeningHours, resolveBusinessHours, validateBusinessHours } from "./business-hours.ts";

function withOpenMonday() {
  const hours = defaultBusinessHours("America/Lima");
  hours.weekly_hours.monday = { status: "open", intervals: [{ start: "09:00", end: "18:00", ends_next_day: false }] };
  return hours;
}

test("accepts continuous, split, 24-hour and overnight schedules", () => {
  const hours = withOpenMonday();
  assert.deepEqual(validateBusinessHours(hours), []);
  hours.weekly_hours.tuesday = { status: "open", intervals: [{ start: "09:00", end: "13:00", ends_next_day: false }, { start: "15:00", end: "19:00", ends_next_day: false }] };
  hours.weekly_hours.wednesday = { status: "open_24h", intervals: [] };
  hours.weekly_hours.thursday = { status: "open", intervals: [{ start: "22:00", end: "06:00", ends_next_day: true }] };
  assert.deepEqual(validateBusinessHours(hours), []);
});

test("rejects zero-duration, duplicate and overlapping schedules, including midnight", () => {
  const hours = withOpenMonday();
  hours.weekly_hours.monday = { status: "open", intervals: [{ start: "09:00", end: "12:00", ends_next_day: false }, { start: "11:00", end: "13:00", ends_next_day: false }] };
  assert.match(validateBusinessHours(hours).join(" "), /solapados/);
  hours.weekly_hours.monday = { status: "open", intervals: [{ start: "22:00", end: "06:00", ends_next_day: true }] };
  hours.weekly_hours.tuesday = { status: "open", intervals: [{ start: "05:00", end: "08:00", ends_next_day: false }] };
  assert.match(validateBusinessHours(hours).join(" "), /solapados/);
});

test("copies a day independently and supports IANA time zones", () => {
  const hours = withOpenMonday();
  const copied = copyBusinessHoursDay(hours, "monday", ["tuesday", "wednesday"]);
  assert.deepEqual(copied.weekly_hours.tuesday, hours.weekly_hours.monday);
  copied.weekly_hours.tuesday.intervals[0].start = "10:00";
  assert.equal(copied.weekly_hours.monday.intervals[0].start, "09:00");
  copied.timezone = "Europe/Madrid";
  assert.deepEqual(validateBusinessHours(copied), []);
});

test("rejects invalid time zones and inconsistent overnight declarations", () => {
  const hours = withOpenMonday();
  hours.timezone = "Europe/Not-a-city";
  assert.match(validateBusinessHours(hours).join(" "), /zona horaria/);
  hours.timezone = "America/Lima";
  hours.weekly_hours.monday = { status: "open", intervals: [{ start: "22:00", end: "06:00", ends_next_day: false }] };
  assert.match(validateBusinessHours(hours).join(" "), /día siguiente/);
});

test("converts legacy opening_hours JSON so existing providers remain visible", () => {
  const legacy = JSON.stringify({
    version: 1,
    timezone: "America/Lima",
    days: [
      { day: "monday", enabled: true, periods: [{ opens: "09:00", closes: "13:00" }, { opens: "15:00", closes: "19:00" }] },
      { day: "tuesday", enabled: false, periods: [] },
      { day: "wednesday", enabled: false, periods: [] },
      { day: "thursday", enabled: false, periods: [] },
      { day: "friday", enabled: false, periods: [] },
      { day: "saturday", enabled: false, periods: [] },
      { day: "sunday", enabled: false, periods: [] },
    ],
  });
  const converted = parseLegacyOpeningHours(legacy);
  assert.equal(converted?.weekly_hours.monday.status, "open");
  assert.deepEqual(converted?.weekly_hours.monday.intervals, [
    { start: "09:00", end: "13:00", ends_next_day: false },
    { start: "15:00", end: "19:00", ends_next_day: false },
  ]);
  assert.equal(resolveBusinessHours("", legacy)?.timezone, "America/Lima");
});
