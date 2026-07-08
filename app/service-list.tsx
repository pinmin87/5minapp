// app/service-list.tsx (原版单列大图 UI + 模糊搜索 + 状态拦截 + 下拉刷新版)
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, RefreshControl, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase';

export default function ServiceListScreen() {
  const { categoryName } = useLocalSearchParams();
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // 🎯 新增：下拉刷新状态
  const [refreshing, setRefreshing] = useState(false);

  // 🎯 重构：将请求独立出来，支持初始加载与下拉刷新
  const fetchServicesFromCloud = async () => {
    try {
      const exactCategoryName = categoryName ? decodeURIComponent(categoryName as string) : '';
      
      // 构建基础查询
      let query = supabase
        .from('services')
        .select('*, profiles(full_name)')
        .order('created_at', { ascending: false });

      // 🎯 引擎 1：如果传了搜索词，使用 ilike 模糊匹配 (完美兼容大中细分类和关键字)
      if (exactCategoryName && exactCategoryName !== 'All Services') {
        query = query.ilike('category_name', `%${exactCategoryName}%`);
      }

      const { data, error } = await query;
      if (error) throw error;

      // 🎯 引擎 2：状态强拦截，只允许 active 的服务呈现给买家
      const activeServices = (data || []).filter(item => {
        if (!item.status) return true; // 兼容极早期没加 status 的老数据
        return item.status.toLowerCase() === 'active';
      });

      setServices(activeServices);
    } catch (error) { 
      console.error(error); 
    } finally { 
      setLoading(false); 
      setRefreshing(false); // 结束刷新动画
    }
  };

  useEffect(() => {
    setLoading(true); // 每次分类名变动时，先显示大菊花
    fetchServicesFromCloud();
  }, [categoryName]);

  // 🎯 引擎 3：绑定下拉刷新手势
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchServicesFromCloud();
  }, [categoryName]);

  const parseJsonArray = (val: any) => {
    if (!val) return [];
    if (Array.isArray(val)) return val;
    try { return JSON.parse(val); } catch { return []; }
  };

  // 🎯 防弹路由逻辑 (完全保留)
  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  if (loading) return <ActivityIndicator style={styles.loader} size="large" color="#FFD100" />;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        {/* 🎯 注入防弹路由 */}
        <TouchableOpacity onPress={handleBack} style={styles.backBtn}><Text style={styles.backText}>← Back</Text></TouchableOpacity>
        <Text style={styles.pageTitle} numberOfLines={1}>{categoryName || 'Services'}</Text>
        <View style={{ width: 40 }} />
      </View>
      
      <FlatList
        data={services}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        // 🎯 注入下拉刷新组件
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh} 
            tintColor="#FFD100" 
            colors={['#FFD100']} 
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No services available.</Text>
            <Text style={{color: '#94A3B8', fontSize: 12, marginTop: 6}}>(Pull down to refresh)</Text>
          </View>
        }
        renderItem={({ item }) => {
          const safeImages = parseJsonArray(item.image_urls);
          return (
            <TouchableOpacity style={styles.serviceCard} activeOpacity={0.9} onPress={() => router.push({ pathname: '/service-detail', params: { id: item.id } })}>
              {safeImages.length > 0 ? (
                <Image source={{ uri: safeImages[0] }} style={styles.cardImage} />
              ) : (
                <View style={styles.imagePlaceholder}><Text style={{color:'#94A3B8'}}>No Image</Text></View>
              )}
              <Text style={styles.serviceTitle} numberOfLines={2}>{item.title}</Text>
              <View style={styles.metaRow}>
                <Text style={styles.author}>⭐ {item.rating || '5.0'} • {item.profiles?.full_name || 'Expert'}</Text>
                <Text style={styles.price}>From <Text style={styles.priceNumber}>${item.price_lite}</Text></Text>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </SafeAreaView>
  );
}

// UI 样式 100% 保留您原本的单列大图心血代码
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 15, paddingVertical: 15, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  backBtn: { padding: 5 }, backText: { fontSize: 16, color: '#111111', fontWeight: '700' },
  pageTitle: { fontSize: 18, fontWeight: '800', color: '#111111', flex: 1, textAlign: 'center' },
  listContent: { padding: 20, paddingBottom: 100 },
  serviceCard: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#E2E8F0' },
  cardImage: { width: '100%', height: 160, borderRadius: 8, marginBottom: 12, backgroundColor: '#F1F5F9' },
  imagePlaceholder: { height: 160, backgroundColor: '#E2E8F0', borderRadius: 8, marginBottom: 12, justifyContent: 'center', alignItems: 'center' },
  serviceTitle: { fontSize: 16, fontWeight: '700', color: '#111111', marginBottom: 8, lineHeight: 22 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  author: { fontSize: 13, color: '#666666', fontWeight: '500' },
  price: { fontSize: 12, color: '#999999', textTransform: 'uppercase', fontWeight: '600' },
  priceNumber: { fontSize: 18, fontWeight: '800', color: '#111111' },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 60 },
  emptyText: { fontSize: 16, fontWeight: '700', color: '#64748B' }
});