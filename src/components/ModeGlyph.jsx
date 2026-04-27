import React from 'react';
import { COLORS } from '../store/timer';

export default function ModeGlyph({ shape = 'circle', color = 'white', size = 18, active = false, letter }) {
  const fill = active ? COLORS[color] || color : 'transparent';
  const stroke = active ? COLORS[color] || color : '#5a5a5a';
  const sw = 1.6;
  const c = size / 2;
  const r = size / 2 - sw;
  const textColor = active ? '#000' : '#888';

  const renderShape = () => {
    switch (shape) {
      case 'circle':
        return <circle cx={c} cy={c} r={r} fill={fill} stroke={stroke} strokeWidth={sw} />;
      case 'square':
        return <rect x={sw} y={sw} width={size - sw * 2} height={size - sw * 2} rx={2} fill={fill} stroke={stroke} strokeWidth={sw} />;
      case 'diamond':
        return <polygon points={`${c},${sw} ${size - sw},${c} ${c},${size - sw} ${sw},${c}`} fill={fill} stroke={stroke} strokeWidth={sw} />;
      case 'triangle':
        return <polygon points={`${c},${sw} ${size - sw},${size - sw} ${sw},${size - sw}`} fill={fill} stroke={stroke} strokeWidth={sw} />;
      case 'hexagon': {
        const pts = [];
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i - Math.PI / 2;
          pts.push(`${c + r * Math.cos(a)},${c + r * Math.sin(a)}`);
        }
        return <polygon points={pts.join(' ')} fill={fill} stroke={stroke} strokeWidth={sw} />;
      }
      case 'pentagon': {
        const pts = [];
        for (let i = 0; i < 5; i++) {
          const a = (2 * Math.PI / 5) * i - Math.PI / 2;
          pts.push(`${c + r * Math.cos(a)},${c + r * Math.sin(a)}`);
        }
        return <polygon points={pts.join(' ')} fill={fill} stroke={stroke} strokeWidth={sw} />;
      }
      case 'plus': {
        const t = size * 0.28;
        return (
          <g fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round">
            <rect x={c - t / 2} y={sw} width={t} height={size - sw * 2} />
            <rect x={sw} y={c - t / 2} width={size - sw * 2} height={t} />
          </g>
        );
      }
      case 'ring':
        return (
          <g>
            <circle cx={c} cy={c} r={r} fill="none" stroke={stroke} strokeWidth={sw} />
            <circle cx={c} cy={c} r={r * 0.55} fill={fill} stroke="none" />
          </g>
        );
      case 'dot':
        return <circle cx={c} cy={c} r={r * 0.45} fill={active ? COLORS[color] || color : stroke} />;
      default:
        return <circle cx={c} cy={c} r={r} fill={fill} stroke={stroke} strokeWidth={sw} />;
    }
  };

  return (
    <span className="mode-glyph" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {renderShape()}
      </svg>
      {letter && (
        <span style={{
          position: 'absolute',
          fontSize: size * 0.5,
          fontWeight: 700,
          color: textColor,
          letterSpacing: '-0.5px',
        }}>{letter}</span>
      )}
    </span>
  );
}
