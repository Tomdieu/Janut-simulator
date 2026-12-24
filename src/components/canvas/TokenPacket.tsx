import React from 'react';
import { TokenPacketData } from '../../types/flow';

interface TokenPacketProps {
  token: TokenPacketData;
  pathD: string;
  progress: number; // 0 to 1
}

export const TokenPacket: React.FC<TokenPacketProps> = ({ token, pathD, progress }) => {
  const [point, setPoint] = React.useState<{ x: number; y: number }>({ x: 0, y: 0 });

  React.useEffect(() => {
    try {
      const pathEl = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      pathEl.setAttribute('d', pathD);
      const totalLength = pathEl.getTotalLength();
      if (totalLength > 0) {
        const currentLength = Math.max(0, Math.min(1, progress)) * totalLength;
        const pt = pathEl.getPointAtLength(currentLength);
        setPoint({ x: pt.x, y: pt.y });
      }
    } catch {
      // fallback
    }
  }, [pathD, progress]);

  const color = token.color || '#0b6cf0';

  return (
    <g
      transform={`translate(${point.x}, ${point.y})`}
      className="pointer-events-none z-30 transition-transform duration-75"
    >
      <circle r="11" fill={color} opacity="0.14" />
      <circle r="6" fill="#ffffff" stroke={color} strokeWidth="2" />

      {token.label && (
        <g transform="translate(0, -20)">
          <rect
            x="-34"
            y="-11"
            width="68"
            height="19"
            rx="4"
            fill="#ffffff"
            stroke="#e7e7e8"
            strokeWidth="1"
          />
          <text
            x="0"
            y="0"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#18181b"
            fontSize="10"
            fontWeight="500"
            fontFamily="var(--font-mono)"
          >
            {token.label}
          </text>
        </g>
      )}
    </g>
  );
};
