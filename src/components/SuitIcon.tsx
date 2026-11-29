import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors } from '../theme/theme';
import { Suit } from '../game/types';
import { isRed } from '../game/cards';

export const suitColor = (suit: Suit) => (isRed(suit) ? colors.suitRed : colors.ink);

interface Props {
  suit: Suit;
  size?: number;
  color?: string;
  x?: number;
  y?: number;
}

export function SuitIcon({ suit, size = 20, color, x, y }: Props) {
  const fill = color ?? suitColor(suit);
  return (
    <Svg x={x} y={y} width={size} height={size} viewBox="0 0 24 24">
      {suit === 'H' && (
        <Path
          fill={fill}
          d="M12 21.5C12 21.5 2.5 15 2.5 8.6C2.5 5.5 4.8 3.4 7.6 3.4C9.5 3.4 11.1 4.4 12 6C12.9 4.4 14.5 3.4 16.4 3.4C19.2 3.4 21.5 5.5 21.5 8.6C21.5 15 12 21.5 12 21.5Z"
        />
      )}
      {suit === 'D' && <Path fill={fill} d="M12 1.8L20.2 12L12 22.2L3.8 12Z" />}
      {suit === 'S' && (
        <Path
          fill={fill}
          d="M12 1.8C12 1.8 3 8.8 3 14.2C3 17.2 5.3 19 7.8 19C9.5 19 10.8 18.2 11.4 17C11.3 19.4 10.4 21 8.6 22.2L15.4 22.2C13.6 21 12.7 19.4 12.6 17C13.2 18.2 14.5 19 16.2 19C18.7 19 21 17.2 21 14.2C21 8.8 12 1.8 12 1.8Z"
        />
      )}
      {suit === 'C' && (
        <>
          <Circle cx="12" cy="7.2" r="4.6" fill={fill} />
          <Circle cx="6.9" cy="14.2" r="4.6" fill={fill} />
          <Circle cx="17.1" cy="14.2" r="4.6" fill={fill} />
          <Path fill={fill} d="M12 11.5C12 16.5 11.2 19.8 8.8 22.2L15.2 22.2C12.8 19.8 12 16.5 12 11.5Z" />
        </>
      )}
    </Svg>
  );
}
