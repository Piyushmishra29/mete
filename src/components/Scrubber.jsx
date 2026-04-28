import React, { useRef } from 'react';

export default function Scrubber({ value, min = 60, max = 7200, step = 60, onChange, format }) {
  const ref = useRef(null);
  const handle = (e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const raw = min + pct * (max - min);
    const snapped = Math.round(raw / step) * step;
    onChange(snapped);
  };
  const onPointerDown = (e) => {
    handle(e);
    e.target.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (e.buttons) handle(e);
  };
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="scrub" ref={ref} onPointerDown={onPointerDown} onPointerMove={onPointerMove}>
      <div className="scrub__fill" style={{ width: `${pct}%` }} />
      <div className="scrub__val">{format ? format(value) : value}</div>
    </div>
  );
}
