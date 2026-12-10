// app/(tabs)/orders.tsx (Fiverr iOS Order Card Typography, Colors & Underline Tabs + Full Existing Logic Preserved)
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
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
import { TYPO, useTheme } from '../../theme';

const ORDER_TABS = ['Priority', 'Active', 'Incomplete', 'Late', 'Delivered', 'Completed', 'Cancelled', 'Starred'];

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

export default function OrdersScreen() {
  const { colors, isDark } = useTheme();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('Active');
  const [searchQuery, setSearchQuery] = useState('');

  const [userId, setUserId] = useState<string | null>(null);
  const [currentRole, setCurrentRole] = useState<'buyer' | 'seller'>('seller');
  const g = global as any;

  const fetchOrders = async (isSilent = false) => {
    if (!isSilent && orders.length === 0) setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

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
      const globalRole = g.CatDoesStore?.role || 'seller';
      setCurrentRole(globalRole);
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
      alert('Failed to start chat: ' + err.message);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, newStatus: string) => {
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

      if (newStatus === 'in_progress') alert('✅ Workspace started! Order is now in progress.');
      if (newStatus === 'delivered') alert('📤 Work delivered! Waiting for buyer to approve.');
      if (newStatus === 'completed') alert('🎉 Order Completed! Funds released.');
    } catch (err: any) {
      alert('🚨 Database update failed:\n' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredOrders = () => {
    if (!userId) return [];
    return orders
      .filter((o) => {
        if (currentRole === 'seller') {
          if (o.seller_id !== userId) return false;
        } else {
          if (o.buyer_id !== userId) return false;
        }

        const s = (o.status || '').toLowerCase();
        if (activeTab === 'Active') return s === 'pending' || s === 'in_progress';
        if (activeTab === 'Completed') return s === 'completed';
        if (activeTab === 'Cancelled') return s === 'cancelled';
        if (activeTab === 'Delivered') return s === 'delivered';
        return false;
      })
      .filter(
        (o) =>
          (o.service?.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (o.id || '').toLowerCase().includes(searchQuery.toLowerCase())
      );
  };

  const filteredOrders = getFilteredOrders();

  const getTabCount = (tabName: string) => {
    if (!userId) return 0;
    return orders.filter((o) => {
      if (currentRole === 'seller') {
        if (o.seller_id !== userId) return false;
      } else {
        if (o.buyer_id !== userId) return false;
      }

      const s = (o.status || '').toLowerCase();
      if (tabName === 'Active') return s === 'pending' || s === 'in_progress';
      if (tabName === 'Completed') return s === 'completed';
      if (tabName === 'Cancelled') return s === 'cancelled';
      if (tabName === 'Delivered') return s === 'delivered';
      return false;
    }).length;
  };

  const renderOrderItem = ({ item }: { item: any }) => {
    const imgs = parseJsonArray(item.service?.image_urls);
    const status = (item.status || 'PENDING').toUpperCase();
    const targetUser = currentRole === 'seller' ? item.buyer : item.seller;
    const targetName =
      targetUser?.display_name ||
      targetUser?.full_name ||
      (currentRole === 'seller' ? 'Buyer' : 'Seller');

    const isCompleted = status === 'COMPLETED';
    const isCancelled = status === 'CANCELLED';

    const renderActionButton = () => {
      if (currentRole === 'buyer') {
        if (status === 'DELIVERED') {
          return (
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnGreen]}
              activeOpacity={0.7}
              onPress={(e) => {
                e.stopPropagation();
                handleUpdateOrderStatus(item.id, 'completed');
              }}
            >
              <Text style={[styles.actionBtnTxt, { color: '#FFF' }]}>✓ Approve & Complete</Text>
            </TouchableOpacity>
          );
        }
        return null;
      } else {
        if (status === 'COMPLETED' || status === 'CANCELLED') return null;
        if (status === 'DELIVERED')
          return (
            <View style={[styles.actionBtn, { backgroundColor: colors.surfaceMuted }]}>
              <Text style={[styles.actionBtnTxt, { color: colors.textSecondary }]}>
                Waiting for Buyer Approval
              </Text>
            </View>
          );
        return (
          <TouchableOpacity
            style={[
              styles.actionBtn,
              status === 'IN_PROGRESS' ? styles.actionBtnGreen : { backgroundColor: colors.brand },
            ]}
            activeOpacity={0.7}
            onPress={(e) => {
              e.stopPropagation();
              if (status === 'PENDING') handleUpdateOrderStatus(item.id, 'in_progress');
              if (status === 'IN_PROGRESS') handleUpdateOrderStatus(item.id, 'delivered');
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
      }
    };

    return (
      <TouchableOpacity
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
          !isDark && styles.cardShadowLight,
        ]}
        activeOpacity={0.9}
        onPress={() => {
          router.push({ pathname: '/order-detail', params: { id: item.id, viewRole: currentRole } });
        }}
      >
        {/* Top Row: Thumbnail + Price + 2-Line Title (Fiverr iOS IMG_2122 layout) */}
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
            <Text style={[styles.serviceTitle, { color: colors.textSecondary }]} numberOfLines={2}>
              {item.service?.title || 'Custom Service'}
            </Text>
          </View>
        </View>

        {/* Middle Row: Avatar + Counterparty + Status Pill */}
        <View style={styles.buyerRowWrapper}>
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
            <View style={[styles.avatarContainer, { backgroundColor: colors.surfaceMuted }]}>
              {targetUser?.avatar_url ? (
                <Image source={{ uri: targetUser.avatar_url }} style={styles.buyerAvatar} />
              ) : (
                <Text style={{ fontSize: 13 }}>👤</Text>
              )}
            </View>
            <Text style={[styles.buyerName, { color: colors.textSecondary }]} numberOfLines={1}>
              {targetName}
            </Text>
            <View
              style={[
                styles.chatBadge,
                { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.chatBadgeTxt, { color: colors.text }]}>💬 Chat</Text>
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

        {/* Bottom Hairline + Date & More */}
        <View style={[styles.cardBottomRow, { borderTopColor: colors.divider }]}>
          <Text style={[styles.orderDateBold, { color: colors.text }]}>
            {formatDate(item.created_at)}
          </Text>
          <Text style={[styles.moreDots, { color: colors.textMuted }]}>•••</Text>
        </View>

        {renderActionButton()}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <View style={[styles.headerContainer, { backgroundColor: colors.surface }]}>
        <Text style={[styles.mainTitle, { color: colors.text }]}>
          {currentRole === 'seller' ? 'Manage orders' : 'My orders'}
        </Text>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.searchIcon, { color: colors.textMuted }]}>🔍</Text>
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Search orders"
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      {/* Fiverr iOS Underline Tabs */}
      <View
        style={[
          styles.tabsWrapper,
          { backgroundColor: colors.surface, borderBottomColor: colors.divider },
        ]}
      >
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
          {ORDER_TABS.map((tab) => {
            const count = getTabCount(tab);
            const isActive = activeTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.tabBtn,
                  isActive && { borderBottomColor: isDark ? colors.brand : colors.text, borderBottomWidth: 2.5 },
                ]}
                onPress={() => setActiveTab(tab)}
              >
                <Text
                  style={[
                    styles.tabTxt,
                    { color: isActive ? colors.text : colors.textMuted },
                    isActive && { fontWeight: '700' },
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
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />
          }
          ListEmptyComponent={() => (
            <View style={styles.emptyState}>
              <Text style={{ fontSize: 40, marginBottom: 10 }}>📦</Text>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No orders found</Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                You don't have any {activeTab.toLowerCase()} orders right now.
              </Text>
            </View>
          )}
        />
      )}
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
  },
  mainTitle: {
    ...TYPO.pageTitle,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    width: 155,
  },
  searchIcon: { fontSize: 12, marginRight: 6 },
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
  },
  tabsScroll: { paddingHorizontal: 20, gap: 22 },
  tabBtn: {
    paddingVertical: 12,
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  tabTxt: { fontSize: 14, fontWeight: '500' },
  listContent: { padding: 18, paddingBottom: 130 },
  card: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
  },
  cardShadowLight: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardBody: { flexDirection: 'row', marginBottom: 14 },
  serviceImg: { width: 76, height: 56, borderRadius: 8, marginRight: 14 },
  serviceImgPlaceholder: { width: 76, height: 56, borderRadius: 8, marginRight: 14 },
  serviceInfo: { flex: 1, justifyContent: 'center' },
  priceText: {
    ...TYPO.price,
    marginBottom: 4,
  },
  serviceTitle: {
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 19,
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
  buyerName: { fontSize: 13, fontWeight: '500', marginRight: 8, maxWidth: 130 },
  chatBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  chatBadgeTxt: { fontSize: 10, fontWeight: '700' },
  statusPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusPillTxt: { fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: 12,
  },
  orderDateBold: { fontSize: 13, fontWeight: '700' },
  moreDots: { fontSize: 14, fontWeight: '800', letterSpacing: 1 },
  actionBtn: { paddingVertical: 12, borderRadius: 8, alignItems: 'center', marginTop: 12 },
  actionBtnGreen: { backgroundColor: '#15803D' },
  actionBtnTxt: { fontSize: 13, fontWeight: '800' },
  emptyState: { alignItems: 'center', marginTop: 80 },
  emptyTitle: { fontSize: 17, fontWeight: '700', marginBottom: 6 },
  emptySub: { fontSize: 14 },
});