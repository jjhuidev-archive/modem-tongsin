"use client";

import { formatKstClock } from "@/lib/time";
import { useEffect, useState } from "react";

type Props = {
  className?: string;
};

export function SysClock({ className }: Props) {
  const [label, setLabel] = useState(() => formatKstClock());

  useEffect(() => {
    const tick = () => setLabel(formatKstClock());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <time className={className} suppressHydrationWarning>
      {label}
      <span aria-hidden> KST</span>
    </time>
  );
}