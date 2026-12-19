export const cn = (...a) => a.filter(Boolean).join(" ");
export const uid = (p = "id") => `${p}-${Math.random().toString(36).slice(2, 9)}`;
export const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
export const className = (c) => `${c.program}-${c.semester}-${c.section}`;
export const initials = (n = "") => n.replace(/^(dr|mr|ms|mrs|prof)\.?\s+/i, "").split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

export function iso(d = new Date()) {
  const x = new Date(d);
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 10);
}
export const fmtDate = (s, o = { day: "numeric", month: "short", year: "numeric" }) => new Date(s + "T00:00:00").toLocaleDateString("en-GB", o);
export const shortDate = (s) => fmtDate(s, { day: "numeric", month: "short" });

export function timeAgo(ts) {
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.round(h / 24)} d ago`;
}

export function downloadCsv(name, rows) {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const blob = new Blob([rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

export function parseCsv(text) {
  return text.split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split(",").map((c) => c.trim().replace(/^"|"$/g, "")));
}

// Shrinks photos so many of them fit in localStorage.
export function resizeImage(src, max = 320) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL("image/jpeg", 0.75));
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}
export const readFile = (file) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file);
});
