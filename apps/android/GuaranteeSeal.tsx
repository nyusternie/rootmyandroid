/**
 * apps/android/GuaranteeSeal.tsx — the 14-day money-back guarantee seal
 * (the web GuaranteeSeal.astro twin): a circular certificate badge drawn
 * with react-native-svg (crisp at any size, no raster). The wording
 * states the guarantee's TRUE scope: PayPal purchases.
 *
 * @format
 */

import React from 'react';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';

export function GuaranteeSeal({
  size = 64,
  color = '#3DDC84',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 140 140" accessibilityLabel="Seal: 14-day money-back guarantee on PayPal purchases">
      <Circle
        cx={70}
        cy={70}
        r={66}
        fill="none"
        stroke={color}
        strokeWidth={2.5}
        strokeDasharray="5 3.4"
      />
      <Circle cx={70} cy={70} r={56} fill="none" stroke={color} strokeWidth={2} />
      <Path
        d="M63 41 l5 5 9-11"
        fill="none"
        stroke={color}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <SvgText x={70} y={65} textAnchor="middle" fill={color} fontSize={15} fontWeight="800">
        14-DAY
      </SvgText>
      <SvgText x={70} y={80} textAnchor="middle" fill={color} fontSize={10.5} fontWeight="700">
        MONEY-BACK
      </SvgText>
      <SvgText x={70} y={93} textAnchor="middle" fill={color} fontSize={10.5} fontWeight="700">
        GUARANTEE
      </SvgText>
      <SvgText x={70} y={107} textAnchor="middle" fill={color} fontSize={6.5} fontWeight="600">
        PAYPAL PURCHASES
      </SvgText>
    </Svg>
  );
}
