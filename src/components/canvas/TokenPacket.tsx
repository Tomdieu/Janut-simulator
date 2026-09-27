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

  const color = token.color || '#38BDF8'; // cyan

  return (
    <g transform={`translate(${point.x}, ${point.y})`} className="pointer-events-none z-30 transition-transform duration-75">
      {/* Outer Pulse Glow */}
      <circle r="16" fill={color} opacity="0.25" className="animate-ping" />
      {/* Glow Halo */}
      <circle r="10" fill={color} opacity="0.6" filter="blur(2px)" />
      {/* Core Pellet */}
      <circle r="6" fill="#FFFFFF" stroke={color} strokeWidth="2.5" />
      
      {/* Floating Value Pill/Badge */}
      {token.label && (
        <g transform="translate(0, -18)">
          <rect
            x="-36"
            y="-12"
            width="72"
            height="20"
            rx="10"
            fill="#0F172A"
            stroke={color}
            strokeWidth="1.5"
            className="shadow-lg"
          />
          <text
            x="0"
            y="2"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#F8FAFC"
            fontSize="10"
            fontWeight="600"
            fontFamily="monospace"
          >
            {token.label}
          </text>
        </g>
      )}
    </g>
  );
};
