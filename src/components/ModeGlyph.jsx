import React from 'react';
import { COLORS } from '../store/timer';

export default function ModeGlyph({ shape = 'circle', color = 'white', size = 18, active = false }) {
  const tint = COLORS[color] || color;
  const fill = active ? tint : 'transparent';
  const stroke = active ? tint : '#5a5a5a';
  const sw = Math.max(1.2, size * 0.085);
  const c = size / 2;
  const r = size / 2 - sw;

  const renderShape = () => {
    switch (shape) {
      case 'circle':
        return <circle cx={c} cy={c} r={r} fill={fill} stroke={stroke} strokeWidth={sw} />;
      case 'square':
        return <rect x={sw} y={sw} width={size - sw * 2} height={size - sw * 2} rx={size * 0.12} fill={fill} stroke={stroke} strokeWidth={sw} />;
      case 'diamond':
        return <polygon points={`${c},${sw} ${size - sw},${c} ${c},${size - sw} ${sw},${c}`} fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />;
      case 'triangle':
        return <polygon points={`${c},${sw} ${size - sw},${size - sw} ${sw},${size - sw}`} fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />;
      case 'hexagon': {
        const pts = [];
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i - Math.PI / 2;
          pts.push(`${c + r * Math.cos(a)},${c + r * Math.sin(a)}`);
        }
        return <polygon points={pts.join(' ')} fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />;
      }
      case 'pentagon': {
        const pts = [];
        for (let i = 0; i < 5; i++) {
          const a = (2 * Math.PI / 5) * i - Math.PI / 2;
          pts.push(`${c + r * Math.cos(a)},${c + r * Math.sin(a)}`);
        }
        return <polygon points={pts.join(' ')} fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />;
      }
      case 'plus': {
        const t = size * 0.32;
        return (
          <g fill={active ? tint : 'transparent'} stroke={stroke} strokeWidth={sw} strokeLinejoin="round">
            <path d={`
              M ${c - t / 2} ${sw}
              H ${c + t / 2}
              V ${c - t / 2}
              H ${size - sw}
              V ${c + t / 2}
              H ${c + t / 2}
              V ${size - sw}
              H ${c - t / 2}
              V ${c + t / 2}
              H ${sw}
              V ${c - t / 2}
              H ${c - t / 2}
              Z
            `.replace(/\s+/g, ' ')} />
          </g>
        );
      }
      case 'ring':
        return (
          <g>
            <circle cx={c} cy={c} r={r} fill="none" stroke={stroke} strokeWidth={sw} />
            <circle cx={c} cy={c} r={r * 0.42} fill={active ? tint : stroke} />
          </g>
        );
      case 'dot':
        return <circle cx={c} cy={c} r={r * 0.5} fill={active ? tint : stroke} />;
      default:
        return <circle cx={c} cy={c} r={r} fill={fill} stroke={stroke} strokeWidth={sw} />;
    }
  };

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: 'block' }}>
      {renderShape()}
    </svg>
  );
}
