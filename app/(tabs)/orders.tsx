// app/(tabs)/orders.tsx (Role-Synced Buyer Orders / Provider Orders via CatDoesStore + Upwork Web Typography & Layout + Buyer Provider Rating & Comment Modal + Full Existing Logic Preserved)
import { router, useFocusEffect } from 'expo-router';
import { createElement, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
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
import {
  deleteProviderReview,
  fetchMyReviewsByBuyer,
  ProviderReview,
  saveProviderReview,
  showFeedback,
} from '../../lib/savedAndReviews';
import { supabase } from '../../lib/supabase';
import { FONT_SANS, useTheme } from '../../theme';

type AppRole = 'buyer' | 'seller';

const ORDER_TABS = ['Priority', 'Active', 'Incomplete', 'Late', 'Delivered', 'Completed', 'Cancelled', 'Starred'];

const webStyle = (obj: Record<string, any>) => (Platform.OS === 'web' ? (obj as any) : null);

// Safely ensure CatDoesStore preserves subscribe/setRole if /orders is opened directly
const ensureCatDoesStore = () => {
  const g = global as any;
  if (!g.CatDoesStore || typeof g.CatDoesStore !== 'object') {
    g.CatDoesStore = {};
  }
  if (!g.CatDoesStore.role) g.CatDoesStore.role = 'buyer';
  if (!Array.isArray(g.CatDoesStore.listeners)) g.CatDoesStore.listeners = [];
  if (typeof g.CatDoesStore.setRole !== 'function') {
    g.CatDoesStore.setRole = function setRole(newRole: AppRole) {
      this.role = newRole;
      (this.listeners || []).forEach((l: any) => {
        try {
          l(newRole);
        } catch {}
      });
    };
  }
  if (typeof g.CatDoesStore.subscribe !== 'function') {
    g.CatDoesStore.subscribe = function subscribe(listener: any) {
      if (!Array.isArray(this.listeners)) this.listeners = [];
      this.listeners.push(listener);
      return () => {
        this.listeners = (this.listeners || []).filter((l: any) => l !== listener);
      };
    };
  }
  return g.CatDoesStore;
};

const parseJsonArray = (val: any) => {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  try {
    return JSON.parse(val);
  } catch {
    return [];
  }
};

const formatDate = (ds: string) => {
  if (!ds) return '';
  const d = new Date(ds);
  return `${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;
};

const matchesOrderStatusTab = (statusRaw: string, tabName: string) => {
  const s = (statusRaw || '').toLowerCase();
  if (tabName === 'Active') return s === 'pending' || s === 'in_progress';
  if (tabName === 'Completed') return s === 'completed';
  if (tabName === 'Cancelled') return s === 'cancelled';
  if (tabName === 'Delivered') return s === 'delivered';
  return false;
};

function StarButtonIcon({ filled, size = 28, color }: { filled: boolean; size?: number; color: string }) {
  if (Platform.OS === 'web') {
    return createElement(
      'svg' as any,
      {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: filled ? color : 'none',
        stroke: color,
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        style: { display: 'block' },
      },
      createElement('polygon' as any, {
        points:
          '12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2',
      })
    );
  }
  return <Text style={{ fontSize: size, color }}>{filled ? '★' : '☆'}</Text>;
}

export default function OrdersScreen() {
  const { colors, isDark } = useTheme();
  const { width: rawWidth } = useWindowDimensions();
  const viewportWidth = rawWidth > 0 ? rawWidth : 390;
  const isWide = viewportWidth >= 768;
  const isDesktop = viewportWidth >= 1024;

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('Active');
  const [searchQuery, setSearchQuery] = useState('');

  const [userId, setUserId] = useState<string | null>(null);
  const [currentRole, setCurrentRole] = useState<AppRole>(() => ensureCatDoesStore().role || 'buyer');

  // Buyer Provider Review state
  const [myReviewsByProvider, setMyReviewsByProvider] = useState<Record<string, ProviderReview>>({});
  const [reviewOrder, setReviewOrder] = useState<any | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [savingReview, setSavingReview] = useState(false);
  const [deletingReview, setDeletingReview] = useState(false);

  const isSeller = currentRole === 'seller';
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#5E5E5E';
  const pageBg = isDark ? colors.bg : isDesktop ? '#FFFFFF' : colors.bg;
  const headerBg = isDark ? (isDesktop ? colors.bg : colors.surface) : '#FFFFFF';
  const hairline = isDark ? colors.divider : '#EFEFEF';

  const fetchOrders = async (isSilent = false) => {
    if (!isSilent && orders.length === 0) setLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        setUserId(null);
        setOrders([]);
        setMyReviewsByProvider({});
        setReviewOrder(null);
        return;
      }

      const currentUserId = session.user.id;
      setUserId(currentUserId);

      const [{ data: rawOrders, error }, reviewMap] = await Promise.all([
        supabase
          .from('orders')
          .select(`*, service:services(title, image_urls, price_lite)`)
          .or(`seller_id.eq.${currentUserId},buyer_id.eq.${currentUserId}`)
          .order('created_at', { ascending: false }),
        fetchMyReviewsByBuyer(currentUserId),
      ]);

      setMyReviewsByProvider(reviewMap);

      if (error) throw error;
      if (!rawOrders || rawOrders.length === 0) {
        setOrders([]);
        return;
      }

      const profileIds = new Set<string>();
      rawOrders.forEach((o: any) => {
        if (o.buyer_id) profileIds.add(o.buyer_id);
        if (o.seller_id) profileIds.add(o.seller_id);
      });

      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, full_name, display_name, avatar_url')
        .in('id', Array.from(profileIds));

      const profileMap: Record<string, any> = {};
      if (profilesData) {
        profilesData.forEach((p: any) => {
          profileMap[p.id] = p;
        });
      }

      const enrichedOrders = rawOrders.map((o: any) => ({
        ...o,
        buyer: profileMap[o.buyer_id] || null,
        seller: profileMap[o.seller_id] || null,
      }));

      setOrders(enrichedOrders);
    } catch (e) {
      console.error('Error fetching orders:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Subscribe to global Buyer / Provider switches while mounted
  useEffect(() => {
    const store = ensureCatDoesStore();
    const unsub = store.subscribe((nextRole: AppRole) => {
      const normalized: AppRole = nextRole === 'seller' ? 'seller' : 'buyer';
      setCurrentRole(normalized);
      if (normalized !== 'buyer') {
        setReviewOrder(null);
      }
    });
    return unsub;
  }, []);

  useFocusEffect(
    useCallback(() => {
      const globalRole: AppRole = ensureCatDoesStore().role === 'seller' ? 'seller' : 'buyer';
      setCurrentRole(globalRole);
      if (globalRole !== 'buyer') {
        setReviewOrder(null);
      }
      fetchOrders();
    }, [])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchOrders();
  }, [currentRole]);

  useEffect(() => {
    if (!userId) return;

    const uniqueChannelName = `orders_global_updates_${userId}_${Date.now()}`;

    const channel = supabase
      .channel(uniqueChannelName)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
        fetchOrders(true);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const openReviewModal = (orderItem: any) => {
    if (currentRole !== 'buyer') return;
    const providerId = orderItem?.seller_id;
    if (!providerId) return;
    const existing = myReviewsByProvider[providerId];
    setReviewOrder(orderItem);
    setReviewRating(existing?.rating || 5);
    setReviewComment(existing?.comment || '');
  };

  const handleSubmitReview = async () => {
    if (currentRole !== 'buyer' || !reviewOrder?.seller_id) return;
    setSavingReview(true);
    try {
      const res = await saveProviderReview({
        providerId: reviewOrder.seller_id,
        rating: reviewRating,
        comment: reviewComment,
        orderId: reviewOrder.id,
      });
      if (!res.ok || !res.review) {
        showFeedback('Review Failed', res.error || 'Could not save your review.');
        return;
      }
      setMyReviewsByProvider((prev) => ({
        ...prev,
        [reviewOrder.seller_id]: res.review!,
      }));
      setReviewOrder(null);
      showFeedback('Thank You!', 'Your rating and comment have been saved.');
    } finally {
      setSavingReview(false);
    }
  };

  const handleDeleteReview = async () => {
    if (currentRole !== 'buyer' || !reviewOrder?.seller_id) return;
    setDeletingReview(true);
    try {
      const res = await deleteProviderReview(reviewOrder.seller_id);
      if (!res.ok) {
        showFeedback('Delete Failed', res.error || 'Could not delete your review.');
        return;
      }
      setMyReviewsByProvider((prev) => {
        const next = { ...prev };
        delete next[reviewOrder.seller_id];
        return next;
      });
      setReviewOrder(null);
      showFeedback('Deleted', 'Your review has been removed.');
    } finally {
      setDeletingReview(false);
    }
  };

  const handleStartRealChat = async (targetId: string, orderTitle: string) => {
    if (!userId) return;
    const buyer_id = isSeller ? targetId : userId;
    const seller_id = isSeller ? userId : targetId;

    try {
      const { data: existingConvo } = await supabase
        .from('conversations')
        .select('id')
        .eq('buyer_id', buyer_id)
        .eq('seller_id', seller_id)
        .limit(1)
        .maybeSingle();
      if (existingConvo) {
        router.push({ pathname: '/chat/[id]', params: { id: existingConvo.id } });
      } else {
        const { data: newConvo, error: insertError } = await supabase
          .from('conversations')
          .insert([
            {
              job_title: orderTitle,
              buyer_id,
              seller_id,
              last_message: 'Started a new conversation from order',
            },
          ])
          .select()
          .single();
        if (insertError) throw insertError;
        router.push({ pathname: '/chat/[id]', params: { id: newConvo.id } });
      }
    } catch (err: any) {
      showFeedback('Error', 'Failed to start chat: ' + err.message);
    }
  };

  const handleUpdateOrderStatus = async (orderItem: any, newStatus: string) => {
    const orderId = orderItem.id;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .update({ status: newStatus })
        .eq('id', orderId)
        .select()
        .single();
      if (error) throw error;
      if (!data) throw new Error('RLS Blocked: Update permission denied.');

      setOrders((prevOrders) =>
        prevOrders.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );

      if (newStatus === 'in_progress') showFeedback('Started', 'Work started! Order is now in progress.');
      if (newStatus === 'delivered') showFeedback('Delivered', 'Work delivered! Waiting for buyer to approve.');
      if (newStatus === 'completed' && currentRole === 'buyer') {
        openReviewModal({ ...orderItem, status: 'completed' });
      }
    } catch (err: any) {
      showFeedback('Update Failed', err.message);
    } finally {
      setLoading(false);
    }
  };

  const roleOrders = !userId
    ? []
    : orders.filter((o) => (isSeller ? o.seller_id === userId : o.buyer_id === userId));

  const cleanQuery = searchQuery.trim().toLowerCase();
  const filteredOrders = roleOrders
    .filter((o) => matchesOrderStatusTab(o.status, activeTab))
    .filter(
      (o) =>
        !cleanQuery ||
        (o.service?.title || '').toLowerCase().includes(cleanQuery) ||
        (o.id || '').toLowerCase().includes(cleanQuery)
    );

  const getTabCount = (tabName: string) =>
    roleOrders.filter((o) => matchesOrderStatusTab(o.status, tabName)).length;

  const renderOrderItem = ({ item }: { item: any }) => {
    const imgs = parseJsonArray(item.service?.image_urls);
    const status = (item.status || 'PENDING').toUpperCase();
    const targetUser = isSeller ? item.buyer : item.seller;
    const targetName =
      targetUser?.display_name ||
      targetUser?.full_name ||
      (isSeller ? 'Buyer' : 'Provider');

    const isCompleted = status === 'COMPLETED';
    const isCancelled = status === 'CANCELLED';
    const existingReview =
      !isSeller && item.seller_id ? myReviewsByProvider[item.seller_id] : undefined;

    const renderActionButton = () => {
      if (!isSeller) {
        if (status === 'DELIVERED') {
          return (
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnGreen, webStyle({ cursor: 'pointer' })]}
              activeOpacity={0.75}
              onPress={(e: any) => {
                e?.stopPropagation?.();
                handleUpdateOrderStatus(item, 'completed');
              }}
            >
              <Text style={[styles.actionBtnTxt, { color: '#FFF' }]}>✓ Approve & Complete</Text>
            </TouchableOpacity>
          );
        }
        if (status === 'COMPLETED' && item.seller_id && item.seller_id !== userId) {
          return (
            <TouchableOpacity
              style={[
                styles.actionBtn,
                existingReview
                  ? {
                      backgroundColor: colors.surfaceMuted,
                      borderWidth: 1,
                      borderColor: colors.borderStrong,
                    }
                  : { backgroundColor: colors.brand },
                webStyle({ cursor: 'pointer' }),
              ]}
              activeOpacity={0.75}
              onPress={(e: any) => {
                e?.stopPropagation?.();
                openReviewModal(item);
              }}
            >
              <Text
                style={[
                  styles.actionBtnTxt,
                  existingReview ? { color: primaryText } : { color: colors.brandText },
                ]}
              >
                {existingReview
                  ? `★ Rated ${existingReview.rating.toFixed(1)} · Edit Review`
                  : '★ Rate & Review Provider'}
              </Text>
            </TouchableOpacity>
          );
        }
        return null;
      }

      if (status === 'COMPLETED' || status === 'CANCELLED') return null;
      if (status === 'DELIVERED') {
        return (
          <View style={[styles.actionBtn, { backgroundColor: colors.surfaceMuted }]}>
            <Text style={[styles.actionBtnTxt, { color: secondaryText }]}>
              Waiting for Buyer Approval
            </Text>
          </View>
        );
      }
      return (
        <TouchableOpacity
          style={[
            styles.actionBtn,
            status === 'IN_PROGRESS' ? styles.actionBtnGreen : { backgroundColor: colors.brand },
            webStyle({ cursor: 'pointer' }),
          ]}
          activeOpacity={0.75}
          onPress={(e: any) => {
            e?.stopPropagation?.();
            if (status === 'PENDING') handleUpdateOrderStatus(item, 'in_progress');
            if (status === 'IN_PROGRESS') handleUpdateOrderStatus(item, 'delivered');
          }}
        >
          <Text
            style={[
              styles.actionBtnTxt,
              status === 'IN_PROGRESS' ? { color: '#FFF' } : { color: colors.brandText },
            ]}
          >
            {status === 'IN_PROGRESS' ? 'Deliver Work' : 'Start Work'}
          </Text>
        </TouchableOpacity>
      );
    };

    return (
      <TouchableOpacity
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
          !isDark && styles.cardShadowLight,
          webStyle({ cursor: 'pointer' }),
        ]}
        activeOpacity={0.9}
        onPress={() => {
          router.push({ pathname: '/order-detail', params: { id: item.id, viewRole: currentRole } });
        }}
      >
        <View style={styles.cardBody}>
          {imgs.length > 0 ? (
            <Image source={{ uri: imgs[0] }} style={styles.serviceImg} />
          ) : (
            <View style={[styles.serviceImgPlaceholder, { backgroundColor: colors.surfaceMuted }]} />
          )}
          <View style={styles.serviceInfo}>
            <Text style={[styles.priceText, { color: colors.accentPrice }]}>
              MYR {item.price_paid || item.service?.price_lite || '0'}
            </Text>
            <Text style={[styles.serviceTitle, { color: secondaryText }]} numberOfLines={2}>
              {item.service?.title || 'Custom Service'}
            </Text>
          </View>
        </View>

        <View style={styles.buyerRowWrapper}>
          <TouchableOpacity
            style={[styles.buyerClickableArea, webStyle({ cursor: 'pointer' })]}
            activeOpacity={0.65}
            onPress={(e: any) => {
              e?.stopPropagation?.();
              if (targetUser?.id) {
                handleStartRealChat(targetUser.id, item.service?.title || 'Custom Service');
              }
            }}
          >
            <View style={[styles.avatarContainer, { backgroundColor: colors.surfaceMuted }]}>
              {targetUser?.avatar_url ? (
                <Image source={{ uri: targetUser.avatar_url }} style={styles.buyerAvatar} />
              ) : (
                <Text style={{ fontSize: 13 }}>👤</Text>
              )}
            </View>
            <Text style={[styles.buyerName, { color: secondaryText }]} numberOfLines={1}>
              {targetName}
            </Text>
            <View
              style={[
                styles.chatBadge,
                { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.chatBadgeTxt, { color: primaryText }]}>💬 Chat</Text>
            </View>
          </TouchableOpacity>

          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: isCompleted
                  ? colors.successSoft
                  : isCancelled
                  ? colors.dangerSoft
                  : colors.brandSoft,
              },
            ]}
          >
            <Text
              style={[
                styles.statusPillTxt,
                {
                  color: isCompleted
                    ? colors.success
                    : isCancelled
                    ? colors.danger
                    : isDark
                    ? colors.brand
                    : '#854D0E',
                },
              ]}
            >
              {status}
            </Text>
          </View>
        </View>

        <View style={[styles.cardBottomRow, { borderTopColor: hairline }]}>
          <Text style={[styles.orderDateBold, { color: primaryText }]}>
            {formatDate(item.created_at)}
          </Text>
          <Text style={[styles.moreDots, { color: colors.textMuted }]}>•••</Text>
        </View>

        {renderActionButton()}
      </TouchableOpacity>
    );
  };

  const reviewProviderName =
    reviewOrder?.seller?.display_name || reviewOrder?.seller?.full_name || 'Provider';
  const isEditingExistingReview = Boolean(
    reviewOrder?.seller_id && myReviewsByProvider[reviewOrder.seller_id]
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: pageBg }]}>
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
                styles.mainTitle,
                isDesktop && styles.mainTitleDesktop,
                { color: primaryText },
              ]}
              numberOfLines={1}
            >
              {isSeller ? 'Provider Orders' : 'Buyer Orders'}
            </Text>
            {isDesktop && (
              <Text style={[styles.headerSub, { color: secondaryText }]}>
                {isSeller
                  ? 'Track incoming customer orders, deliver work, and monitor status.'
                  : 'Track services you purchased, approve deliveries, and leave reviews.'}
              </Text>
            )}
          </View>

          <View
            style={[
              styles.searchBox,
              isWide && styles.searchBoxWide,
              { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.searchIcon, { color: colors.textMuted }]}>🔍</Text>
            <TextInput
              style={[styles.searchInput, { color: primaryText }]}
              placeholder="Search orders"
              placeholderTextColor={colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </View>
      </View>

      <View
        style={[
          styles.tabsWrapper,
          { backgroundColor: headerBg, borderBottomColor: hairline },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={isDesktop ? styles.tabsScrollDesktopWrap : undefined}
          contentContainerStyle={[styles.tabsScroll, isDesktop && styles.tabsScrollDesktop]}
        >
          {ORDER_TABS.map((tab) => {
            const count = getTabCount(tab);
            const isActive = activeTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                activeOpacity={0.75}
                style={[
                  styles.tabBtn,
                  isActive && {
                    borderBottomColor: isDark ? colors.brand : '#18181B',
                    borderBottomWidth: 2,
                  },
                  webStyle({ cursor: 'pointer' }),
                ]}
                onPress={() => setActiveTab(tab)}
              >
                <Text
                  style={[
                    styles.tabTxt,
                    { color: isActive ? primaryText : colors.textMuted },
                    isActive && { fontWeight: '600' },
                  ]}
                >
                  {tab} ({count})
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading && !refreshing ? (
        <ActivityIndicator size="large" color={colors.brand} style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={(item) => item.id}
          renderItem={renderOrderItem}
          contentContainerStyle={[
            styles.listContent,
            isDesktop && styles.listContentDesktop,
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />
          }
          ListEmptyComponent={() => (
            <View style={styles.emptyState}>
              <Text style={{ fontSize: 40, marginBottom: 10 }}>📦</Text>
              <Text style={[styles.emptyTitle, { color: primaryText }]}>No orders found</Text>
              <Text style={[styles.emptySub, { color: secondaryText }]}>
                You don't have any {activeTab.toLowerCase()} {isSeller ? 'provider' : 'buyer'} orders right now.
              </Text>
            </View>
          )}
        />
      )}

      {/* Buyer Star Rating & Comment Modal */}
      <Modal
        visible={!isSeller && Boolean(reviewOrder)}
        transparent
        animationType="fade"
        onRequestClose={() => setReviewOrder(null)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.reviewSheet,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.reviewHeaderRow}>
              <Text style={[styles.reviewTitle, { color: primaryText }]}>
                {isEditingExistingReview ? 'Edit Provider Review' : 'Rate & Review Provider'}
              </Text>
              <TouchableOpacity
                onPress={() => setReviewOrder(null)}
                style={webStyle({ cursor: 'pointer' })}
              >
                <Text style={[styles.reviewClose, { color: secondaryText }]}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.reviewProviderLabel, { color: primaryText }]} numberOfLines={1}>
              {reviewProviderName}
            </Text>
            <Text style={[styles.reviewServiceLabel, { color: secondaryText }]} numberOfLines={2}>
              {reviewOrder?.service?.title || 'Completed Service'}
            </Text>

            <View style={styles.starPickerRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={star}
                  activeOpacity={0.75}
                  onPress={() => setReviewRating(star)}
                  style={[styles.starHit, webStyle({ cursor: 'pointer' })]}
                  accessibilityLabel={`Rate ${star} out of 5 stars`}
                >
                  <StarButtonIcon
                    filled={star <= reviewRating}
                    size={32}
                    color={star <= reviewRating ? '#FDCB02' : isDark ? '#52525B' : '#CBD5E1'}
                  />
                </TouchableOpacity>
              ))}
            </View>
            <Text style={[styles.ratingLabelTxt, { color: secondaryText }]}>
              {reviewRating} / 5 stars
            </Text>

            <TextInput
              style={[
                styles.reviewInput,
                {
                  backgroundColor: isDark ? colors.surfaceElevated : '#F8FAFC',
                  borderColor: colors.borderStrong,
                  color: primaryText,
                },
              ]}
              placeholder="Share your experience (optional, up to 1000 characters)..."
              placeholderTextColor={colors.textMuted}
              multiline
              maxLength={1000}
              value={reviewComment}
              onChangeText={setReviewComment}
            />
            <Text style={[styles.charCounter, { color: colors.textMuted }]}>
              {reviewComment.length}/1000
            </Text>

            <TouchableOpacity
              style={[
                styles.reviewSubmitBtn,
                { backgroundColor: colors.brand },
                webStyle({ cursor: 'pointer' }),
              ]}
              disabled={savingReview || deletingReview}
              onPress={handleSubmitReview}
            >
              {savingReview ? (
                <ActivityIndicator color={colors.brandText} />
              ) : (
                <Text style={[styles.reviewSubmitTxt, { color: colors.brandText }]}>
                  {isEditingExistingReview ? 'Update Review' : 'Submit Review'}
                </Text>
              )}
            </TouchableOpacity>

            <View style={styles.reviewFooterRow}>
              <TouchableOpacity
                onPress={() => setReviewOrder(null)}
                style={[{ paddingVertical: 8 }, webStyle({ cursor: 'pointer' })]}
              >
                <Text style={[styles.reviewCancelTxt, { color: secondaryText }]}>
                  Skip for now
                </Text>
              </TouchableOpacity>

              {isEditingExistingReview && (
                <TouchableOpacity
                  disabled={savingReview || deletingReview}
                  onPress={handleDeleteReview}
                  style={[{ paddingVertical: 8 }, webStyle({ cursor: 'pointer' })]}
                >
                  <Text style={[styles.reviewDeleteTxt, { color: colors.danger }]}>
                    {deletingReview ? 'Deleting...' : 'Delete Review'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>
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
  mainTitle: {
    fontFamily: FONT_SANS,
    fontSize: 24,
    fontWeight: '500',
    lineHeight: 30,
    letterSpacing: -0.6,
  },
  mainTitleDesktop: {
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
  },
  searchBoxWide: {
    width: 260,
    paddingVertical: 9,
  },
  searchIcon: { fontSize: 12, marginRight: 7 },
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
  tabsWrapper: {
    borderBottomWidth: 1,
    width: '100%',
  },
  tabsScrollDesktopWrap: {
    maxWidth: 1200,
    alignSelf: 'center',
    width: '100%',
  },
  tabsScroll: { paddingHorizontal: 20, gap: 24 },
  tabsScrollDesktop: { paddingHorizontal: 36, gap: 28 },
  tabBtn: {
    paddingVertical: 13,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabTxt: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '500',
  },
  listContent: { padding: 18, paddingBottom: 130 },
  listContentDesktop: {
    maxWidth: 1200,
    alignSelf: 'center',
    width: '100%',
    paddingHorizontal: 36,
    paddingTop: 24,
    paddingBottom: 120,
  },
  card: {
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
  },
  cardShadowLight: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  cardBody: { flexDirection: 'row', marginBottom: 14 },
  serviceImg: { width: 76, height: 56, borderRadius: 10, marginRight: 14 },
  serviceImgPlaceholder: { width: 76, height: 56, borderRadius: 10, marginRight: 14 },
  serviceInfo: { flex: 1, justifyContent: 'center' },
  priceText: {
    fontFamily: FONT_SANS,
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
    letterSpacing: -0.2,
    marginBottom: 4,
  },
  serviceTitle: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
  },
  buyerRowWrapper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  buyerClickableArea: { flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 10 },
  avatarContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    overflow: 'hidden',
  },
  buyerAvatar: { width: 28, height: 28, borderRadius: 14 },
  buyerName: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '500',
    marginRight: 8,
    maxWidth: 180,
  },
  chatBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  chatBadgeTxt: {
    fontFamily: FONT_SANS,
    fontSize: 11,
    fontWeight: '600',
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusPillTxt: {
    fontFamily: FONT_SANS,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: 12,
  },
  orderDateBold: {
    fontFamily: FONT_SANS,
    fontSize: 13,
    fontWeight: '500',
  },
  moreDots: { fontSize: 14, fontWeight: '600', letterSpacing: 1 },
  actionBtn: { paddingVertical: 11, paddingHorizontal: 18, borderRadius: 999, alignItems: 'center', marginTop: 14 },
  actionBtnGreen: { backgroundColor: '#15803D' },
  actionBtnTxt: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '600',
  },
  emptyState: { alignItems: 'center', marginTop: 80, paddingHorizontal: 20 },
  emptyTitle: {
    fontFamily: FONT_SANS,
    fontSize: 18,
    fontWeight: '500',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  emptySub: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '400',
    textAlign: 'center',
    lineHeight: 20,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  reviewSheet: {
    width: '100%',
    maxWidth: 440,
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
  },
  reviewHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  reviewTitle: {
    fontFamily: FONT_SANS,
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  reviewClose: { fontSize: 18, padding: 4 },
  reviewProviderLabel: {
    fontFamily: FONT_SANS,
    fontSize: 15,
    fontWeight: '600',
  },
  reviewServiceLabel: {
    fontFamily: FONT_SANS,
    fontSize: 13,
    fontWeight: '400',
    marginTop: 2,
    marginBottom: 16,
  },
  starPickerRow: { flexDirection: 'row', justifyContent: 'center', gap: 10 },
  starHit: { padding: 4 },
  ratingLabelTxt: {
    fontFamily: FONT_SANS,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '500',
    marginTop: 6,
    marginBottom: 14,
  },
  reviewInput: {
    fontFamily: FONT_SANS,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 96,
    fontSize: 14,
    textAlignVertical: 'top',
    ...Platform.select({ web: { outlineStyle: 'none' as any }, default: {} }),
  },
  charCounter: {
    fontFamily: FONT_SANS,
    textAlign: 'right',
    fontSize: 12,
    marginTop: 4,
    marginBottom: 14,
  },
  reviewSubmitBtn: { paddingVertical: 13, borderRadius: 999, alignItems: 'center' },
  reviewSubmitTxt: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '600',
  },
  reviewFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  reviewCancelTxt: {
    fontFamily: FONT_SANS,
    fontSize: 13,
    fontWeight: '500',
  },
  reviewDeleteTxt: {
    fontFamily: FONT_SANS,
    fontSize: 13,
    fontWeight: '600',
  },
});