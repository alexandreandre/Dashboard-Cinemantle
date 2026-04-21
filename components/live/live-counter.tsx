"use client";

import { motion } from "framer-motion";

type LiveCounterProps = {
  value: number;
  format: (n: number) => string;
  className?: string;
};

export function LiveCounter({ value, format, className }: LiveCounterProps) {
  return (
    <motion.span
      key={value}
      className={className}
      initial={{ opacity: 0.55, y: 1 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
    >
      {format(value)}
    </motion.span>
  );
}
