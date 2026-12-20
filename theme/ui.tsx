// theme/ui.tsx (Cloud Saved Packages Sync via lib/savedAndReviews + Real Ratings Only + Pro-Gated Verified Badge + Fiverr iOS-Styled Service Card + ThemeToggleButton)
import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  isPackageSavedLocally,
  showFeedback,
  subscribeSavedChanges,
  toggleSavePackage,
} from '../lib/savedAndReviews';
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
  isSaved?: boolean;
  onToggleSave?: (serviceId: string, nextSaved: boolean) => void;
}

const parseCoverList = (val: any): string[] => {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((v) => String(v || '').trim()).filter(Boolean);
  const str = String(val).trim();
  if (!str) return [];
  if (str.startsWith('[')) {
    try {
      const parsed = JSON.parse(str);
      if (Array.isArray(parsed)) return parsed.map((v) => String(v || '').trim()).filter(Boolean);
    } catch {}
  }
  return str.split(',').map((s) => s.trim()).filter(Boolean);
};

export function FiverrServiceCard({
  item,
  widthStyle,
  onPress,
  isSaved: controlledSaved,
  onToggleSave,
}: FiverrServiceCardProps) {
  const { colors, isDark } = useTheme();
  const serviceId = String(item?.id || '');

  const [localSaved, setLocalSaved] = useState(false);
  const savingRef = useRef(false);

  // Sync saved state after client mount and react to cross-page/cross-card changes
  useEffect(() => {
    if (controlledSaved !== undefined || !serviceId) return;
    setLocalSaved(isPackageSavedLocally(serviceId));
    return subscribeSavedChanges(() => {
      setLocalSaved(isPackageSavedLocally(serviceId));
    });
  }, [controlledSaved, serviceId]);

  const isSaved = controlledSaved !== undefined ? controlledSaved : localSaved;

  const handleToggleSave = useCallback(async () => {
    if (!serviceId || savingRef.current) return;
    const next = !isSaved;

    if (onToggleSave) {
      if (controlledSaved === undefined) {
        setLocalSaved(next);
      }
      onToggleSave(serviceId, next);
      return;
    }

    savingRef.current = true;
    setLocalSaved(next);
    try {
      const res = await toggleSavePackage(serviceId, next);
      if (!res.ok) {
        setLocalSaved(!next);
        showFeedback(
          res.requiresAuth ? 'Sign In Required' : 'Could Not Save',
          res.error || 'Please try again.'
        );
      }
    } catch (err: any) {
      setLocalSaved(!next);
      showFeedback('Could Not Save', err?.message || 'Please try again.');
    } finally {
      savingRef.current = false;
    }
  }, [isSaved, controlledSaved, serviceId, onToggleSave]);

  if (!item) return null;

  const images = parseCoverList(item.image_urls);
  const sellerName =
    item.profiles?.display_name || item.profiles?.full_name || 'Verified Pro';
  const sellerAvatar = item.profiles?.avatar_url || '';
  const isPro = !!item.profiles?.is_subscribed;
  const isVerified = isPro && !!item.profiles?.license_verified;
  const isSponsored = !!item.isSponsoredService || !!item.isSponsored;

  // Real rating & review count only (no fabricated fallback numbers)
  const svcRating = Number(item.rating ?? 0);
  const profRating = Number(item.profiles?.rating ?? 0);
  const ratingValue =
    Number.isFinite(svcRating) && svcRating > 0
      ? svcRating
      : Number.isFinite(profRating) && profRating > 0
      ? profRating
      : 0;
  const hasRating = ratingValue > 0;
  const rawReviewCount = Number(item.review_count ?? item.profiles?.review_count ?? 0);
  const hasReviewCount = Number.isFinite(rawReviewCount) && rawReviewCount > 0;
  const reviewCount = hasReviewCount ? Math.floor(rawReviewCount) : 0;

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
        {/* Seller Avatar + Name/Level + Cloud Save Heart Icon */}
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
            accessibilityRole="button"
            accessibilityLabel={isSaved ? 'Remove package from saved' : 'Save package'}
            accessibilityState={{ selected: isSaved }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            onPress={(e: any) => {
              e?.stopPropagation?.();
              e?.preventDefault?.();
              handleToggleSave();
            }}
          >
            <Text style={[styles.heartGlyph, { color: isSaved ? '#EF4444' : colors.textMuted }]}>
              {isSaved ? '♥\uFE0E' : '♡'}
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
            <Text
              style={[
                styles.starGlyph,
                { color: hasRating ? colors.text : colors.textMuted },
              ]}
            >
              {hasRating ? '★\uFE0E' : '☆'}
            </Text>
            <Text
              style={[
                styles.ratingNum,
                { color: hasRating ? colors.text : colors.textMuted },
              ]}
            >
              {hasRating ? ratingValue.toFixed(1) : 'New'}
            </Text>
            {hasReviewCount ? (
              <Text style={[styles.reviewNum, { color: colors.textMuted }]}>
                ({reviewCount})
              </Text>
            ) : null}
          </View>

          <View style={styles.priceCluster}>
            <Text style={[styles.fromLabel, { color: colors.textSecondary }]}>From</Text>
            <Text style={[styles.priceValue, { color: colors.accentPrice }]}>
              MYR {item.price_lite ?? 0}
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