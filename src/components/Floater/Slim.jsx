import React, { useState } from 'react';
import { useTimer } from '../../store/timer';
import DotMatrixDisplay from '../../DotMatrixDisplay';
import ModeGlyph from '../ModeGlyph';
import { PosBadge } from '../Badges';
import { useGestures } from '../../hooks/useGestures';

function fmt(s) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export default function Slim({ openLogs }) {
  const t = useTimer();
  const cfg = useTimer((s) => s.profiles[s.profileId]);
  const mode = cfg.modes[t.activeMode];
  const next = t.activeMode === 'A' ? 'B' : 'A';
  const target = mode.seconds;
  const remaining = target - t.elapsed;
  const overrun = remaining < 0;
  const progress = Math.min(t.elapsed / target, 1);
  const [hover, setHover] = useState(false);

  const gestures = useGestures({
    onTap: () => t.togglePause(),
    onLongPress: () => openLogs && openLogs(),
    onSwipeUp: () => t.setSize('pill'),
  });

  return (
    <div
      className="slim"
      {...gestures}
      role="button"
      tabIndex={0}
      aria-label={t.running ? 'pause timer' : 'play timer'}
      aria-pressed={!t.running}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t.togglePause(); } }}
      onContextMenu={(e) => { e.preventDefault(); t.cycleSize(); }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{ touchAction: 'none' }}
    >
      <ModeGlyph shape={hover ? cfg.modes[next].shape : mode.shape} color={hover ? cfg.modes[next].color : mode.color} active size={18} />
      <DotMatrixDisplay text={fmt(Math.abs(remaining))} overrun={overrun} dotSize={3} gap={1} />
      {overrun ? (
        <PosBadge />
      ) : (
        <svg className="slim-ring" viewBox="0 0 30 30">
          <circle cx="15" cy="15" r="13" className="ring-bg" />
          <circle cx="15" cy="15" r="13" className="ring-fg"
            style={{
              strokeDasharray: 2 * Math.PI * 13,
              strokeDashoffset: 2 * Math.PI * 13 * (1 - progress),
            }}
          />
        </svg>
      )}
    </div>
  );
}
