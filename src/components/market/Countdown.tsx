"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

export function Countdown({
  endsAt,
  className,
  compact,
}: {
  endsAt: number;
  className?: string;
  compact?: boolean;
}) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const initial = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, []);

  if (now === null) {
    return <span className={className}>—</span>;
  }

  const diff = Math.max(0, endsAt - now);
  if (diff <= 0) {
    return <span className={className}>Auction ended</span>;
  }

  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const mins = Math.floor((diff % 3_600_000) / 60_000);
  const secs = Math.floor((diff % 60_000) / 1000);

  let label: string;
  if (days > 0) label = `${days}d ${hours}h`;
  else if (hours > 0) label = `${hours}h ${mins}m`;
  else label = `${mins}m ${secs}s`;

  return (
    <span className={className}>
      <Clock className="mr-1 inline h-3 w-3" />
      {compact ? label : `${label} left`}
    </span>
  );
}
