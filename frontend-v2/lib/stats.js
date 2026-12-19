import { pct, shortDate, fmtDate } from "./utils";

export const isPresent = (s) => s === "P" || s === "L";
export const classStudents = (db, classId, activeOnly = true) => db.students.filter((s) => s.classId === classId && (!activeOnly || s.active));
export const classSessions = (db, classId) => db.sessions.filter((s) => s.classId === classId).sort((a, b) => a.date.localeCompare(b.date));
export const teacherName = (db, id) => db.users.find((u) => u.id === id)?.name || "Unassigned";

export function sessionStat(s) {
  const v = Object.values(s.records);
  const present = v.filter(isPresent).length;
  return { present, absent: v.length - present, total: v.length, pct: pct(present, v.length) };
}

export function studentStats(db, classId, sessions = classSessions(db, classId)) {
  return classStudents(db, classId).map((st) => {
    let p = 0, l = 0, a = 0, total = 0;
    for (const s of sessions) {
      const v = s.records[st.id];
      if (!v) continue;
      total++;
      if (v === "P") p++; else if (v === "L") l++; else a++;
    }
    return { student: st, present: p + l, late: l, absent: a, total, pct: pct(p + l, total) };
  });
}

export function classStat(db, classId) {
  let present = 0, total = 0;
  const sessions = classSessions(db, classId);
  for (const s of sessions) { const x = sessionStat(s); present += x.present; total += x.total; }
  return { students: classStudents(db, classId).length, sessions: sessions.length, pct: pct(present, total) };
}

export function overallPct(db, classIds) {
  let present = 0, total = 0;
  for (const s of db.sessions) {
    if (classIds && !classIds.includes(s.classId)) continue;
    const x = sessionStat(s); present += x.present; total += x.total;
  }
  return pct(present, total);
}

const monday = (d) => { const x = new Date(d + "T00:00:00"); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.toISOString().slice(0, 10); };

export function series(db, { classIds, from, to, group = "day" } = {}) {
  const map = {};
  for (const s of db.sessions) {
    if (classIds && !classIds.includes(s.classId)) continue;
    if (from && s.date < from) continue;
    if (to && s.date > to) continue;
    const key = group === "day" ? s.date : group === "week" ? monday(s.date) : s.date.slice(0, 7);
    const x = sessionStat(s);
    const m = (map[key] ||= { key, present: 0, total: 0 });
    m.present += x.present; m.total += x.total;
  }
  return Object.values(map).sort((a, b) => a.key.localeCompare(b.key)).map((m) => ({
    key: m.key, pct: pct(m.present, m.total),
    label: group === "month" ? new Date(m.key + "-01T00:00:00").toLocaleDateString("en-GB", { month: "short", year: "2-digit" }) : group === "week" ? "Wk " + shortDate(m.key) : shortDate(m.key),
  }));
}

export function allStudentStats(db, classIds, range = {}) {
  return classIds.flatMap((id) => {
    const sessions = classSessions(db, id).filter((s) => (!range.from || s.date >= range.from) && (!range.to || s.date <= range.to));
    return studentStats(db, id, sessions).map((x) => ({ ...x, classId: id }));
  });
}

export function distribution(rows) {
  const bands = [["Below 60%", 0, 60], ["60-74%", 60, 75], ["75-89%", 75, 90], ["90-100%", 90, 101]];
  return bands.map(([name, lo, hi]) => ({ name, value: rows.filter((x) => x.total && x.pct >= lo && x.pct < hi).length }));
}

export { fmtDate };
