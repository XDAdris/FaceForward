import React from 'react';
import { Image, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { colors, radius, typography } from '@/theme';

interface PhotoThumbProps {
  uri: string;
  size?: number;
  caption?: string;
  style?: ViewStyle;
  rounded?: number;
}

/** Square photo with rounded corners and an optional caption overlay. */
export function PhotoThumb({ uri, size = 80, caption, style, rounded = radius.md }: PhotoThumbProps) {
  return (
    <View style={[{ width: size }, style]}>
      <Image
        source={{ uri }}
        style={[styles.image, { width: size, height: size, borderRadius: rounded }]}
      />
      {caption && (
        <View style={[styles.captionWrap, { borderBottomLeftRadius: rounded, borderBottomRightRadius: rounded }]}>
          <Text style={styles.caption} numberOfLines={1}>
            {caption}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  captionWrap: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(20,22,20,0.55)',
    paddingVertical: 3,
    paddingHorizontal: 6,
  },
  caption: { ...typography.micro, color: '#fff', textAlign: 'center' },
});
