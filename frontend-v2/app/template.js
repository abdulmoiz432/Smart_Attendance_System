"use client";
import { motion } from "framer-motion";

// Short slide-and-depth transition between pages
export default function Template({ children }) {
  return (
    <div style={{ perspective: 1200 }}>
      <motion.div initial={{ opacity: 0, y: 14, rotateX: 2 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ duration: 0.28, ease: "easeOut" }} style={{ transformOrigin: "50% 0%" }}>
        {children}
      </motion.div>
    </div>
  );
}
