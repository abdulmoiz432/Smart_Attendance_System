"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, AlertTriangle, Info } from "lucide-react";

const Ctx = createContext(() => {});
export const useToast = () => useContext(Ctx);
const ICON = { success: CheckCircle2, error: AlertTriangle, info: Info };
const TONE = { success: "text-ok", error: "text-bad", info: "text-primary" };

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const toast = useCallback((title, type = "success", text) => {
    const id = Math.random();
    setItems((x) => [...x, { id, title, type, text }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 3800);
  }, []);
  useEffect(() => {
    const h = (e) => toast(e.detail.title, e.detail.type, e.detail.text);
    window.addEventListener("attendiq-toast", h);
    return () => window.removeEventListener("attendiq-toast", h);
  }, [toast]);
  return (
    <Ctx.Provider value={toast}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(92vw,22rem)] flex-col gap-2">
        <AnimatePresence>
          {items.map((t) => {
            const I = ICON[t.type];
            return (
              <motion.div key={t.id} layout initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} className="pointer-events-auto flex gap-3 rounded-xl border border-line bg-surface p-3.5 shadow-card">
                <I className={`mt-0.5 h-5 w-5 shrink-0 ${TONE[t.type]}`} />
                <div className="text-sm"><p className="font-medium text-ink">{t.title}</p>{t.text && <p className="mt-0.5 text-soft">{t.text}</p>}</div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}
