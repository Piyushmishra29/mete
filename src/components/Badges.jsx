import React from 'react';

export function PosBadge({ since }) {
  return (
    <span className="op-badge op-badge--pos" title="overrun">
      pos
      {since != null && <span className="op-badge__sub">{since}</span>}
    </span>
  );
}

export function ExtBadge({ planned }) {
  return (
    <span className="op-badge op-badge--ext" title="extended">
      ext
      {planned != null && <span className="op-badge__sub">{planned}</span>}
    </span>
  );
}

export function RemBadge({ remainingSec, onCancel }) {
  const m = Math.floor(remainingSec / 60);
  const s = remainingSec % 60;
  return (
    <span className="op-badge op-badge--rem" onClick={onCancel} role="button" title="cancel reminder">
      rem
      <span className="op-badge__sub">
        {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
      </span>
    </span>
  );
}
