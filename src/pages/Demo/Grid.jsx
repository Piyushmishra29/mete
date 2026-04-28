import React from 'react';
import ModeGlyph from '../../components/ModeGlyph';
import { PosBadge, ExtBadge, RemBadge } from '../../components/Badges';
import { SHAPES, COLORS } from '../../store/timer';

export default function GridPage() {
  return (
    <div className="grid-page">
      <section id="shapes">
        <h3>shapes</h3>
        <div className="grid grid-shapes">
          {SHAPES.map((s) => (
            <div key={s} className="cell">
              <ModeGlyph shape={s} color="white" active size={32} />
              <span className="cell-label">{s}</span>
            </div>
          ))}
        </div>
      </section>

      <section id="colors">
        <h3>colors</h3>
        <div className="grid grid-colors">
          {Object.keys(COLORS).map((c) => (
            <div key={c} className="cell">
              <ModeGlyph shape="circle" color={c} active size={32} />
              <span className="cell-label">{c}</span>
            </div>
          ))}
        </div>
      </section>

      <section id="badges">
        <h3>badges</h3>
        <div className="grid grid-badges">
          <div className="cell"><PosBadge since={'12:00'} /><span className="cell-label">pos</span></div>
          <div className="cell"><ExtBadge planned={'90m'} /><span className="cell-label">ext</span></div>
          <div className="cell"><RemBadge remainingSec={75} /><span className="cell-label">rem</span></div>
        </div>
      </section>

      <section id="matrix">
        <h3>shape × color</h3>
        <div className="matrix">
          {SHAPES.map((s) => (
            <div key={s} className="matrix-row">
              {Object.keys(COLORS).map((c) => (
                <ModeGlyph key={c} shape={s} color={c} active size={22} />
              ))}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
