// theme/ui.tsx (Fiverr iOS-Styled Service Card + ThemeToggleButton)
import { useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from './ThemeContext';
import { TYPO } from './tokens';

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

export interface FiverrServiceCardProps {
  item: any;
  index?: number;
  widthStyle?: any;
  onPress: () => void;
}

const parseCoverList = (val: any): string[] => {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  try {
    return JSON.parse(val);
  } catch {
    return [];
  }
};

export function FiverrServiceCard({ item, index = 0, widthStyle, onPress }: FiverrServiceCardProps) {
  const { colors, isDark } = useTheme();
  const [saved, setSaved] = useState(false);

  const images = parseCoverList(item.image_urls);
  const sellerName =
    item.profiles?.display_name || item.profiles?.full_name || 'Verified Pro';
  const sellerAvatar = item.profiles?.avatar_url || '';
  const isPro = !!item.profiles?.is_subscribed;
  const isVerified = !!item.profiles?.license_verified;
  const isSponsored = !!item.isSponsoredService;
  const reviewCount = item.review_count || ((index * 17 + 14) % 85) + 12;

  return (
    <TouchableOpacity
      activeOpacity={0.92}
      onPress={onPress}
      style={[
        styles.gigCard,
        widthStyle,
        {
          backgroundColor: colors.surface,
          borderColor: isSponsored ? colors.brand : colors.border,
          borderWidth: isSponsored ? 1.5 : 1,
        },
        !isDark && styles.cardShadowLight,
      ]}
    >
      {/* Top Showcase Media */}
      <View style={[styles.coverWrap, { backgroundColor: colors.surfaceMuted }]}>
        {images.length > 0 ? (
          <Image source={{ uri: images[0] }} style={styles.coverImg} />
        ) : (
          <View style={[styles.coverFallback, { backgroundColor: colors.brandSoft }]}>
            <Text style={{ fontSize: 24 }}>⚡️</Text>
          </View>
        )}

        {(isPro || isSponsored) && (
          <View style={styles.proTopTag}>
            <Text style={styles.proTopTagTxt}>{isSponsored ? 'Sponsored' : 'Pro'}</Text>
          </View>
        )}
      </View>

      {/* Fiverr iOS Card Body */}
      <View style={styles.cardBody}>
        {/* Seller Avatar + Name/Level + Heart Icon */}
        <View style={styles.sellerRow}>
          {sellerAvatar ? (
            <Image source={{ uri: sellerAvatar }} style={styles.sellerAvatar} />
          ) : (
            <View
              style={[
                styles.sellerAvatarFallback,
                { backgroundColor: colors.brandSoft, borderColor: colors.brandBorder },
              ]}
            >
              <Text style={[styles.sellerInitial, { color: isDark ? colors.brand : '#222325' }]}>
                {sellerName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}

          <View style={{ flex: 1 }}>
            <Text style={[styles.sellerName, { color: colors.text }]} numberOfLines={1}>
              {sellerName}
            </Text>
            {(isPro || isVerified) && (
              <View
                style={[
                  styles.levelPill,
                  {
                    backgroundColor: isPro
                      ? isDark
                        ? '#27272C'
                        : '#F1F2F4'
                      : colors.successSoft,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.levelPillTxt,
                    {
                      color: isPro
                        ? isDark
                          ? colors.brand
                          : '#404145'
                        : colors.success,
                    },
                  ]}
                >
                  {isPro ? 'Pro Provider' : 'Verified'}
                </Text>
              </View>
            )}
          </View>

          <TouchableOpacity
            activeOpacity={0.75}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            onPress={(e) => {
              e.stopPropagation?.();
              setSaved(!saved);
            }}
          >
            <Text style={[styles.heartGlyph, { color: saved ? '#F43F5E' : colors.textMuted }]}>
              {saved ? '♥' : '♡'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Clean 2-Line Medium Weight Title */}
        <Text style={[styles.gigTitle, { color: colors.text }]} numberOfLines={2}>
          {item.title}
        </Text>

        {/* Bottom Rating & Price Row (Clean whitespace, no heavy divider) */}
        <View style={styles.bottomRow}>
          <View style={styles.ratingCluster}>
            <Text style={[styles.starGlyph, { color: colors.text }]}>★</Text>
            <Text style={[styles.ratingNum, { color: colors.text }]}>{item.rating || '5.0'}</Text>
            <Text style={[styles.reviewNum, { color: colors.textMuted }]}>({reviewCount})</Text>
          </View>

          <View style={styles.priceCluster}>
            <Text style={[styles.fromLabel, { color: colors.textSecondary }]}>From</Text>
            <Text style={[styles.priceValue, { color: colors.accentPrice }]}>
              MYR {item.price_lite}
            </Text>
          </View>
        </View>
      </View>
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

  // Fiverr iOS Gig Card
  gigCard: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 12,
  },
  cardShadowLight: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  coverWrap: {
    width: '100%',
    aspectRatio: 1.48,
    position: 'relative',
  },
  coverImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  coverFallback: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  proTopTag: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  proTopTagTxt: {
    fontSize: 11,
    fontWeight: '700',
    color: '#222325',
  },
  cardBody: {
    padding: 13,
  },
  sellerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  sellerAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  sellerAvatarFallback: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sellerInitial: {
    fontSize: 12,
    fontWeight: '800',
  },
  sellerName: {
    fontSize: 13,
    fontWeight: '700',
  },
  levelPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 2,
  },
  levelPillTxt: {
    fontSize: 10,
    fontWeight: '600',
  },
  heartGlyph: {
    fontSize: 20,
    fontWeight: '600',
  },
  gigTitle: {
    ...TYPO.gigTitle,
    height: 42,
    marginBottom: 12,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  ratingCluster: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  starGlyph: {
    fontSize: 13,
    marginRight: 3,
  },
  ratingNum: {
    fontSize: 13,
    fontWeight: '700',
    marginRight: 3,
  },
  reviewNum: {
    fontSize: 12,
    fontWeight: '400',
  },
  priceCluster: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  fromLabel: {
    fontSize: 12,
    fontWeight: '400',
  },
  priceValue: {
    ...TYPO.price,
  },
});