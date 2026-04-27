import React from 'react';

// 5x7 dot matrix font for digits and colon
const FONT = {
  '0': [
    '01110',
    '10001',
    '10011',
    '10101',
    '11001',
    '10001',
    '01110',
  ],
  '1': [
    '00100',
    '01100',
    '00100',
    '00100',
    '00100',
    '00100',
    '01110',
  ],
  '2': [
    '01110',
    '10001',
    '00001',
    '00010',
    '00100',
    '01000',
    '11111',
  ],
  '3': [
    '01110',
    '10001',
    '00001',
    '00110',
    '00001',
    '10001',
    '01110',
  ],
  '4': [
    '00010',
    '00110',
    '01010',
    '10010',
    '11111',
    '00010',
    '00010',
  ],
  '5': [
    '11111',
    '10000',
    '11110',
    '00001',
    '00001',
    '10001',
    '01110',
  ],
  '6': [
    '00110',
    '01000',
    '10000',
    '11110',
    '10001',
    '10001',
    '01110',
  ],
  '7': [
    '11111',
    '00001',
    '00010',
    '00100',
    '01000',
    '01000',
    '01000',
  ],
  '8': [
    '01110',
    '10001',
    '10001',
    '01110',
    '10001',
    '10001',
    '01110',
  ],
  '9': [
    '01110',
    '10001',
    '10001',
    '01111',
    '00001',
    '00010',
    '01100',
  ],
  ':': [
    '00000',
    '00000',
    '00100',
    '00000',
    '00000',
    '00100',
    '00000',
  ],
};

export default function DotMatrixDisplay({ text, dotSize = 5, gap = 2, overrun = false }) {

  // Determine which leading characters are "dim" (zero placeholders before first non-zero digit, plus their colons)
  const dimMask = [];
  let foundNonZero = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (!foundNonZero && (ch === '0' || ch === ':')) {
      dimMask.push(true);
    } else {
      foundNonZero = true;
      dimMask.push(false);
    }
  }
  // The colon immediately following the last zero-group should also be dim only if all preceding were dim
  // Already handled above.

  return (
    <div className={`dot-matrix ${overrun ? 'overrun' : ''}`}>
      {text.split('').map((ch, idx) => (
        <DotChar key={idx} char={ch} dim={dimMask[idx]} dotSize={dotSize} gap={gap} />
      ))}
    </div>
  );
}

function DotChar({ char, dim, dotSize, gap }) {
  const grid = FONT[char] || FONT['0'];
  const rows = grid.length;
  const cols = grid[0].length;
  const isColon = char === ':';
  return (
    <div
      className="dot-char"
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${cols}, ${dotSize}px)`,
        gridTemplateRows: `repeat(${rows}, ${dotSize}px)`,
        gap: `${gap}px`,
        marginRight: isColon ? '2px' : '6px',
        marginLeft: isColon ? '-6px' : '0',
      }}
    >
      {grid.flatMap((row, r) =>
        row.split('').map((c, ci) => (
          <span
            key={`${r}-${ci}`}
            className={`dot ${c === '1' ? (dim ? 'dot-dim-on' : 'dot-on') : (dim ? 'dot-dim-off' : 'dot-off')}`}
            style={{
              width: dotSize,
              height: dotSize,
              borderRadius: '50%',
            }}
          />
        ))
      )}
    </div>
  );
}
