import { useEffect, useRef, useState } from 'react';

interface TimerProps {
  totalSeconds: number;
  onExpire: () => void;
  running: boolean;
}

export default function Timer({ totalSeconds, onExpire, running }: TimerProps) {
  const [remaining, setRemaining] = useState(totalSeconds);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const expiredRef = useRef(false);

  useEffect(() => {
    setRemaining(totalSeconds);
    expiredRef.current = false;
  }, [totalSeconds]);

  useEffect(() => {
    if (!running) return;
    intervalRef.current = setInterval(() => {
      setRemaining(prev => {
        if (prev <= 1) {
          clearInterval(intervalRef.current!);
          if (!expiredRef.current) {
            expiredRef.current = true;
            setTimeout(onExpire, 500);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current!);
  }, [running, onExpire]);

  const pct = remaining / totalSeconds;
  const radius = 28;
  const circ = 2 * Math.PI * radius;
  const dash = circ * pct;

  let color = '#22C55E';
  let textColor = 'text-green-500';
  let extraClass = '';
  if (pct < 0.5 && pct >= 0.1) {
    color = '#EAB308';
    textColor = 'text-yellow-500';
  } else if (pct < 0.1) {
    color = '#EF4444';
    textColor = 'text-red-500';
    extraClass = 'shake pulse-border';
  }

  return (
    <div className={`relative flex items-center justify-center w-16 h-16 ${extraClass}`}>
      <svg width="64" height="64" className="rotate-[-90deg]">
        <circle cx="32" cy="32" r={radius} stroke="#e5e7eb" strokeWidth="5" fill="none" />
        <circle
          cx="32" cy="32" r={radius}
          stroke={color}
          strokeWidth="5"
          fill="none"
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 0.5s linear' }}
        />
      </svg>
      <span className={`absolute text-lg font-bold ${textColor}`}>{remaining}</span>
    </div>
  );
}
