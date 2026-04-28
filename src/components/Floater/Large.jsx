import React from 'react';
import { useTimer } from '../../store/timer';
import DotMatrixDisplay from '../../DotMatrixDisplay';
import ModeGlyph from '../ModeGlyph';
import { PosBadge, RemBadge } from '../Badges';
import { useGestures } from '../../hooks/useGestures';

function fmt(s, withHours) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (withHours || h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function fmtLabel(s) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

export default function Large({ openLogs, openConfig }) {
  const t = useTimer();
  const cfg = useTimer((s) => s.profiles[s.profileId]);
  const target = cfg.modes[t.activeMode].seconds;
  const remaining = target - t.elapsed;
  const overrun = remaining < 0;
  const progress = Math.min(t.elapsed / target, 1);

  const gestures = useGestures({
    onTap: () => t.togglePause(),
    onLongPress: () => openLogs && openLogs(),
    onSwipeDown: () => t.cycleSize(),
    // Live preview during drag is local UI; only commit on release (#17).
    onDragEnd: (dx) => {
      const sec = Math.max(0, Math.round(Math.abs(dx) * 5));
      if (sec > 0) t.setReminder(sec);
    },
  });

  return (
    <div className="card" onContextMenu={(e) => { e.preventDefault(); t.cycleSize(); }}>
      <div className="header">
        <div className="modes">
          <ModeRow id="A" cfg={cfg} active={t.activeMode === 'A'} onClick={() => t.switchMode('A')} />
          <ModeRow id="B" cfg={cfg} active={t.activeMode === 'B'} onClick={() => t.switchMode('B')} />
        </div>
        <div className="header-right">
          {overrun ? <PosBadge /> : <span className="p1">{t.profileId}</span>}
          <span className="cycle-count" title={cfg.modeCount === 'rem' ? 'remaining' : 'elapsed'}>
            {cfg.modeCount === 'rem' ? `−${Math.max(0, 99 - t.cycleCount)}` : `×${t.cycleCount}`}
          </span>
          {t.reminder && <RemBadge remainingSec={t.reminder.remainingSec} onCancel={t.cancelReminder} />}
          <span className="cfg" onClick={openConfig} style={{ cursor: 'pointer' }}>CFG</span>
        </div>
      </div>

      <div className="display" {...gestures} style={{ cursor: 'pointer', touchAction: 'none' }}>
        <DotMatrixDisplay text={fmt(Math.abs(remaining), true)} overrun={overrun} />
      </div>

      <div className="controls">
        <button className="ctrl" onClick={t.stop} aria-label="stop"><span className="icon-stop" /></button>
        <div className="divider" />
        <button className="ctrl" onClick={t.skip} aria-label="skip"><span className="icon-skip" /></button>
        <button className="ctrl ctrl-main" onClick={t.togglePause} aria-label="pause-play">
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
    </div>
  );
}

function ModeRow({ id, cfg, active, onClick }) {
  const m = cfg.modes[id];
  return (
    <div className={`mode-row ${active ? 'active' : ''}`} onClick={onClick}>
      <ModeGlyph shape={m.shape} color={m.color} active={active} size={20} />
      <span className="mode-letter">{id}</span>
      <span className="mode-label">{m.name}</span>
      <span className="mode-time">{fmtLabel(m.seconds)}</span>
    </div>
  );
}
