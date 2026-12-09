// theme/ui.tsx
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from './ThemeContext';

export function ThemeToggleButton({ compact = false }: { compact?: boolean }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={toggleTheme}
      style={[
        styles.pill,
        isDark ? styles.pillDark : styles.pillLight,
        compact && styles.pillCompact,
      ]}
    >
      <View style={[styles.dot, isDark ? styles.dotDark : styles.dotLight]}>
        <Text style={styles.iconTxt}>{isDark ? '🌙' : '☀️'}</Text>
      </View>
      <Text style={[styles.labelTxt, isDark ? styles.labelDark : styles.labelLight]}>
        {isDark ? 'Dark' : 'Light'}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingLeft: 6,
    paddingRight: 11,
    borderRadius: 999,
    borderWidth: 1,
    gap: 6,
  },
  pillCompact: {
    paddingVertical: 4,
    paddingLeft: 5,
    paddingRight: 9,
  },
  pillLight: {
    backgroundColor: '#27272A',
    borderColor: '#3F3F46',
  },
  pillDark: {
    backgroundColor: '#1E1E22',
    borderColor: '#FDCB02',
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dotLight: {
    backgroundColor: '#FDCB02',
  },
  dotDark: {
    backgroundColor: '#27272A',
  },
  iconTxt: {
    fontSize: 12,
  },
  labelTxt: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  labelLight: {
    color: '#FFFFFF',
  },
  labelDark: {
    color: '#FDCB02',
  },
});