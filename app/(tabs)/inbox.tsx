// app/(tabs)/inbox.tsx (Merged Inbox + Clear "As Buyer" / "As Provider" Badges & Role Filters + Upwork Web Typography & Layout + Realtime Supabase Sync)
import { router, useFocusEffect } from 'expo-router';
import { createElement, useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { supabase } from '../../lib/supabase';
import { FONT_SANS, useTheme } from '../../theme';

type InboxFilter = 'All' | 'Buyer' | 'Provider' | 'Unread';
type MyChatRole = 'buyer' | 'seller';

interface InboxConversation {
  id: string;
  myRole: MyChatRole;
  isSelfChat: boolean;
  lastMessage: string;
  timeLabel: string;
  jobContext: string;
  unread: number;
  user: {
    id: string | null;
    name: string;
    avatar: string | null;
    isOnline: boolean;
  };
}

const webStyle = (obj: Record<string, any>) => (Platform.OS === 'web' ? (obj as any) : null);

const notifyUser = (title: string, message: string) => {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.alert === 'function') {
    window.alert(`${title}\n${message}`);
  } else {
    Alert.alert(title, message);
  }
};

const formatChatTime = (raw?: string | null) => {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '';

  const now = new Date();
  const isSameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();

  if (isSameDay) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate();

  if (isYesterday) return 'Yesterday';

  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};

function SearchOutlineIcon({ color, size = 15 }: { color: string; size?: number }) {
  if (Platform.OS !== 'web') {
    return <Text style={{ color, fontSize: size - 2 }}>🔍</Text>;
  }
  return createElement(
    'svg' as any,
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: color,
      strokeWidth: 1.6,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      style: { display: 'block', flexShrink: 0 },
    },
    [
      createElement('circle' as any, { key: '1', cx: 11, cy: 11, r: 7 }),
      createElement('path' as any, { key: '2', d: 'M20 20l-3.5-3.5' }),
    ]
  );
}

export default function InboxScreen() {
  const { colors, isDark } = useTheme();
  const { width: rawWidth } = useWindowDimensions();
  const viewportWidth = rawWidth > 0 ? rawWidth : 390;
  const isWide = viewportWidth >= 768;
  const isDesktop = viewportWidth >= 1024;

  const [activeFilter, setActiveFilter] = useState<InboxFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [userId, setUserId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<InboxConversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const hasLoadedRef = useRef(false);

  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#5E5E5E';
  const mutedText = isDark ? colors.textMuted : '#71717A';
  const pageBg = isDark ? colors.bg : '#FFFFFF';
  const headerBg = isDark ? (isDesktop ? colors.bg : colors.surface) : '#FFFFFF';
  const hairline = isDark ? colors.divider : '#EFEFEF';
  const rowHoverBg = isDark ? '#1A1A1F' : '#F9FAFB';
  const unreadBg = isDark ? 'rgba(253, 203, 2, 0.08)' : '#FFFDF2';

  const fetchInbox = useCallback(async (isSilent = false) => {
    if (!isSilent && !hasLoadedRef.current) setLoading(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setUserId(null);
        setConversations([]);
        hasLoadedRef.current = true;
        return;
      }

      const uid = session.user.id;
      setUserId(uid);

      const { data: convos, error } = await supabase
        .from('conversations')
        .select('*')
        .or(`buyer_id.eq.${uid},seller_id.eq.${uid}`)
        .order('updated_at', { ascending: false });

      if (error) throw error;

      if (convos && convos.length > 0) {
        const pIds = Array.from(
          new Set(convos.flatMap((c: any) => [c.buyer_id, c.seller_id]).filter(Boolean))
        );

        let pMap: Record<string, any> = {};
        if (pIds.length > 0) {
          const { data: profiles } = await supabase
            .from('profiles')
            .select('*')
            .in('id', pIds);
          pMap = (profiles || []).reduce((acc: Record<string, any>, p: any) => {
            acc[p.id] = p;
            return acc;
          }, {});
        }

        const enriched: InboxConversation[] = convos.map((c: any) => {
          const isSelfChat = c.buyer_id === uid && c.seller_id === uid;
          const isBuyer = c.buyer_id === uid;
          const otherPartyId = isBuyer ? c.seller_id : c.buyer_id;
          const otherProfile = (otherPartyId && pMap[otherPartyId]) || {};

          const baseName =
            otherProfile.display_name ||
            otherProfile.full_name ||
            otherProfile.username ||
            'Unknown User';
          const displayName = isSelfChat ? `${baseName} (You)` : baseName;

          return {
            id: c.id,
            myRole: isBuyer ? 'buyer' : 'seller',
            isSelfChat,
            lastMessage: c.last_message || 'Started a conversation',
            timeLabel: formatChatTime(c.updated_at || c.created_at),
            jobContext: c.job_title || 'General Inquiry',
            unread: 0,
            user: {
              id: otherPartyId || null,
              name: displayName,
              avatar: otherProfile.avatar_url || null,
              isOnline: otherProfile.visibility !== 'Offline',
            },
          };
        });

        setConversations(enriched);
      } else {
        setConversations([]);
      }
      hasLoadedRef.current = true;
    } catch (err) {
      console.error('Error fetching inbox:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchInbox(hasLoadedRef.current);
    }, [fetchInbox])
  );

  // Realtime sync for new messages and profile display-name updates
  useEffect(() => {
    if (!userId) return;

    const channelName = `inbox_global_updates_${userId}_${Date.now()}`;
    const channel = supabase
      .channel(channelName)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, () => {
        fetchInbox(true);
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles' }, () => {
        fetchInbox(true);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, fetchInbox]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchInbox(true);
  }, [fetchInbox]);

  const handleCreateTestChat = async () => {
    if (!userId) return;
    const { data, error } = await supabase
      .from('conversations')
      .insert([
        {
          job_id: 'test-job',
          job_title: 'Database Test Connect',
          buyer_id: userId,
          seller_id: userId,
          last_message: 'Testing Realtime...',
        },
      ])
      .select()
      .single();

    if (data) {
      router.push({ pathname: '/chat/[id]', params: { id: data.id } });
    } else {
      notifyUser('Error', 'Failed to create test chat: ' + (error?.message || ''));
    }
  };

  const allCount = conversations.length;
  const buyerCount = conversations.filter((c) => c.myRole === 'buyer').length;
  const providerCount = conversations.filter((c) => c.myRole === 'seller').length;
  const unreadCount = conversations.filter((c) => c.unread > 0).length;

  const filterOptions: { key: InboxFilter; label: string; count: number }[] = [
    { key: 'All', label: 'All', count: allCount },
    { key: 'Buyer', label: 'Buyer', count: buyerCount },
    { key: 'Provider', label: 'Provider', count: providerCount },
    { key: 'Unread', label: 'Unread', count: unreadCount },
  ];

  const cleanQuery = searchQuery.trim().toLowerCase();
  const filteredConversations = conversations
    .filter((c) => {
      if (activeFilter === 'Buyer') return c.myRole === 'buyer';
      if (activeFilter === 'Provider') return c.myRole === 'seller';
      if (activeFilter === 'Unread') return c.unread > 0;
      return true;
    })
    .filter((c) => {
      if (!cleanQuery) return true;
      return (
        c.user.name.toLowerCase().includes(cleanQuery) ||
        c.jobContext.toLowerCase().includes(cleanQuery) ||
        c.lastMessage.toLowerCase().includes(cleanQuery)
      );
    });

  const getEmptyCopy = () => {
    if (cleanQuery) {
      return {
        title: 'No matching conversations',
        sub: 'Try another name, service title, or keyword.',
      };
    }
    if (activeFilter === 'Buyer') {
      return {
        title: 'No buyer messages yet',
        sub: 'Conversations you start with local providers will appear here.',
      };
    }
    if (activeFilter === 'Provider') {
      return {
        title: 'No provider messages yet',
        sub: 'Customer inquiries and order chats will appear here.',
      };
    }
    if (activeFilter === 'Unread') {
      return {
        title: 'All caught up',
        sub: 'You have no unread messages right now.',
      };
    }
    return {
      title: 'Your inbox is empty',
      sub: 'All your buyer and provider conversations stay in one place.',
    };
  };

  const emptyCopy = getEmptyCopy();

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: pageBg }]}>
      {/* Header */}
      <View style={{ backgroundColor: headerBg, width: '100%' }}>
        <View
          style={[
            styles.headerContainer,
            isDesktop && styles.headerContainerDesktop,
            { backgroundColor: headerBg },
          ]}
        >
          <View style={{ flex: 1, minWidth: 0, paddingRight: 12 }}>
            <Text
              style={[
                styles.headerTitle,
                isDesktop && styles.headerTitleDesktop,
                { color: primaryText },
              ]}
              numberOfLines={1}
            >
              Inbox
            </Text>
            {isDesktop && (
              <Text style={[styles.headerSub, { color: secondaryText }]}>
                All buyer and provider conversations in one place, labeled by your role.
              </Text>
            )}
          </View>

          {userId && (
            <View
              style={[
                styles.searchBox,
                isWide && styles.searchBoxWide,
                { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
              ]}
            >
              <SearchOutlineIcon color={mutedText} size={15} />
              <TextInput
                style={[styles.searchInput, { color: primaryText }]}
                placeholder="Search messages"
                placeholderTextColor={mutedText}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery ? (
                <TouchableOpacity
                  onPress={() => setSearchQuery('')}
                  style={[{ paddingLeft: 6 }, webStyle({ cursor: 'pointer' })]}
                  accessibilityLabel="Clear search"
                >
                  <Text style={[styles.clearTxt, { color: mutedText }]}>✕</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )}
        </View>
      </View>

      {/* Filter Chips */}
      {userId && (
        <View
          style={[
            styles.filterWrapper,
            { backgroundColor: headerBg, borderBottomColor: hairline },
          ]}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={isDesktop ? styles.filterDesktopWrap : undefined}
            contentContainerStyle={[
              styles.filterScroll,
              isDesktop && styles.filterScrollDesktop,
            ]}
          >
            {filterOptions.map((opt) => {
              const isActive = activeFilter === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isActive }}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: isActive
                        ? isDark
                          ? '#FDCB02'
                          : '#18181B'
                        : isDark
                        ? '#1E1E22'
                        : '#F7F7F7',
                      borderColor: isActive
                        ? isDark
                          ? '#FDCB02'
                          : '#18181B'
                        : isDark
                        ? colors.border
                        : '#E5E7EB',
                    },
                    webStyle({ cursor: 'pointer', transition: 'background-color 140ms ease' }),
                  ]}
                  onPress={() => setActiveFilter(opt.key)}
                >
                  <Text
                    style={[
                      styles.filterChipTxt,
                      {
                        color: isActive
                          ? isDark
                            ? '#18181B'
                            : '#FFFFFF'
                          : isDark
                          ? colors.textSecondary
                          : '#404145',
                        fontWeight: isActive ? '600' : '500',
                      },
                    ]}
                  >
                    {opt.label} ({opt.count})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Conversation List */}
      <ScrollView
        style={styles.listContainer}
        contentContainerStyle={[
          styles.listContent,
          isDesktop && styles.listContentDesktop,
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />
        }
      >
        {loading && conversations.length === 0 ? (
          <ActivityIndicator size="large" color="#FDCB02" style={{ marginTop: 64 }} />
        ) : !userId ? (
          <View style={styles.emptyState}>
            <Text style={{ fontSize: 40 }}>💬</Text>
            <Text style={[styles.emptyTitle, { color: primaryText }]}>Sign in to view your inbox</Text>
            <Text style={[styles.emptySub, { color: secondaryText }]}>
              Keep track of your buyer inquiries and provider leads in one place.
            </Text>
            <TouchableOpacity
              activeOpacity={0.88}
              style={[styles.primaryPillBtn, webStyle({ cursor: 'pointer' })]}
              onPress={() => router.push('/auth')}
            >
              <Text style={styles.primaryPillBtnTxt}>Sign in</Text>
            </TouchableOpacity>
          </View>
        ) : filteredConversations.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={{ fontSize: 40 }}>📭</Text>
            <Text style={[styles.emptyTitle, { color: primaryText }]}>{emptyCopy.title}</Text>
            <Text style={[styles.emptySub, { color: secondaryText }]}>{emptyCopy.sub}</Text>
            {activeFilter === 'All' && !cleanQuery && (
              <TouchableOpacity
                activeOpacity={0.88}
                style={[styles.primaryPillBtn, webStyle({ cursor: 'pointer' })]}
                onPress={handleCreateTestChat}
              >
                <Text style={styles.primaryPillBtnTxt}>Create Test Conversation</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          filteredConversations.map((chat, idx) => {
            const isProviderRole = chat.myRole === 'seller';
            const isHovered = Platform.OS === 'web' && hoveredId === chat.id;
            const isUnread = chat.unread > 0;
            const isLast = idx === filteredConversations.length - 1;

            return (
              <TouchableOpacity
                key={chat.id}
                activeOpacity={0.75}
                style={[
                  styles.chatCard,
                  isDesktop && styles.chatCardDesktop,
                  !isLast && { borderBottomWidth: 1, borderBottomColor: hairline },
                  isUnread && { backgroundColor: unreadBg },
                  !isUnread && isHovered && { backgroundColor: rowHoverBg },
                  webStyle({ cursor: 'pointer', transition: 'background-color 140ms ease' }),
                ]}
                onPress={() =>
                  router.push({ pathname: '/chat/[id]', params: { id: chat.id } })
                }
                {...(webStyle({
                  onMouseEnter: () => setHoveredId(chat.id),
                  onMouseLeave: () => setHoveredId((prev) => (prev === chat.id ? null : prev)),
                }) || {})}
              >
                {/* Avatar */}
                <View style={styles.avatarContainer}>
                  {chat.user.avatar ? (
                    <Image source={{ uri: chat.user.avatar }} style={styles.avatarImg} />
                  ) : (
                    <View
                      style={[
                        styles.avatarPlaceholder,
                        {
                          backgroundColor: isProviderRole
                            ? isDark
                              ? colors.brandSoft
                              : '#FEF9C3'
                            : isDark
                            ? '#27272A'
                            : '#F3F4F6',
                          borderColor: isProviderRole
                            ? isDark
                              ? colors.brandBorder
                              : '#FDE047'
                            : isDark
                            ? '#3F3F46'
                            : '#E5E7EB',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.avatarInitial,
                          {
                            color: isProviderRole
                              ? isDark
                                ? '#FDCB02'
                                : '#18181B'
                              : primaryText,
                          },
                        ]}
                      >
                        {chat.user.name.substring(0, 1).toUpperCase()}
                      </Text>
                    </View>
                  )}
                  {chat.user.isOnline && (
                    <View style={[styles.onlineDot, { borderColor: isUnread ? unreadBg : pageBg }]} />
                  )}
                </View>

                {/* 3-Line Content: Name + Time / My Role Pill + Job Title / Last Message */}
                <View style={styles.chatContent}>
                  <View style={styles.chatHeaderRow}>
                    <Text
                      style={[
                        styles.chatTitle,
                        { color: primaryText, fontWeight: isUnread ? '700' : '600' },
                      ]}
                      numberOfLines={1}
                    >
                      {chat.user.name}
                    </Text>
                    <Text style={[styles.chatTime, { color: mutedText }]}>{chat.timeLabel}</Text>
                  </View>

                  <View style={styles.metaRow}>
                    <View
                      style={[
                        styles.rolePill,
                        isProviderRole
                          ? {
                              backgroundColor: isDark ? 'rgba(253, 203, 2, 0.14)' : '#FEF9C3',
                              borderColor: isDark ? 'rgba(253, 203, 2, 0.45)' : 'rgba(202, 138, 4, 0.28)',
                            }
                          : {
                              backgroundColor: isDark ? '#27272A' : '#F3F4F6',
                              borderColor: isDark ? '#3F3F46' : '#E5E7EB',
                            },
                      ]}
                    >
                      <Text
                        style={[
                          styles.rolePillTxt,
                          {
                            color: isProviderRole
                              ? isDark
                                ? '#FDCB02'
                                : '#854D0E'
                              : isDark
                              ? '#D4D4D8'
                              : '#52525B',
                          },
                        ]}
                      >
                        {isProviderRole ? 'As Provider' : 'As Buyer'}
                      </Text>
                    </View>
                    <Text style={[styles.jobContextTxt, { color: secondaryText }]} numberOfLines={1}>
                      {chat.jobContext}
                    </Text>
                  </View>

                  <View style={styles.messageRow}>
                    <Text
                      style={[
                        styles.lastMessage,
                        {
                          color: isUnread ? primaryText : mutedText,
                          fontWeight: isUnread ? '500' : '400',
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {chat.lastMessage}
                    </Text>
                    {isUnread && (
                      <View style={styles.unreadBadge}>
                        <Text style={styles.unreadBadgeTxt}>{chat.unread}</Text>
                      </View>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 12,
    width: '100%',
  },
  headerContainerDesktop: {
    maxWidth: 1200,
    alignSelf: 'center',
    paddingHorizontal: 36,
    paddingTop: 28,
    paddingBottom: 18,
  },
  headerTitle: {
    fontFamily: FONT_SANS,
    fontSize: 24,
    fontWeight: '500',
    lineHeight: 30,
    letterSpacing: -0.6,
  },
  headerTitleDesktop: {
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.9,
  },
  headerSub: {
    fontFamily: FONT_SANS,
    fontSize: 15,
    fontWeight: '400',
    lineHeight: 22,
    marginTop: 4,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    width: 155,
    flexShrink: 0,
    gap: 8,
  },
  searchBoxWide: {
    width: 260,
    paddingVertical: 9,
  },
  searchInput: {
    fontFamily: FONT_SANS,
    flex: 1,
    fontSize: 14,
    fontWeight: '400',
    ...Platform.select({
      web: { outlineStyle: 'none' as any },
      default: {},
    }),
  },
  clearTxt: {
    fontFamily: FONT_SANS,
    fontSize: 12,
    fontWeight: '600',
  },

  filterWrapper: {
    borderBottomWidth: 1,
    width: '100%',
  },
  filterDesktopWrap: {
    maxWidth: 1200,
    alignSelf: 'center',
    width: '100%',
  },
  filterScroll: {
    paddingHorizontal: 20,
    paddingBottom: 14,
    paddingTop: 2,
    gap: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  filterScrollDesktop: {
    paddingHorizontal: 36,
    paddingBottom: 16,
    gap: 10,
  },
  filterChip: {
    paddingVertical: 7,
    paddingHorizontal: 15,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterChipTxt: {
    fontFamily: FONT_SANS,
    fontSize: 13.5,
    lineHeight: 18,
  },

  listContainer: { flex: 1, width: '100%' },
  listContent: {
    paddingBottom: 130,
  },
  listContentDesktop: {
    maxWidth: 1200,
    alignSelf: 'center',
    width: '100%',
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 120,
  },

  chatCard: {
    flexDirection: 'row',
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  chatCardDesktop: {
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 14,
    flexShrink: 0,
  },
  avatarImg: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitial: {
    fontFamily: FONT_SANS,
    fontSize: 16,
    fontWeight: '600',
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#22C55E',
    borderWidth: 2,
  },

  chatContent: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  chatHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 4,
    gap: 10,
  },
  chatTitle: {
    fontFamily: FONT_SANS,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.1,
    flex: 1,
    minWidth: 0,
  },
  chatTime: {
    fontFamily: FONT_SANS,
    fontSize: 12,
    fontWeight: '500',
    flexShrink: 0,
  },

  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  rolePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
    flexShrink: 0,
  },
  rolePillTxt: {
    fontFamily: FONT_SANS,
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 14,
    letterSpacing: 0.1,
  },
  jobContextTxt: {
    fontFamily: FONT_SANS,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
    flex: 1,
    minWidth: 0,
  },

  messageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  lastMessage: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
    minWidth: 0,
  },
  unreadBadge: {
    backgroundColor: '#FDCB02',
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  unreadBadgeTxt: {
    fontFamily: FONT_SANS,
    fontSize: 11,
    fontWeight: '700',
    color: '#18181B',
  },

  emptyState: {
    alignItems: 'center',
    marginTop: 88,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontFamily: FONT_SANS,
    fontSize: 18,
    fontWeight: '500',
    letterSpacing: -0.3,
    marginTop: 14,
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySub: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 340,
  },
  primaryPillBtn: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 999,
    marginTop: 22,
  },
  primaryPillBtnTxt: {
    fontFamily: FONT_SANS,
    color: '#18181B',
    fontWeight: '600',
    fontSize: 14,
  },
});