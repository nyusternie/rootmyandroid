// apps/android/icons.tsx — vector icons (react-native-svg 15.16.1, pinned).
// The WINGED BrandIcon is DELETED (owner order 2026-12-27: the winged
// robot is purged from every platform — the app header carries the cape
// render brand-mark.png, same as the web). Nav glyphs mirror the web
// footer icon set — same stroke language, color passed in so
// active/inactive share the theme.
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type NavIconName = 'scan' | 'devices' | 'apps' | 'files' | 'backups' | 'tools' | 'concierge' | 'discover';

/** Stroke glyphs — 24 viewBox, strokeWidth 2, same shapes as the web
 * footer icons; `color` carries the theme (active/inactive). */
export function NavIcon({ name, color, size = 22 }: { name: NavIconName; color: string; size?: number }) {
  const stroke = {
    stroke: color,
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* The SCAN tab glyph (owner order 2027-01-01: "replace the
          magnifying glass for the SCAN tab into some other alternative"):
          a device panel with a pulse line — the device scan/analysis
          (the screen's own diagnostics), same stroke language as the nav
          family; the old bracket-corner glyph read like the QR scanner. */}
      {name === 'scan' && (
        <>
          <Rect x={3} y={4} width={18} height={16} rx={2.5} {...stroke} />
          <Path d="M6.5 12h2.4l1.7-3.8 3.2 7.6 1.7-3.8h2" {...stroke} />
        </>
      )}
      {name === 'devices' && (
        <>
          <Rect x={7} y={3} width={10} height={18} rx={2} {...stroke} />
          <Path d="M11 18h2" {...stroke} />
        </>
      )}
      {name === 'backups' && (
        <Path d="M7 18h10a4 4 0 0 0 .8-7.9A6 6 0 0 0 6.2 8.7 4.5 4.5 0 0 0 7 18z" {...stroke} />
      )}
      {name === 'files' && (
        <>
          <Path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" {...stroke} />
          <Path d="M3 11h18" {...stroke} />
        </>
      )}
      {name === 'apps' && (
        <>
          <Rect x={3} y={3} width={7.5} height={7.5} rx={1.5} {...stroke} />
          <Rect x={13.5} y={3} width={7.5} height={7.5} rx={1.5} {...stroke} />
          <Rect x={3} y={13.5} width={7.5} height={7.5} rx={1.5} {...stroke} />
          <Rect x={13.5} y={13.5} width={7.5} height={7.5} rx={1.5} {...stroke} />
        </>
      )}
      {/* The DISCOVER tab glyph (owner order 2027-01-01: the EXPLORE tab
          becomes DISCOVER — the feed's compass rose: a ring + the needle
          diamond, same stroke family as the rest of the nav). */}
      {name === 'discover' && (
        <>
          <Circle cx={12} cy={12} r={9} {...stroke} />
          <Path d="M15.5 8.5l-2.2 5.3-5.3 2.2 2.2-5.3z" {...stroke} />
        </>
      )}
      {name === 'tools' && (
        <>
          <Rect x={3} y={4} width={18} height={16} rx={2} {...stroke} />
          <Path d="M7 9l3 3-3 3M12.5 15H17" {...stroke} />
        </>
      )}
      {/* The Concierge tab glyph (owner order 2027-01-01: "change the
          'notification bell' icon into something MORE APPROPRIATE for our
          Concierge"): a chat bubble with three dots — the conversation
          with the Resident Gurus, same stroke language as the nav family. */}
      {name === 'concierge' && (
        <>
          <Path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" {...stroke} />
          <Circle cx={8.5} cy={12} r={1.1} fill={color} />
          <Circle cx={12} cy={12} r={1.1} fill={color} />
          <Circle cx={15.5} cy={12} r={1.1} fill={color} />
        </>
      )}
    </Svg>
  );
}

/** Send glyph — the paper plane the web widget's Send buttons carry
 * (apps/web/src/scripts/support.ts AGENT_SEND_ICON), same stroke family. */
export function SendIcon({ color, size = 20 }: { color: string; size?: number }) {
  const stroke = {
    stroke: color,
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M22 2 11 13" {...stroke} />
      <Path d="M22 2 15 22 11 13 2 9 22 2" {...stroke} />
    </Svg>
  );
}

/** QR glyph — viewfinder corners + inner finder squares, same stroke
 * language as the nav icons (owner request 2026-11-13: the header QR
 * button opens the camera scanner; pairs the app with web clients). */
export function QrIcon({ color, size = 20 }: { color: string; size?: number }) {
  const stroke = {
    stroke: color,
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M4 8V5a1 1 0 0 1 1-1h3M20 8V5a1 1 0 0 0-1-1h-3M4 16v3a1 1 0 0 0 1 1h3M20 16v3a1 1 0 0 1-1 1h-3" {...stroke} />
      <Rect x={8.5} y={8.5} width={3} height={3} rx={0.5} {...stroke} />
      <Rect x={13} y={8.5} width={3} height={3} rx={0.5} {...stroke} />
      <Rect x={8.5} y={13} width={3} height={3} rx={0.5} {...stroke} />
      <Path d="M14.5 16h1M16 14.5h1.5M16 16h1.5" {...stroke} />
    </Svg>
  );
}

/** Account glyph — head + shoulders, same stroke language as the nav icons
 * (owner request 2026-11-13: the header Account button becomes an icon). */
export function UserIcon({ color, size = 20 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={8} r={4} stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
