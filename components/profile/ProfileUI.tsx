// components/profile/ProfileUI.tsx
// 5minute Fiverr-style Profile UI & Unified PillButton System
// Safe for Web, iOS (App Store), and Android (Google Play) — zero extra dependencies.

import { useState } from 'react';
import {
    ActivityIndicator,
    Image,
    Modal,
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { FONT_SANS } from '../../theme';

export type PillButtonVariant = 'primary' | 'brand' | 'outline' | 'ghost' | 'danger';

export interface PillButtonProps {
  title: string;
  onPress: () => void;
  variant?: PillButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  icon?: string;
  isDark?: boolean;
  style?: any;
}

export function PillButton({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  icon,
  isDark = false,
  style,
}: PillButtonProps) {
  const [hovered, setHovered] = useState(false);
  const isDisabled = disabled || loading;
  const isHovered = Platform.OS === 'web' && hovered && !isDisabled;

  // Keep touch targets >= 44px on mobile for iOS/Android guidelines (sm = 38px for compact inline actions)
  const height = size === 'sm' ? 38 : size === 'lg' ? 48 : 44;
  const padH = size === 'sm' ? 14 : size === 'lg' ? 24 : 20;
  const fontSize = size === 'sm' ? 13 : size === 'lg' ? 15 : 14;

  let bg = '#18181B';
  let border = '#18181B';
  let text = '#FFFFFF';
  let spinnerColor = '#FFFFFF';

  if (variant === 'primary') {
    bg = isDark ? (isHovered ? '#EAB900' : '#FDCB02') : isHovered ? '#27272A' : '#18181B';
    border = bg;
    text = isDark ? '#18181B' : '#FFFFFF';
    spinnerColor = text;
  } else if (variant === 'brand') {
    bg = isHovered ? '#EAB900' : '#FDCB02';
    border = bg;
    text = '#18181B';
    spinnerColor = '#18181B';
  } else if (variant === 'outline') {
    bg = isHovered ? (isDark ? '#F4F4F5' : '#222325') : isDark ? 'transparent' : '#FFFFFF';
    border = isDark ? (isHovered ? '#F4F4F5' : '#52525B') : '#222325';
    text = isHovered ? (isDark ? '#18181B' : '#FFFFFF') : isDark ? '#F4F4F5' : '#222325';
    spinnerColor = text;
  } else if (variant === 'ghost') {
    bg = isHovered ? (isDark ? '#27272A' : '#F4F4F5') : 'transparent';
    border = 'transparent';
    text = isHovered ? (isDark ? '#FFFFFF' : '#18181B') : isDark ? '#A1A1AA' : '#404145';
    spinnerColor = text;
  } else if (variant === 'danger') {
    bg = isHovered ? (isDark ? 'rgba(225,29,72,0.16)' : '#FEF2F2') : 'transparent';
    border = isHovered ? '#C43333' : isDark ? 'rgba(244,63,94,0.4)' : '#F3D1D1';
    text = isDark ? '#FB7185' : '#C43333';
    spinnerColor = text;
  }

  const webProps =
    Platform.OS === 'web'
      ? ({
          onMouseEnter: () => setHovered(true),
          onMouseLeave: () => setHovered(false),
        } as any)
      : {};

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      disabled={isDisabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={[
        styles.pillBtnBase,
        {
          height,
          paddingHorizontal: padH,
          backgroundColor: bg,
          borderColor: border,
          width: fullWidth ? '100%' : undefined,
          opacity: isDisabled ? 0.55 : 1,
        },
        Platform.OS === 'web'
          ? ({
              cursor: isDisabled ? 'not-allowed' : 'pointer',
              transition: 'all 180ms cubic-bezier(0.22, 1, 0.36, 1)',
              transform: [{ translateY: isHovered && variant !== 'ghost' ? -1 : 0 }],
              boxShadow:
                isHovered && (variant === 'primary' || variant === 'brand')
                  ? '0 6px 16px rgba(24,24,27,0.12)'
                  : 'none',
            } as any)
          : variant === 'primary' || variant === 'brand'
          ? styles.nativeBtnShadow
          : null,
        style,
      ]}
      {...webProps}
    >
      {loading ? (
        <ActivityIndicator size="small" color={spinnerColor} />
      ) : (
        <View style={styles.pillBtnInner}>
          {icon ? <Text style={[styles.pillBtnIcon, { fontSize }]}>{icon}</Text> : null}
          <Text style={[styles.pillBtnTxt, { color: text, fontSize }]} numberOfLines={1}>
            {title}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

export interface ProfileMenuItemProps {
  icon?: string;
  title: string;
  subtitle?: string;
  onPress: () => void;
  isLast?: boolean;
  badgeText?: string;
  colors: any;
  danger?: boolean;
}

export function ProfileMenuItem({
  icon,
  title,
  subtitle = '',
  onPress,
  isLast = false,
  badgeText = '',
  colors,
  danger = false,
}: ProfileMenuItemProps) {
  const [hovered, setHovered] = useState(false);
  const isDarkMode = colors?.mode === 'dark';
  const isHovered = Platform.OS === 'web' && hovered;

  const titleColor = danger
    ? isDarkMode
      ? '#FB7185'
      : '#C43333'
    : isDarkMode
    ? colors.text
    : '#18181B';
  const subColor = isDarkMode ? colors.textSecondary : '#62646A';
  const dividerColor = isDarkMode ? colors.border : '#EFEFF0';
  const rowBg = isHovered
    ? isDarkMode
      ? 'rgba(255,255,255,0.04)'
      : '#FAFAFA'
    : 'transparent';
  const iconBg = danger
    ? isDarkMode
      ? 'rgba(225,29,72,0.14)'
      : '#FEF2F2'
    : isDarkMode
    ? colors.surfaceMuted
    : '#F5F5F7';

  const webProps =
    Platform.OS === 'web'
      ? ({
          onMouseEnter: () => setHovered(true),
          onMouseLeave: () => setHovered(false),
        } as any)
      : {};

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={[
        styles.menuItem,
        { backgroundColor: rowBg },
        !isLast && { borderBottomWidth: 1, borderBottomColor: dividerColor },
        Platform.OS === 'web'
          ? ({ cursor: 'pointer', transition: 'background-color 150ms ease' } as any)
          : null,
      ]}
      {...webProps}
    >
      {icon ? (
        <View style={[styles.menuIconCircle, { backgroundColor: iconBg }]}>
          <Text style={styles.menuIcon}>{icon}</Text>
        </View>
      ) : null}

      <View style={styles.menuTextCol}>
        <Text style={[styles.menuTitle, { color: titleColor }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.menuSubtitle, { color: subColor }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {badgeText ? (
        <View
          style={[
            styles.menuBadge,
            {
              backgroundColor: isDarkMode ? colors.brandSoft : '#F4F4F5',
              borderColor: isDarkMode ? colors.brandBorder : '#E4E4E7',
            },
          ]}
        >
          <Text style={[styles.menuBadgeTxt, { color: isDarkMode ? colors.brand : '#18181B' }]}>
            {badgeText}
          </Text>
        </View>
      ) : null}

      <Text
        style={[
          styles.menuChevron,
          { color: isHovered ? titleColor : colors?.textMuted || '#95979D' },
          Platform.OS === 'web'
            ? ({
                transition: 'transform 150ms ease',
                transform: [{ translateX: isHovered ? 2 : 0 }],
              } as any)
            : null,
        ]}
      >
        ›
      </Text>
    </TouchableOpacity>
  );
}

export interface DesktopProfileSidebarProps {
  role: 'buyer' | 'seller';
  displayName: string;
  email: string;
  shortUid: string;
  uidCopied: boolean;
  onCopyUid: () => void;
  avatarUrl?: string;
  uploadingAvatar: boolean;
  onPickAvatar?: () => void;
  isSubscribed: boolean;
  isDeactivated: boolean;
  visibility?: string;
  country: string;
  languages: string;
  memberSince: string;
  onEditProfile: () => void;
  colors: any;
  isDark: boolean;
}

export function DesktopProfileSidebar({
  role,
  displayName,
  email,
  shortUid,
  uidCopied,
  onCopyUid,
  avatarUrl,
  uploadingAvatar,
  onPickAvatar,
  isSubscribed,
  isDeactivated,
  visibility = 'Online',
  country,
  languages,
  memberSince,
  onEditProfile,
  colors,
  isDark,
}: DesktopProfileSidebarProps) {
  const [avatarHovered, setAvatarHovered] = useState(false);
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#62646A';
  const hairline = isDark ? colors.border : '#E4E5E7';
  const cardBg = isDark ? colors.surface : '#FFFFFF';
  const canUpload = role === 'buyer' && !!onPickAvatar;

  return (
    <View
      style={[
        styles.sidebarCol,
        Platform.OS === 'web' ? ({ position: 'sticky', top: 24 } as any) : null,
      ]}
    >
      <View
        style={[
          styles.card,
          { backgroundColor: cardBg, borderColor: hairline },
          !isDark && styles.softCardShadow,
        ]}
      >
        <View style={styles.cardTopRow}>
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: isDeactivated ? '#FEF2F2' : '#ECFDF5',
                borderColor: isDeactivated ? '#FECACA' : '#BBF7D0',
              },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: isDeactivated ? '#EF4444' : '#22C55E' },
              ]}
            />
            <Text
              style={[
                styles.statusTxt,
                { color: isDeactivated ? '#B91C1C' : '#15803D' },
              ]}
            >
              {isDeactivated ? 'Deactivated' : visibility}
            </Text>
          </View>

          {isSubscribed ? (
            <View style={styles.proTag}>
              <Text style={styles.proTagTxt}>👑 PRO</Text>
            </View>
          ) : null}
        </View>

        <TouchableOpacity
          activeOpacity={canUpload ? 0.8 : 1}
          disabled={!canUpload || uploadingAvatar}
          onPress={canUpload ? onPickAvatar : undefined}
          accessibilityRole={canUpload ? 'button' : 'image'}
          accessibilityLabel={canUpload ? 'Upload profile photo' : 'Profile avatar'}
          style={[
            styles.avatarWrap,
            { backgroundColor: colors.brandSoft, borderColor: colors.brand },
            canUpload && Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
          ]}
          {...(Platform.OS === 'web' && canUpload
            ? ({
                onMouseEnter: () => setAvatarHovered(true),
                onMouseLeave: () => setAvatarHovered(false),
              } as any)
            : {})}
        >
          {uploadingAvatar ? (
            <ActivityIndicator size="small" color="#18181B" />
          ) : avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatarImg} />
          ) : (
            <Text style={styles.avatarFallback}>⚡️</Text>
          )}

          {canUpload && (avatarHovered || !avatarUrl) && !uploadingAvatar ? (
            <View style={styles.avatarOverlay}>
              <Text style={styles.avatarCamera}>📷</Text>
            </View>
          ) : null}
        </TouchableOpacity>

        <Text style={[styles.userName, { color: primaryText }]} numberOfLines={1}>
          {displayName}
        </Text>
        <Text style={[styles.userEmail, { color: secondaryText }]} numberOfLines={1}>
          {email}
        </Text>

        {shortUid ? (
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={onCopyUid}
            style={[
              styles.uidPill,
              {
                backgroundColor: isDark ? colors.surfaceMuted : '#F4F4F5',
                borderColor: hairline,
              },
              Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
            ]}
          >
            <Text selectable style={[styles.uidTxt, { color: secondaryText }]}>
              UID: {shortUid}
            </Text>
            <Text style={[styles.uidCopyTxt, { color: uidCopied ? '#15803D' : primaryText }]}>
              {uidCopied ? '✓ Copied' : 'Copy'}
            </Text>
          </TouchableOpacity>
        ) : null}

        <View style={styles.ctaWrap}>
          <PillButton
            title={role === 'buyer' ? 'Edit Profile' : 'Preview & Edit Provider Profile'}
            variant="outline"
            fullWidth
            isDark={isDark}
            onPress={onEditProfile}
          />
        </View>

        <View style={[styles.metaDivider, { backgroundColor: hairline }]} />

        <View style={styles.metaList}>
          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: secondaryText }]}>📍 From</Text>
            <Text style={[styles.metaVal, { color: primaryText }]}>{country || 'Malaysia'}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: secondaryText }]}>🌐 Speaks</Text>
            <Text style={[styles.metaVal, { color: primaryText }]}>{languages || 'English'}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: secondaryText }]}>👤 Member since</Text>
            <Text style={[styles.metaVal, { color: primaryText }]}>{memberSince}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: secondaryText }]}>🎭 Active mode</Text>
            <Text style={[styles.metaVal, { color: primaryText }]}>
              {role === 'buyer' ? 'Buyer' : 'Provider'}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

export function SignOutConfirmModal({
  visible,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Sign out of 5minute?</Text>
          <Text style={styles.modalDesc}>
            You will need to sign back in to manage your profile, orders, and messages.
          </Text>
          <View style={styles.modalActions}>
            <PillButton title="Cancel" variant="outline" onPress={onCancel} style={styles.flex1} />
            <PillButton title="Sign out" variant="danger" onPress={onConfirm} style={styles.flex1} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex1: {
    flex: 1,
  },
  pillBtnBase: {
    borderRadius: 9999,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  pillBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  pillBtnIcon: {
    lineHeight: 18,
  },
  pillBtnTxt: {
    fontFamily: FONT_SANS,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  nativeBtnShadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#18181B',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
      default: {},
    }),
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  menuIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    flexShrink: 0,
  },
  menuIcon: {
    fontSize: 16,
  },
  menuTextCol: {
    flex: 1,
    minWidth: 0,
    paddingRight: 8,
  },
  menuTitle: {
    fontFamily: FONT_SANS,
    fontSize: 15,
    fontWeight: '600',
  },
  menuSubtitle: {
    fontFamily: FONT_SANS,
    fontSize: 12.5,
    marginTop: 2,
  },
  menuBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    marginRight: 10,
  },
  menuBadgeTxt: {
    fontFamily: FONT_SANS,
    fontSize: 10.5,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  menuChevron: {
    fontSize: 20,
    fontWeight: '500',
    marginLeft: 4,
  },
  sidebarCol: {
    width: 340,
    flexShrink: 0,
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  softCardShadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#18181B',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 10,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 2px 10px rgba(24,24,27,0.04)',
      },
      default: {},
    }),
  },
  cardTopRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  statusTxt: {
    fontFamily: FONT_SANS,
    fontSize: 11.5,
    fontWeight: '600',
  },
  proTag: {
    backgroundColor: '#18181B',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#FDCB02',
  },
  proTagTxt: {
    fontFamily: FONT_SANS,
    fontSize: 10.5,
    fontWeight: '700',
    color: '#FDCB02',
    letterSpacing: 0.3,
  },
  avatarWrap: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarFallback: {
    fontSize: 38,
  },
  avatarOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(24,24,27,0.52)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarCamera: {
    fontSize: 20,
  },
  userName: {
    fontFamily: FONT_SANS,
    fontSize: 22,
    fontWeight: '600',
    letterSpacing: -0.4,
    marginTop: 14,
    textAlign: 'center',
  },
  userEmail: {
    fontFamily: FONT_SANS,
    fontSize: 13.5,
    marginTop: 3,
    textAlign: 'center',
  },
  uidPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 10,
  },
  uidTxt: {
    fontFamily: FONT_SANS,
    fontSize: 11.5,
    fontWeight: '500',
  },
  uidCopyTxt: {
    fontFamily: FONT_SANS,
    fontSize: 11.5,
    fontWeight: '600',
  },
  ctaWrap: {
    width: '100%',
    marginTop: 18,
  },
  metaDivider: {
    width: '100%',
    height: 1,
    marginVertical: 20,
  },
  metaList: {
    width: '100%',
    gap: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaLabel: {
    fontFamily: FONT_SANS,
    fontSize: 13.5,
  },
  metaVal: {
    fontFamily: FONT_SANS,
    fontSize: 13.5,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
  },
  modalTitle: {
    fontFamily: FONT_SANS,
    fontSize: 18,
    fontWeight: '600',
    color: '#18181B',
    marginBottom: 8,
  },
  modalDesc: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    color: '#62646A',
    marginBottom: 20,
    lineHeight: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
});