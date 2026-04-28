import React, { useState } from 'react';
import { useTimer } from '../../store/timer';
import DotMatrixDisplay from '../../DotMatrixDisplay';
import ModeGlyph from '../ModeGlyph';
import { useGestures } from '../../hooks/useGestures';

function fmt(s) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export default function Pill({ openLogs }) {
  const t = useTimer();
  const cfg = useTimer((s) => s.profiles[s.profileId]);
  const m = cfg.modes[t.activeMode];
  const next = t.activeMode === 'A' ? 'B' : 'A';
  const target = m.seconds;
  const remaining = target - t.elapsed;
  const overrun = remaining < 0;
  const progress = Math.min(t.elapsed / target, 1);
  const [hover, setHover] = useState(false);

  const gestures = useGestures({
    onTap: () => t.togglePause(),
    onLongPress: () => openLogs && openLogs(),
    onSwipeUp: () => t.setSize('large'),
    onSwipeDown: () => t.setSize('slim'),
    onDragEnd: (dx) => {
      const sec = Math.max(0, Math.round(Math.abs(dx) * 5));
      if (sec > 0) t.setReminder(sec);
    },
  });

  return (
    <div className="pill" onContextMenu={(e) => { e.preventDefault(); t.cycleSize(); }}>
      <span
        className="pill-badge"
        role="button"
        tabIndex={0}
        aria-label={`switch to ${cfg.modes[next].name}`}
        onClick={(e) => { e.stopPropagation(); t.skip(); }}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t.skip(); } }}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
      >
        <ModeGlyph shape={hover ? cfg.modes[next].shape : m.shape} color={hover ? cfg.modes[next].color : m.color} active size={22} />
      </span>
      <div
        className="pill-display"
        {...gestures}
        role="button"
        tabIndex={0}
        aria-label={t.running ? 'pause' : 'play'}
        aria-pressed={!t.running}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t.togglePause(); } }}
        style={{ touchAction: 'none' }}
      >
        <DotMatrixDisplay text={fmt(Math.abs(remaining))} overrun={overrun} dotSize={4} gap={2} />
      </div>
      <button className="ctrl ctrl-main pill-main" onClick={t.togglePause} aria-label="pause-play">
        <svg className="ring" viewBox="0 0 60 60">
          <circle cx="30" cy="30" r="27" className="ring-bg" />
          <circle cx="30" cy="30" r="27" className="ring-fg"
            style={{
              strokeDasharray: 2 * Math.PI * 27,
              strokeDashoffset: 2 * Math.PI * 27 * (1 - progress),
            }}
          />
        </svg>
        {t.running ? <span className="icon-pause" /> : <span className="icon-play" />}
      </button>
    </div>
  );
}
