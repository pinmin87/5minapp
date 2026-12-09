// theme/ui.tsx (Centralized UI Components: ThemeToggleButton + Fiverr-Style Service Card)
import { useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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
    item.profiles?.display_name || item.profiles?.full_name || 'Verified Provider';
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
      ]}
    >
      {/* 16:10 Cover Image + Top Overlays */}
      <View style={styles.coverWrap}>
        {images.length > 0 ? (
          <Image source={{ uri: images[0] }} style={styles.coverImg} />
        ) : (
          <View style={[styles.coverFallback, { backgroundColor: colors.brandSoft }]}>
            <Text style={{ fontSize: 24 }}>⚡️</Text>
          </View>
        )}

        {isSponsored && (
          <View style={styles.sponsoredTag}>
            <Text style={styles.sponsoredTagTxt}>SPONSORED</Text>
          </View>
        )}

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={(e) => {
            e.stopPropagation?.();
            setSaved(!saved);
          }}
          style={styles.heartBtn}
        >
          <Text style={[styles.heartTxt, saved && { color: '#F43F5E' }]}>
            {saved ? '♥' : '♡'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Fiverr Card Body */}
      <View style={styles.cardBody}>
        {/* Seller Row */}
        <View style={styles.sellerRow}>
          {sellerAvatar ? (
            <Image source={{ uri: sellerAvatar }} style={styles.sellerAvatar} />
          ) : (
            <View
              style={[
                styles.sellerAvatarFallback,
                { backgroundColor: colors.brandSoft, borderColor: colors.brand },
              ]}
            >
              <Text style={[styles.sellerInitial, { color: isDark ? colors.brand : '#18181B' }]}>
                {sellerName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}

          <Text style={[styles.sellerName, { color: colors.text }]} numberOfLines={1}>
            {sellerName}
          </Text>

          {isPro ? (
            <View style={styles.proMiniBadge}>
              <Text style={styles.proMiniTxt}>PRO</Text>
            </View>
          ) : isVerified ? (
            <View style={[styles.verifiedMiniBadge, { backgroundColor: colors.successSoft }]}>
              <Text style={[styles.verifiedMiniTxt, { color: colors.success }]}>✓ ID</Text>
            </View>
          ) : null}
        </View>

        {/* 2-Line Gig Title */}
        <Text style={[styles.gigTitle, { color: colors.text }]} numberOfLines={2}>
          {item.title}
        </Text>

        {/* Rating Row */}
        <View style={styles.ratingRow}>
          <Text style={styles.starGlyph}>★</Text>
          <Text style={[styles.ratingNum, { color: colors.text }]}>{item.rating || '5.0'}</Text>
          <Text style={[styles.reviewNum, { color: colors.textMuted }]}>({reviewCount})</Text>
        </View>

        {/* Bottom Hairline Price Anchor */}
        <View style={[styles.priceFooter, { borderTopColor: colors.border }]}>
          <Text style={[styles.fromLabel, { color: colors.textMuted }]}>From</Text>
          <Text style={[styles.priceValue, { color: colors.accentPrice }]}>
            MYR {item.price_lite}
          </Text>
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

  // Fiverr Gig Card Styles
  gigCard: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 8,
  },
  coverWrap: {
    width: '100%',
    aspectRatio: 1.55,
    position: 'relative',
    backgroundColor: '#27272A',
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
  sponsoredTag: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(24, 24, 27, 0.88)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#FDCB02',
  },
  sponsoredTagTxt: {
    fontSize: 8,
    fontWeight: '900',
    color: '#FDCB02',
    letterSpacing: 0.5,
  },
  heartBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(24, 24, 27, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heartTxt: {
    fontSize: 15,
    color: '#FFFFFF',
    fontWeight: '800',
    marginTop: -1,
  },
  cardBody: {
    padding: 12,
  },
  sellerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 6,
  },
  sellerAvatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  sellerAvatarFallback: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sellerInitial: {
    fontSize: 10,
    fontWeight: '900',
  },
  sellerName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
  },
  proMiniBadge: {
    backgroundColor: '#18181B',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#FDCB02',
  },
  proMiniTxt: {
    fontSize: 8,
    fontWeight: '900',
    color: '#FDCB02',
  },
  verifiedMiniBadge: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  verifiedMiniTxt: {
    fontSize: 8,
    fontWeight: '900',
  },
  gigTitle: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
    height: 36,
    marginBottom: 8,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  starGlyph: {
    fontSize: 13,
    color: '#F59E0B',
    marginRight: 3,
    marginTop: -1,
  },
  ratingNum: {
    fontSize: 12,
    fontWeight: '800',
    marginRight: 3,
  },
  reviewNum: {
    fontSize: 12,
    fontWeight: '500',
  },
  priceFooter: {
    borderTopWidth: 1,
    paddingTop: 9,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'baseline',
    gap: 5,
  },
  fromLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  priceValue: {
    fontSize: 15,
    fontWeight: '900',
  },
});