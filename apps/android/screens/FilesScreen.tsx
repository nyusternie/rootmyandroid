/**
 * apps/android/screens/FilesScreen.tsx — the Files tab placeholder. The
 * root file explorer (owner order 2026-11-29, reference:
 * github.com/d4rken-org/butler — ideas only, GPL code never copied)
 * lands in 26.12.2: a read-only v1 with a root tier (rootzd fs
 * operations, local UI only, NEVER the relay lane — owner confirmation
 * 2026-11-29) and a non-root tier (SAF). This placeholder ships only if
 * the explorer's own commit is held back; it is honest about what is
 * coming and wires no controls that do nothing (gate 10).
 *
 * @format
 */

import React from 'react';
import { Text, View } from 'react-native';
import { Panel, ScreenTitle } from '../shared';
import toolsTitle from '../assets/tools-title.json';

export function FilesScreen() {
  return (
    <View>
      <ScreenTitle title="Files" animation={toolsTitle} />
      <Text className="mb-4 text-sm leading-5 text-muted">
        The built-in file explorer is being finished right now.
      </Text>
      <Panel title="Coming in this release">
        <Text className="text-sm leading-5 text-muted">
          Browse every path on this phone — /data, /system, /vendor and
          external storage — with file facts and text previews.
        </Text>
        <Text className="mt-2 text-xs leading-[17px] text-faint">
          Two tiers, both read-only for now: the root tier reads through
          the rootzd module when root is available, and the non-root tier
          browses the storage you grant through Android's own picker.
          Nothing is ever edited or deleted from here in v1.
        </Text>
      </Panel>
    </View>
  );
}
