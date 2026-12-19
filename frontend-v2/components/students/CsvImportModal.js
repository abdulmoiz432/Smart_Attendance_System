"use client";
import { useState } from "react";
import { FileUp } from "lucide-react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { importStudents } from "@/lib/services/admin";
import { parseCsv } from "@/lib/utils";

export default function CsvImportModal({ open, onClose, classId }) {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const read = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const data = parseCsv(await f.text());
    setRows(data.filter((r, i) => !(i === 0 && /roll/i.test(r[0]))));
  };
  const run = async () => {
    const r = await importStudents(classId, rows);
    if (r.ok === false) return;
    toast(`${r.added} students imported`, r.skipped.length ? "info" : "success", r.skipped.length ? `${r.skipped.length} skipped (duplicate or incomplete): ${r.skipped.slice(0, 4).join(", ")}` : undefined);
    setRows([]); onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title="Import students from CSV" subtitle="Two columns: roll number, full name. Photos can be added afterwards."
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button disabled={!rows.length} onClick={run}>Import {rows.length || ""} students</Button></>}>
      <label className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed border-line px-4 py-8 text-soft hover:border-primary hover:text-primary">
        <FileUp className="h-6 w-6" /><span className="text-sm font-medium">Choose a .csv file</span>
        <input type="file" accept=".csv,text/csv" hidden onChange={read} />
      </label>
      {rows.length > 0 && (
        <div className="mt-4 max-h-48 overflow-y-auto rounded-lg border border-line">
          <table className="w-full text-sm"><tbody>{rows.slice(0, 50).map((r, i) => <tr key={i} className="border-b border-line last:border-0"><td className="px-3 py-1.5 tabular text-soft">{r[0]}</td><td className="px-3 py-1.5 text-ink">{r[1]}</td></tr>)}</tbody></table>
        </div>
      )}
    </Modal>
  );
}
