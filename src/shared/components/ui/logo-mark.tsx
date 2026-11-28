import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface LogoMarkProps {
  size?: number;
  color?: string;
}

/**
 * e-scooly graduation-cap "e" mark — vector port of assets/images/logo.svg.
 * Defaults to Scooly Violet; pass white for use on violet surfaces.
 */
export function LogoMark({ size = 48, color = '#7c3aed' }: LogoMarkProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256" fill="none">
      <Path
        d="M128 10 L228 60 L178 85 L128 60 L78 85 L28 60 Z"
        fill={color}
      />
      <Path
        d="M128 76 L200 112 L200 144 L108 190 L108 158 L168 128 L128 108 L84 130 L84 192 L128 214 L200 178 L200 210 L128 246 L56 210 L56 112 Z"
        fill={color}
      />
      <Path
        d="M209 53 H219 V122 L226.5 150 Q226.5 156 220.5 156 H207.5 Q201.5 156 201.5 150 L209 122 Z"
        fill={color}
      />
    </Svg>
  );
}

export default LogoMark;
