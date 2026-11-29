"use client";

import { motion, useReducedMotion } from "framer-motion";

/** Word-by-word reveal from blur, for gift notes. Screen readers get the plain sentence. */
export function KineticText({ text, className, delay = 0 }: { text: string; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  const parts = text.split(/(\s+)/);
  let w = 0;
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {parts.map((part, i) => {
          if (/^\s+$/.test(part)) return part;
          const n = w++;
          return (
            <motion.span
              key={i}
              className="inline-block"
              initial={reduce ? false : { opacity: 0, y: "0.35em", filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ delay: delay + n * 0.045, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            >
              {part}
            </motion.span>
          );
        })}
      </span>
    </span>
  );
}
