// app/(tabs)/orders.tsx (Fiverr UI/UX + Light/Dark Theme Sync + 双端视角隔离 + 实时订阅防冲突 + MYR)
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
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
  View,
} from 'react-native';
import { supabase } from '../../lib/supabase';
import { useResponsiveUI, useTheme } from '../../theme';

const ORDER_TABS = ['Active', 'Delivered', 'Completed', 'Cancelled', 'All'];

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
  return `${d.toLocaleDateString('en-GB')} ${d.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
};

const getStepProgress = (status: string): number => {
  const s = (status || 'pending').toLowerCase();
  if (s === 'completed') return 4;
  if (s === 'delivered') return 3;
  if (s === 'in_progress') return 2;
  if (s === 'pending') return 1;
  return 0;
};

export default function OrdersScreen() {
  const { colors, isDark } = useTheme();
  const { formMaxWidth, bottomSafeSpace } = useResponsiveUI();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('Active');
  const [searchQuery, setSearchQuery] = useState('');

  const [userId, setUserId] = useState<string | null>(null);
  const [currentRole, setCurrentRole] = useState<'buyer' | 'seller'>('buyer');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    visible: boolean;
    orderId: string;
    nextStatus: string;
    title: string;
    message: string;
    btnLabel: string;
  }>({
    visible: false,
    orderId: '',
    nextStatus: '',
    title: '',
    message: '',
    btnLabel: 'Confirm',
  });

  const g = global as any;

  const showBanner = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  const switchRolePerspective = (nextRole: 'buyer' | 'seller') => {
    setCurrentRole(nextRole);
    if (g.CatDoesStore?.setRole) {
      g.CatDoesStore.setRole(nextRole);
    } else if (g.CatDoesStore) {
      g.CatDoesStore.role = nextRole;
    }
  };

  const fetchOrders = async (isSilent = false) => {
    if (!isSilent && orders.length === 0) setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setUserId(null);
        setOrders([]);
        return;
      }

      const currentUserId = session.user.id;
      setUserId(currentUserId);

      const { data: rawOrders, error } = await supabase
        .from('orders')
        .select(`*, service:services(title, image_urls, price_lite)`)
        .or(`seller_id.eq.${currentUserId},buyer_id.eq.${currentUserId}`)
        .order('created_at', { ascending: false });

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

  useFocusEffect(
    useCallback(() => {
      const globalRole = g.CatDoesStore?.role || 'buyer';
      setCurrentRole(globalRole);
      fetchOrders();
    }, [])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchOrders();
  }, [currentRole]);

  // Unique timestamp channel name prevents Hot Reload channel collision
  useEffect(() => {
    if (!userId) return;

    const uniqueChannelName = `orders_global_updates_${userId}_${Date.now()}`;
    const channel = supabase
      .channel(uniqueChannelName)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          fetchOrders(true);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const handleStartRealChat = async (targetId: string, orderTitle: string) => {
    if (!userId) return;
    const buyer_id = currentRole === 'seller' ? targetId : userId;
    const seller_id = currentRole === 'seller' ? userId : targetId;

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
      showBanner('error', `Failed to start chat: ${err.message}`);
    }
  };

  // Enforce .select().single() to catch RLS silent failures
  const handleUpdateOrderStatus = async (orderId: string, newStatus: string) => {
    setConfirmAction((prev) => ({ ...prev, visible: false }));
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', orderId)
        .select()
        .single();

      if (error) throw error;
      if (!data) throw new Error('Update blocked by database permissions.');

      setOrders((prevOrders) =>
        prevOrders.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );

      if (newStatus === 'in_progress') {
        showBanner('success', 'Work started! Order is now In Progress.');
      } else if (newStatus === 'delivered') {
        showBanner('success', 'Work delivered! Waiting for buyer approval.');
      } else if (newStatus === 'completed') {
        showBanner('success', 'Order completed! Funds released to clearing.');
      }
    } catch (err: any) {
      showBanner('error', `Update failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const matchRoleAndTab = (o: any, tabName: string) => {
    if (!userId) return false;
    if (currentRole === 'seller') {
      if (o.seller_id !== userId) return false;
    } else {
      if (o.buyer_id !== userId) return false;
    }

    const s = (o.status || 'pending').toLowerCase();
    if (tabName === 'All') return true;
    if (tabName === 'Active') return s === 'pending' || s === 'in_progress';
    if (tabName === 'Delivered') return s === 'delivered';
    if (tabName === 'Completed') return s === 'completed';
    if (tabName === 'Cancelled') return s === 'cancelled';
    return false;
  };

  const filteredOrders = orders
    .filter((o) => matchRoleAndTab(o, activeTab))
    .filter((o) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        (o.service?.title || '').toLowerCase().includes(q) ||
        (o.id || '').toLowerCase().includes(q)
      );
    });

  const getTabCount = (tabName: string) =>
    orders.filter((o) => matchRoleAndTab(o, tabName)).length;

  const getStatusBadge = (statusUpper: string) => {
    if (statusUpper === 'COMPLETED') {
      return { bg: colors.successSoft, fg: colors.success, text: 'COMPLETED' };
    }
    if (statusUpper === 'DELIVERED') {
      return {
        bg: isDark ? 'rgba(59, 130, 246, 0.18)' : '#DBEAFE',
        fg: isDark ? '#60A5FA' : '#1D4ED8',
        text: 'DELIVERED',
      };
    }
    if (statusUpper === 'CANCELLED') {
      return { bg: colors.dangerSoft, fg: colors.danger, text: 'CANCELLED' };
    }
    if (statusUpper === 'IN_PROGRESS') {
      return {
        bg: colors.brandSoft,
        fg: isDark ? colors.brand : '#854D0E',
        text: 'IN PROGRESS',
      };
    }
    return {
      bg: colors.brandSoft,
      fg: isDark ? colors.brand : '#854D0E',
      text: 'PENDING',
    };
  };

  const renderOrderItem = ({ item }: { item: any }) => {
    const imgs = parseJsonArray(item.service?.image_urls);
    const status = (item.status || 'PENDING').toUpperCase();
    const badge = getStatusBadge(status);
    const stepNum = getStepProgress(item.status);
    const targetUser = currentRole === 'seller' ? item.buyer : item.seller;
    const targetName =
      targetUser?.display_name ||
      targetUser?.full_name ||
      (currentRole === 'seller' ? 'Buyer' : 'Provider');

    const displayAmount =
      currentRole === 'seller'
        ? Number(item.seller_net_payout) ||
          Number(item.base_amount) ||
          Number(item.price_paid) ||
          Number(item.service?.price_lite) ||
          0
        : Number(item.price_paid) || Number(item.service?.price_lite) || 0;

    const renderActionButton = () => {
      if (currentRole === 'buyer') {
        if (status === 'DELIVERED') {
          return (
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnGreen]}
              activeOpacity={0.8}
              onPress={(e) => {
                e.stopPropagation();
                setConfirmAction({
                  visible: true,
                  orderId: item.id,
                  nextStatus: 'completed',
                  title: 'Approve & Complete Order?',
                  message:
                    'Confirm that the service is completed satisfactorily. Payment will be released to the provider.',
                  btnLabel: 'Approve & Complete',
                });
              }}
            >
              <Text style={[styles.actionBtnTxt, { color: '#FFFFFF' }]}>
                ✓ Approve & Complete
              </Text>
            </TouchableOpacity>
          );
        }
        return null;
      }

      if (status === 'COMPLETED' || status === 'CANCELLED') return null;

      if (status === 'DELIVERED') {
        return (
          <View
            style={[
              styles.actionBtn,
              {
                backgroundColor: colors.surfaceMuted,
                borderWidth: 1,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.actionBtnTxt, { color: colors.textSecondary }]}>
              Waiting for Buyer Approval
            </Text>
          </View>
        );
      }

      const isStarting = status === 'PENDING';
      return (
        <TouchableOpacity
          style={[
            styles.actionBtn,
            isStarting ? { backgroundColor: colors.brand } : styles.actionBtnGreen,
          ]}
          activeOpacity={0.8}
          onPress={(e) => {
            e.stopPropagation();
            setConfirmAction({
              visible: true,
              orderId: item.id,
              nextStatus: isStarting ? 'in_progress' : 'delivered',
              title: isStarting ? 'Start Working on Order?' : 'Deliver Completed Work?',
              message: isStarting
                ? 'Notify the buyer that you have started working on this order.'
                : 'Mark this job as delivered so the buyer can review and approve payment.',
              btnLabel: isStarting ? 'Start Work' : 'Deliver Work',
            });
          }}
        >
          <Text
            style={[
              styles.actionBtnTxt,
              { color: isStarting ? colors.brandText : '#FFFFFF' },
            ]}
          >
            {isStarting ? 'Start Work →' : 'Deliver Work ✓'}
          </Text>
        </TouchableOpacity>
      );
    };

    return (
      <TouchableOpacity
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
        activeOpacity={0.92}
        onPress={() => {
          router.push({
            pathname: '/order-detail',
            params: { id: item.id, viewRole: currentRole },
          });
        }}
      >
        <View style={styles.cardHeader}>
          <View
            style={[
              styles.roleBadge,
              { backgroundColor: colors.brandSoft, borderColor: colors.brandBorder },
            ]}
          >
            <Text
              style={[
                styles.roleBadgeTxt,
                { color: isDark ? colors.brand : '#854D0E' },
              ]}
            >
              {currentRole === 'seller' ? 'RECEIVED ORDER' : 'MY BOOKING'}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.statusTxt, { color: badge.fg }]}>● {badge.text}</Text>
          </View>
        </View>

        <View style={styles.cardBody}>
          {imgs.length > 0 ? (
            <Image source={{ uri: imgs[0] }} style={styles.serviceImg} />
          ) : (
            <View
              style={[
                styles.serviceImgPlaceholder,
                { backgroundColor: colors.brandSoft },
              ]}
            >
              <Text style={{ fontSize: 20 }}>⚡️</Text>
            </View>
          )}
          <View style={styles.serviceInfo}>
            <Text style={[styles.serviceTitle, { color: colors.text }]} numberOfLines={2}>
              {item.service?.title || 'Custom Service'}
            </Text>
            <Text style={[styles.orderMeta, { color: colors.textMuted }]}>
              Order #{item.id?.substring(0, 8).toUpperCase()} · {formatDate(item.created_at)}
            </Text>
          </View>
        </View>

        {/* Fiverr 4-Step Mini Progress Bar */}
        {stepNum > 0 && (
          <View style={styles.stepperRow}>
            {[1, 2, 3, 4].map((s) => (
              <View
                key={s}
                style={[
                  styles.stepSegment,
                  { backgroundColor: s <= stepNum ? colors.brand : colors.surfaceMuted },
                ]}
              />
            ))}
          </View>
        )}

        <View
          style={[
            styles.buyerRowWrapper,
            { borderTopColor: colors.border, borderBottomColor: colors.border },
          ]}
        >
          <TouchableOpacity
            style={styles.buyerClickableArea}
            activeOpacity={0.6}
            onPress={(e) => {
              e.stopPropagation();
              if (targetUser?.id) {
                handleStartRealChat(targetUser.id, item.service?.title || 'Custom Service');
              }
            }}
          >
            <View
              style={[
                styles.avatarContainer,
                { backgroundColor: colors.surfaceMuted },
              ]}
            >
              {targetUser?.avatar_url ? (
                <Image source={{ uri: targetUser.avatar_url }} style={styles.buyerAvatar} />
              ) : (
                <Text style={{ fontSize: 13 }}>👤</Text>
              )}
            </View>
            <Text style={[styles.buyerName, { color: colors.text }]} numberOfLines={1}>
              {targetName}
            </Text>
            <View
              style={[
                styles.chatBadge,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.borderStrong,
                },
              ]}
            >
              <Text style={[styles.chatBadgeTxt, { color: colors.text }]}>💬 Chat</Text>
            </View>
          </TouchableOpacity>

          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[styles.priceSubLabel, { color: colors.textMuted }]}>
              {currentRole === 'seller' ? 'NET PAYOUT' : 'TOTAL'}
            </Text>
            <Text style={[styles.priceText, { color: colors.accentPrice }]}>
              MYR {displayAmount.toFixed(2)}
            </Text>
          </View>
        </View>

        {renderActionButton()}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      {/* Fiverr Top Header with Buying/Selling Role Switcher */}
      <View
        style={[
          styles.headerContainer,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <View style={[styles.headerInner, { maxWidth: formMaxWidth }]}>
          <View style={styles.headerTopRow}>
            <Text style={[styles.mainTitle, { color: colors.text }]}>
              {currentRole === 'seller' ? 'Manage Orders' : 'My Orders'}
            </Text>

            <View
              style={[
                styles.rolePillGroup,
                { backgroundColor: colors.surfaceMuted, borderColor: colors.borderStrong },
              ]}
            >
              <TouchableOpacity
                onPress={() => switchRolePerspective('buyer')}
                style={[
                  styles.rolePillBtn,
                  currentRole === 'buyer' && { backgroundColor: colors.brand },
                ]}
              >
                <Text
                  style={[
                    styles.rolePillTxt,
                    { color: currentRole === 'buyer' ? colors.brandText : colors.textSecondary },
                  ]}
                >
                  Buying
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => switchRolePerspective('seller')}
                style={[
                  styles.rolePillBtn,
                  currentRole === 'seller' && { backgroundColor: colors.brand },
                ]}
              >
                <Text
                  style={[
                    styles.rolePillTxt,
                    { color: currentRole === 'seller' ? colors.brandText : colors.textSecondary },
                  ]}
                >
                  Selling
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View
            style={[
              styles.searchBox,
              {
                backgroundColor: isDark ? colors.surfaceElevated : colors.surfaceMuted,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <Text style={[styles.searchIcon, { color: colors.textMuted }]}>🔍</Text>
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Search by service title or order ID..."
              placeholderTextColor={colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: colors.textMuted }}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {/* Filter Tabs */}
      <View
        style={[
          styles.tabsWrapper,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.tabsScroll, { maxWidth: formMaxWidth }]}
        >
          {ORDER_TABS.map((tab) => {
            const count = getTabCount(tab);
            const isActive = activeTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.tabBtn,
                  {
                    borderColor: isActive ? colors.brand : colors.borderStrong,
                    backgroundColor: isActive ? colors.brand : colors.surface,
                  },
                ]}
                onPress={() => setActiveTab(tab)}
              >
                <Text
                  style={[
                    styles.tabTxt,
                    { color: isActive ? colors.brandText : colors.textSecondary },
                    isActive && { fontWeight: '900' },
                  ]}
                >
                  {tab} ({count})
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {toast && (
        <View
          style={[
            styles.toastBar,
            { backgroundColor: toast.type === 'success' ? colors.successSoft : colors.dangerSoft },
          ]}
        >
          <Text
            style={[
              styles.toastTxt,
              { color: toast.type === 'success' ? colors.success : colors.danger },
            ]}
          >
            {toast.text}
          </Text>
        </View>
      )}

      {!userId && !loading ? (
        <View style={styles.emptyState}>
          <Text style={{ fontSize: 40, marginBottom: 10 }}>🔐</Text>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Sign in to view orders</Text>
          <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
            Manage your bookings, deliveries, and payment protection in one place.
          </Text>
          <TouchableOpacity
            style={[styles.signInBtn, { backgroundColor: colors.brand }]}
            onPress={() => router.push('/(tabs)/two')}
          >
            <Text style={[styles.signInBtnTxt, { color: colors.brandText }]}>Go to Sign In →</Text>
          </TouchableOpacity>
        </View>
      ) : loading && !refreshing ? (
        <ActivityIndicator size="large" color={colors.brand} style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={(item) => item.id}
          renderItem={renderOrderItem}
          contentContainerStyle={[
            styles.listContent,
            {
              paddingBottom: bottomSafeSpace,
              maxWidth: formMaxWidth,
              width: '100%',
              alignSelf: 'center',
            },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.brand}
              colors={[colors.brand]}
            />
          }
          ListEmptyComponent={() => (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={{ fontSize: 40, marginBottom: 10 }}>📦</Text>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No orders found</Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                You don't have any {activeTab.toLowerCase()} orders in {currentRole} view right now.
              </Text>
            </View>
          )}
        />
      )}

      {/* Action Confirmation Modal */}
      <Modal visible={confirmAction.visible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>{confirmAction.title}</Text>
            <Text style={[styles.modalDesc, { color: colors.textSecondary }]}>
              {confirmAction.message}
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { backgroundColor: colors.surfaceMuted }]}
                onPress={() => setConfirmAction((prev) => ({ ...prev, visible: false }))}
              >
                <Text style={[styles.modalCancelTxt, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirmBtn, { backgroundColor: colors.brand }]}
                onPress={() =>
                  handleUpdateOrderStatus(confirmAction.orderId, confirmAction.nextStatus)
                }
              >
                <Text style={[styles.modalConfirmTxt, { color: colors.brandText }]}>
                  {confirmAction.btnLabel}
                </Text>
              </TouchableOpacity>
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
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerInner: { width: '100%', alignSelf: 'center' },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  mainTitle: { fontSize: 22, fontWeight: '900' },
  rolePillGroup: {
    flexDirection: 'row',
    borderRadius: 999,
    borderWidth: 1,
    padding: 3,
  },
  rolePillBtn: {
    paddingHorizontal: 13,
    paddingVertical: 5,
    borderRadius: 999,
  },
  rolePillTxt: { fontSize: 12, fontWeight: '800' },

  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 40,
  },
  searchIcon: { fontSize: 13, marginRight: 8 },
  searchInput: {
    flex: 1,
    fontSize: 13,
    ...Platform.select({
      web: { outlineStyle: 'none' as any },
      default: {},
    }),
  },

  tabsWrapper: {
    borderBottomWidth: 1,
    paddingVertical: 10,
  },
  tabsScroll: { paddingHorizontal: 18, gap: 8 },
  tabBtn: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
  },
  tabTxt: { fontSize: 12, fontWeight: '700' },

  toastBar: { padding: 12, alignItems: 'center' },
  toastTxt: { fontSize: 13, fontWeight: '800', textAlign: 'center' },

  listContent: { padding: 16 },
  card: {
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  roleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  roleBadgeTxt: { fontSize: 10, fontWeight: '900', letterSpacing: 0.3 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  statusTxt: { fontSize: 10, fontWeight: '900' },

  cardBody: { flexDirection: 'row', marginBottom: 14 },
  serviceImg: { width: 76, height: 58, borderRadius: 8, marginRight: 12 },
  serviceImgPlaceholder: {
    width: 76,
    height: 58,
    borderRadius: 8,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  serviceInfo: { flex: 1, justifyContent: 'center' },
  serviceTitle: { fontSize: 15, fontWeight: '800', marginBottom: 5, lineHeight: 20 },
  orderMeta: { fontSize: 11, fontWeight: '600' },

  stepperRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
  },
  stepSegment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },

  buyerRowWrapper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    marginBottom: 12,
  },
  buyerClickableArea: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: 10,
  },
  avatarContainer: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    overflow: 'hidden',
  },
  buyerAvatar: { width: 30, height: 30, borderRadius: 15 },
  buyerName: { fontSize: 13, fontWeight: '800', marginRight: 8, maxWidth: 120 },
  chatBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  chatBadgeTxt: { fontSize: 10, fontWeight: '800' },
  priceSubLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 0.3 },
  priceText: { fontSize: 16, fontWeight: '900', marginTop: 1 },

  actionBtn: { paddingVertical: 13, borderRadius: 9, alignItems: 'center' },
  actionBtnGreen: { backgroundColor: '#10B981' },
  actionBtnTxt: { fontSize: 13, fontWeight: '900' },

  emptyState: { alignItems: 'center', marginTop: 70, paddingHorizontal: 24 },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    padding: 36,
    marginTop: 12,
  },
  emptyTitle: { fontSize: 17, fontWeight: '900', marginBottom: 6, textAlign: 'center' },
  emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  signInBtn: { marginTop: 16, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 10 },
  signInBtnTxt: { fontSize: 13, fontWeight: '900' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 16,
    borderWidth: 1,
    padding: 22,
  },
  modalTitle: { fontSize: 18, fontWeight: '900', marginBottom: 8 },
  modalDesc: { fontSize: 13, lineHeight: 19 },
  modalCancelBtn: { flex: 1, paddingVertical: 13, borderRadius: 9, alignItems: 'center' },
  modalCancelTxt: { fontSize: 13, fontWeight: '800' },
  modalConfirmBtn: { flex: 1, paddingVertical: 13, borderRadius: 9, alignItems: 'center' },
  modalConfirmTxt: { fontSize: 13, fontWeight: '900' },
});