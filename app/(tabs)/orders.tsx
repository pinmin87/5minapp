// app/(tabs)/orders.tsx (双端视角隔离版：修复按钮乱位与完成状态按钮)
import { router, useFocusEffect } from 'expo-router';
import React, { useState, useCallback } from 'react';
import { ActivityIndicator, Image, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, FlatList, RefreshControl } from 'react-native';
import { supabase } from '../../lib/supabase';

const ORDER_TABS = ['Priority', 'Active', 'Incomplete', 'Late', 'Delivered', 'Completed', 'Cancelled', 'Starred'];

const parseJsonArray = (val: any) => { if (!val) return []; if (Array.isArray(val)) return val; try { return JSON.parse(val); } catch { return []; } };
const formatDate = (ds: string) => { if (!ds) return ''; const d = new Date(ds); return `${d.toLocaleDateString('en-GB')} ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`; };

export default function OrdersScreen() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('Active');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [userId, setUserId] = useState<string | null>(null);
  const [currentRole, setCurrentRole] = useState<'buyer' | 'seller'>('seller');
  const g = global as any;

  const fetchOrders = async () => {
    setLoading(true);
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
      if (!rawOrders || rawOrders.length === 0) { setOrders([]); return; }

      const profileIds = new Set<string>();
      rawOrders.forEach((o: any) => {
        if (o.buyer_id) profileIds.add(o.buyer_id);
        if (o.seller_id) profileIds.add(o.seller_id);
      });

      const { data: profilesData } = await supabase.from('profiles').select('id, full_name, display_name, avatar_url').in('id', Array.from(profileIds));

      const profileMap: Record<string, any> = {};
      if (profilesData) profilesData.forEach((p: any) => { profileMap[p.id] = p; });

      const enrichedOrders = rawOrders.map((o: any) => ({
        ...o, buyer: profileMap[o.buyer_id] || null, seller: profileMap[o.seller_id] || null,
      }));

      setOrders(enrichedOrders);
    } catch (e) {
      console.error('Error fetching orders:', e);
    } finally {
      setLoading(false); setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { const globalRole = g.CatDoesStore?.role || 'seller'; setCurrentRole(globalRole); fetchOrders(); }, []));
  const onRefresh = useCallback(() => { setRefreshing(true); fetchOrders(); }, [currentRole]);

  const getFilteredOrders = () => {
    if (!userId) return [];
    return orders.filter(o => {
      if (currentRole === 'seller') { if (o.seller_id !== userId) return false; } 
      else { if (o.buyer_id !== userId) return false; }

      const s = (o.status || '').toLowerCase();
      if (activeTab === 'Active') return s === 'pending' || s === 'in_progress';
      if (activeTab === 'Completed') return s === 'completed';
      if (activeTab === 'Cancelled') return s === 'cancelled';
      if (activeTab === 'Delivered') return s === 'delivered';
      return false; 
    }).filter(o => (o.service?.title || '').toLowerCase().includes(searchQuery.toLowerCase()) || (o.id || '').toLowerCase().includes(searchQuery.toLowerCase()));
  };

  const filteredOrders = getFilteredOrders();

  const getTabCount = (tabName: string) => {
    if (!userId) return 0;
    return orders.filter(o => {
      if (currentRole === 'seller') { if (o.seller_id !== userId) return false; } 
      else { if (o.buyer_id !== userId) return false; }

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
    const targetName = targetUser?.display_name || targetUser?.full_name || (currentRole === 'seller' ? 'Buyer' : 'Seller');

    // 🎯 核心逻辑修复：隔离买卖双端的操作按钮显示
    const renderActionButton = () => {
      if (currentRole === 'buyer') {
        return null; // 买家不需要工作流按钮，点卡片进去就行，保持 UI 清爽
      } else {
        // 卖家视角防呆：已完成和已取消的订单绝不显示 Start Work 按钮
        if (status === 'COMPLETED' || status === 'CANCELLED') return null;
        if (status === 'DELIVERED') return (
          <View style={[styles.actionBtn, styles.actionBtnGrey, {opacity: 0.5}]}><Text style={[styles.actionBtnTxt, {color: '#1E293B'}]}>Waiting for Buyer Approval</Text></View>
        );
        return (
          <TouchableOpacity style={[styles.actionBtn, status === 'IN_PROGRESS' ? styles.actionBtnGreen : styles.actionBtnGrey]} activeOpacity={0.7} onPress={(e) => { e.stopPropagation(); alert(status === 'IN_PROGRESS' ? 'Opening delivery wizard...' : 'Starting the workspace...'); }}>
            <Text style={[styles.actionBtnTxt, status === 'IN_PROGRESS' ? {color: '#FFF'} : {color: '#1E293B'}]}>{status === 'IN_PROGRESS' ? 'Deliver Work' : 'Start Work'}</Text>
          </TouchableOpacity>
        );
      }
    };

    return (
      <TouchableOpacity style={styles.card} activeOpacity={0.9} onPress={() => { router.push({ pathname: '/order-detail', params: { id: item.id, viewRole: currentRole } }); }}>
        <View style={styles.cardHeader}>
          <Text style={styles.badgeReceived}>{currentRole === 'seller' ? 'RECEIVED ORDER' : 'MY PURCHASE'}</Text>
          <Text style={[styles.statusTxt, status === 'COMPLETED' ? {color: '#10B981'} : {color: '#F59E0B'}]}>● {status === 'PENDING' ? 'PENDING' : status === 'IN_PROGRESS' ? 'IN_PROGRESS' : status}</Text>
        </View>
        <View style={styles.cardBody}>
          {imgs.length > 0 ? <Image source={{ uri: imgs[0] }} style={styles.serviceImg} /> : <View style={styles.serviceImgPlaceholder} />}
          <View style={styles.serviceInfo}>
            <Text style={styles.serviceTitle} numberOfLines={2}>{item.service?.title || 'Custom Service'}</Text>
            <Text style={styles.orderMeta}>Order #{item.id?.substring(0, 8).toUpperCase()}</Text>
            <Text style={styles.orderMeta}>{formatDate(item.created_at)}</Text>
          </View>
        </View>
        <View style={styles.buyerRowWrapper}>
          <TouchableOpacity style={styles.buyerClickableArea} activeOpacity={0.5} onPress={(e) => { e.stopPropagation(); if (targetUser?.id) { router.push({ pathname: '/(tabs)/inbox', params: { chatWith: targetUser.id, name: targetName } }); } }}>
            <View style={styles.avatarContainer}>{targetUser?.avatar_url ? <Image source={{ uri: targetUser.avatar_url }} style={styles.buyerAvatar} /> : <Text style={{ fontSize: 14 }}>👤</Text>}</View>
            <Text style={styles.buyerName} numberOfLines={1}>{targetName}</Text>
            <View style={styles.chatBadge}><Text style={styles.chatBadgeTxt}>💬 Chat</Text></View>
          </TouchableOpacity>
          <Text style={styles.priceText}>US${item.price_paid || item.service?.price_lite || '0'}</Text>
        </View>
        
        {/* 动态挂载刚才写的按钮过滤逻辑 */}
        {renderActionButton()}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.headerContainer}>
        <Text style={styles.mainTitle}>{currentRole === 'seller' ? 'Manage Orders' : 'My Orders'}</Text>
        <View style={styles.searchBox}><Text style={styles.searchIcon}>🔍</Text><TextInput style={styles.searchInput} placeholder="Search orders" placeholderTextColor="#94A3B8" value={searchQuery} onChangeText={setSearchQuery} /></View>
      </View>
      <View style={styles.tabsWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
          {ORDER_TABS.map(tab => {
            const count = getTabCount(tab); const isActive = activeTab === tab;
            return (<TouchableOpacity key={tab} style={[styles.tabBtn, isActive && styles.tabBtnActive]} onPress={() => setActiveTab(tab)}><Text style={[styles.tabTxt, isActive && styles.tabTxtActive]}>{tab} ({count})</Text></TouchableOpacity>);
          })}
        </ScrollView>
      </View>
      {loading && !refreshing ? <ActivityIndicator size="large" color="#10B981" style={{marginTop: 50}} /> : (
        <FlatList data={filteredOrders} keyExtractor={item => item.id} renderItem={renderOrderItem} contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#10B981" />} ListEmptyComponent={() => (<View style={styles.emptyState}><Text style={{fontSize: 40, marginBottom: 10}}>📦</Text><Text style={styles.emptyTitle}>No orders found</Text><Text style={styles.emptySub}>You don't have any {activeTab.toLowerCase()} orders right now.</Text></View>)} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' }, headerContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 15, backgroundColor: '#FFF' }, mainTitle: { fontSize: 24, fontWeight: '900', color: '#1E293B' }, searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F1F5F9', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, width: 140 }, searchIcon: { fontSize: 12, marginRight: 6, color: '#94A3B8' }, searchInput: { flex: 1, fontSize: 13, color: '#1E293B', outlineStyle: 'none' as any }, tabsWrapper: { backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0', paddingBottom: 10 }, tabsScroll: { paddingHorizontal: 20, gap: 10 }, tabBtn: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#FFF' }, tabBtnActive: { borderColor: '#1E293B', backgroundColor: '#F8FAFC' }, tabTxt: { fontSize: 13, fontWeight: '600', color: '#64748B' }, tabTxtActive: { color: '#1E293B', fontWeight: '800' }, listContent: { padding: 20, paddingBottom: 100 }, card: { backgroundColor: '#FFF', borderRadius: 12, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: '#E2E8F0', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.03, shadowRadius: 4, elevation: 2 }, cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }, badgeReceived: { backgroundColor: '#FEF3C7', color: '#D97706', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, fontSize: 10, fontWeight: '900' }, statusTxt: { fontSize: 12, fontWeight: '900' }, cardBody: { flexDirection: 'row', marginBottom: 20 }, serviceImg: { width: 80, height: 60, borderRadius: 8, marginRight: 15 }, serviceImgPlaceholder: { width: 80, height: 60, borderRadius: 8, marginRight: 15, backgroundColor: '#E2E8F0' }, serviceInfo: { flex: 1, justifyContent: 'center' }, serviceTitle: { fontSize: 15, fontWeight: '800', color: '#1E293B', marginBottom: 6 }, orderMeta: { fontSize: 12, color: '#94A3B8', fontWeight: '600', marginBottom: 2 }, buyerRowWrapper: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 15, borderTopWidth: 1, borderTopColor: '#F1F5F9', borderBottomWidth: 1, borderBottomColor: '#F1F5F9', marginBottom: 15 }, buyerClickableArea: { flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 10 }, avatarContainer: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center', marginRight: 10 }, buyerAvatar: { width: 30, height: 30, borderRadius: 15 }, buyerName: { fontSize: 14, fontWeight: '800', color: '#1E293B', marginRight: 10, maxWidth: 120 }, chatBadge: { backgroundColor: '#EFF6FF', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: '#BFDBFE' }, chatBadgeTxt: { fontSize: 10, fontWeight: '800', color: '#2563EB' }, priceText: { fontSize: 18, fontWeight: '900', color: '#111' }, actionBtn: { paddingVertical: 14, borderRadius: 8, alignItems: 'center' }, actionBtnGreen: { backgroundColor: '#10B981' }, actionBtnGrey: { backgroundColor: '#F1F5F9' }, actionBtnTxt: { fontSize: 14, fontWeight: '800' }, emptyState: { alignItems: 'center', marginTop: 80 }, emptyTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B', marginBottom: 8 }, emptySub: { fontSize: 14, color: '#64748B' }
});