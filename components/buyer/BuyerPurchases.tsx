// components/buyer/BuyerPurchases.tsx (升级版：独立请求 Supabase 数据，按需加载)
import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Image, FlatList, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../../lib/supabase'; // 👈 引入 Supabase 引擎

const parseJsonArray = (val: any) => { 
  if (!val) return []; 
  if (Array.isArray(val)) return val; 
  try { return JSON.parse(val); } catch { return []; } 
};

export default function BuyerPurchases(props: any) {
  // 注意：不再从外面接收 boughtOrders，而是接收 userId 自己去查！
  const { userId, formatDate, setActiveView, styles } = props;
  
  const [boughtOrders, setBoughtOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // 🎯 按需加载钩子：只有这个组件被渲染时，才会去云端拉数据！
  useEffect(() => {
    if (userId) fetchBuyerOrders();
  }, [userId]);

  const fetchBuyerOrders = async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from('orders')
        .select('*, seller:profiles!seller_id(full_name, avatar_url), service:services(title, image_urls)')
        .eq('buyer_id', userId)
        .order('created_at', { ascending: false });
      
      setBoughtOrders(data || []);
    } catch (error) {
      console.error('Error fetching buyer orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderBuyerItem = ({ item }: { item: any }) => {
    const imgs = parseJsonArray(item.service?.image_urls);
    return (
      <TouchableOpacity activeOpacity={0.85} style={styles.card} onPress={() => router.push({ pathname: '/invoice', params: { id: item.id } })}>
        {imgs.length > 0 && <Image source={{ uri: imgs[0] }} style={styles.cardImage} />}
        <View style={styles.cardHeader}>
          <Text style={styles.badgeBuyer}>MY PURCHASE</Text>
          <Text style={[styles.statusTxt, item.status === 'completed' ? {color:'#10B981'} : {color:'#F59E0B'}]}>● {(item.status || 'pending').toUpperCase()}</Text>
        </View>
        <Text style={styles.cardTitle}>{item.service?.title || 'Custom Service'}</Text>
        <Text style={styles.orderMeta}>Order #{item.id?.substring(0, 8).toUpperCase()}  •  {formatDate(item.created_at)}</Text>
        <Text style={styles.cardFoot}>Paid Amount: <Text style={{color:'#111', fontWeight:'700'}}>${item.price_paid || 0}</Text></Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.flexScroll}>
      <TouchableOpacity style={styles.innerBackBtn} onPress={() => setActiveView('menu')}>
        <Text style={styles.innerBackTxt}>← Back to Menu</Text>
      </TouchableOpacity>
      
      <Text style={[styles.acctMainTitle, {marginBottom: 15}]}>My Purchases</Text>

      {/* 局部 Loading 状态展示 */}
      {loading ? (
        <ActivityIndicator size="large" color="#10B981" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          style={styles.flexScroll}
          data={boughtOrders}
          keyExtractor={(item) => item.id}
          renderItem={renderBuyerItem}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{paddingBottom: 150}}
          ListEmptyComponent={() => (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>🛍️</Text>
              <Text style={styles.emptyTitle}>No purchases yet</Text>
              <Text style={styles.emptySub}>Find the perfect service and place your first order.</Text>
            </View>
          )}
        />
      )}
    </View>
  );
}