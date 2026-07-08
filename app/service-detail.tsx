// app/service-detail.tsx (全量无损 + 实时加购算钱 + 统一 Requirements 标题版)
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Dimensions, Image, Modal, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function ServiceDetailScreen() {
  const { id } = useLocalSearchParams();
  const [service, setService] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPkg, setSelectedPkg] = useState<'lite' | 'plus' | 'pro'>('lite');
  
  // 🎯 下单防御锁状态
  const [purchasing, setPurchasing] = useState(false);

  // 🎯 存储买家勾选的加购服务索引 (Indices)
  const [selectedExtraIndices, setSelectedExtraIndices] = useState<number[]>([]);

  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [currentImgIdx, setCurrentImgIdx] = useState(0);
  const galleryScrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    async function fetchDetail() {
      // 解耦查询，同时拉取服务本身及服务主人的定制开关偏好
      const { data, error } = await supabase.from('services').select('*, profiles(*)').eq('id', id).single();
      if (!error) setService(data);
      setLoading(false);
    }
    fetchDetail();
  }, [id]);

  const parseJsonArray = (val: any) => {
    if (!val) return [];
    if (Array.isArray(val)) return val;
    try { return JSON.parse(val); } catch { return []; }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const openGallery = (index: number) => {
    setCurrentImgIdx(index);
    setIsGalleryOpen(true);
    setTimeout(() => { galleryScrollRef.current?.scrollTo({ x: index * SCREEN_WIDTH, animated: false }); }, 50);
  };

  if (loading) return <ActivityIndicator style={styles.loader} size="large" color="#FFD100" />;
  if (!service) return <View style={styles.loader}><Text>Service not found.</Text></View>;

  const images = parseJsonArray(service.image_urls);
  const extras = parseJsonArray(service.custom_extras); // 这里存放的就是卖家的 Requirements 问题清单
  const faqs = parseJsonArray(service.faqs);
  const extraServices = parseJsonArray(service.extra_services); // 卖家填写的可加购项 (Up-sells)

  const isCustomOrderAllowed = service.profiles?.accepts_custom_orders !== false;

  // 获取当前套餐基础价格
  const getBasePrice = () => {
    if (selectedPkg === 'lite') return service.price_lite || 0;
    if (selectedPkg === 'plus') return service.price_plus || 0;
    return service.price_pro || 0;
  };

  // 🎯 动态算钱引擎：基础价 + 所有勾选的加购价
  const getTotalPrice = () => {
    let total = getBasePrice();
    selectedExtraIndices.forEach(idx => {
      if (extraServices[idx] && extraServices[idx].price) {
        total += Number(extraServices[idx].price);
      }
    });
    return total;
  };

  // 🎯 Checkbox 勾选切换逻辑
  const toggleExtraService = (index: number) => {
    if (selectedExtraIndices.includes(index)) {
      setSelectedExtraIndices(selectedExtraIndices.filter(i => i !== index));
    } else {
      setSelectedExtraIndices([...selectedExtraIndices, index]);
    }
  };

  const handleCheckout = async () => {
    if (purchasing) return;
    setPurchasing(true);
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        alert('Authentication Required: Please login to place an order.');
        setPurchasing(false);
        return;
      }

      if (!service || !service.seller_id) {
        alert('Error: Seller data is incomplete.');
        setPurchasing(false);
        return;
      }

      // 提取买家真实选中的加购项目数据
      const extrasToSave = selectedExtraIndices.map(idx => extraServices[idx]);

      // 向 Supabase 写入订单
      const { error } = await supabase.from('orders').insert({
        buyer_id: session.user.id,
        seller_id: service.seller_id, 
        service_id: service.id,
        package_selected: selectedPkg,
        price_paid: getTotalPrice(), 
        extras_selected: extrasToSave,
        status: 'pending' 
      });

      if (error) throw error;
      
      alert('🎉 Order Placed! Your transaction was successful.');
      router.replace('/(tabs)/two');
    } catch (err: any) {
      console.error('下单底层日志错误:', err);
      alert('Checkout Failed: ' + (err.message || 'Network Timeout'));
    } finally {
      setPurchasing(false);
    }
  };

  const handleCustomOrderRequest = () => {
    alert(`This will open a chat with ${service.profiles?.full_name || 'the seller'} to discuss your specific requirements. Features coming soon!`);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backBtn}><Text style={styles.backText}>← Back</Text></TouchableOpacity>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {images.length > 0 ? (
          <View style={styles.carouselContainer}>
            <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={styles.imageScroll}>
              {images.map((uri: string, idx: number) => (
                <TouchableOpacity key={idx} activeOpacity={0.9} onPress={() => openGallery(idx)} style={{ width: SCREEN_WIDTH, height: 250 }}>
                  <Image source={{ uri }} style={styles.heroImage} pointerEvents="none" />
                  <View style={styles.watermarkOverlay} pointerEvents="none"><Text style={styles.watermarkText}>5minute</Text></View>
                  <View style={styles.antiDownloadShield} />
                </TouchableOpacity>
              ))}
            </ScrollView>
            {images.length > 1 && <View style={styles.galleryBadge}><Text style={styles.galleryBadgeText}>🔍 Click to expand</Text></View>}
          </View>
        ) : (
          <View style={[styles.heroImage, {backgroundColor:'#E2E8F0', justifyContent:'center', alignItems:'center', width: SCREEN_WIDTH}]}><Text>No Image Provided</Text></View>
        )}

        <View style={styles.content}>
          <Text style={styles.categoryBadge}>{service.category_name}</Text>
          <Text style={styles.title}>{service.title}</Text>
          <Text style={styles.author}>By {service.profiles?.full_name || 'Expert'}  •  ⭐ {service.rating}</Text>
          
          <Text style={styles.sectionTitle}>Description</Text>
          <Text style={styles.descText}>{service.description}</Text>

          <Text style={styles.sectionTitle}>Packages & Pricing</Text>
          <View style={styles.pkgRow}>
            <TouchableOpacity style={[styles.pkgBox, selectedPkg === 'lite' && styles.pkgActive]} onPress={() => setSelectedPkg('lite')} activeOpacity={0.8}>
              <Text style={styles.pkgName}>LITE</Text><Text style={styles.pkgPrice}>${service.price_lite}</Text>
              <Text style={styles.pkgDesc}>{service.desc_lite || 'Standard entry package.'}</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={[styles.pkgBox, selectedPkg === 'plus' && styles.pkgActive]} onPress={() => setSelectedPkg('plus')} activeOpacity={0.8}>
              <Text style={styles.pkgName}>PLUS</Text><Text style={styles.pkgPrice}>${service.price_plus}</Text>
              <Text style={styles.pkgDesc}>{service.desc_plus || 'Most popular package.'}</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={[styles.pkgBox, selectedPkg === 'pro' && styles.pkgActive]} onPress={() => setSelectedPkg('pro')} activeOpacity={0.8}>
              <Text style={styles.pkgName}>PRO</Text><Text style={styles.pkgPrice}>${service.price_pro}</Text>
              <Text style={styles.pkgDesc}>{service.desc_pro || 'Premium VIP features.'}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.metaBox}>
            <Text style={styles.metaText}>⏱️ Delivery: {service.delivery_days} Days</Text>
            <Text style={styles.metaText}>🔄 Revisions: {service.revisions} Times</Text>
          </View>

          {/* 加购服务区域 (Extra Services UI) */}
          {extraServices.length > 0 && (
            <View style={styles.extrasSection}>
              <Text style={styles.sectionTitle}>Add Extra Services</Text>
              {extraServices.map((ex: any, i: number) => {
                const isSelected = selectedExtraIndices.includes(i);
                return (
                  <TouchableOpacity 
                    key={i} 
                    style={[styles.extraItemBox, isSelected && styles.extraItemBoxActive]} 
                    activeOpacity={0.8}
                    onPress={() => toggleExtraService(i)}
                  >
                    <View style={[styles.checkbox, isSelected && styles.checkboxActive]}>
                      {isSelected && <Text style={styles.checkmark}>✓</Text>}
                    </View>
                    
                    <View style={{ flex: 1 }}>
                      <Text style={styles.extraTitle}>{ex.title}</Text>
                      {ex.description ? <Text style={styles.extraDesc}>{ex.description}</Text> : null}
                    </View>

                    <Text style={styles.extraPrice}>+${ex.price}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* 🎯 核心整改：统一显示 Requirements 标题，让内容自然大方流入买家视线 */}
          {extras.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Requirements</Text>
              <View style={styles.infoBlock}>
                {extras.map((ex: any, i: number) => (
                  <View key={i} style={styles.infoRow}>
                    <Text style={styles.infoLabel}>{ex.label}</Text>
                    <Text style={styles.infoValue}>{ex.detail}</Text>
                  </View>
                ))}
              </View>
            </>
          )}

          {faqs.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>FAQ</Text>
              <View style={styles.infoBlock}>
                {faqs.map((faq: any, i: number) => (
                  <View key={i} style={{marginBottom: 10}}><Text style={styles.faqQ}>Q: {faq.question}</Text><Text style={styles.faqA}>A: {faq.answer}</Text></View>
                ))}
              </View>
            </>
          )}
        </View>
      </ScrollView>

      <Modal visible={isGalleryOpen} transparent={true} animationType="fade" onRequestClose={() => setIsGalleryOpen(false)}>
        <View style={styles.modalBackdrop}>
          <SafeAreaView style={styles.modalHeader}>
            <Text style={styles.modalCounter}>{currentImgIdx + 1} / {images.length}</Text>
            <TouchableOpacity style={styles.closeModalBtn} onPress={() => setIsGalleryOpen(false)}><Text style={styles.closeModalText}>Close ✕</Text></TouchableOpacity>
          </SafeAreaView>

          <ScrollView 
            horizontal pagingEnabled ref={galleryScrollRef} showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => setCurrentImgIdx(Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH))}
            style={styles.fullscreenScroll}
          >
            {images.map((uri: string, idx: number) => (
              <View key={idx} style={{ width: SCREEN_WIDTH, height: SCREEN_HEIGHT, justifyContent: 'center', alignItems: 'center' }}>
                <Image source={{ uri }} style={styles.fullscreenImage} pointerEvents="none" resizeMode="contain" />
                <View style={styles.fullscreenWatermarkContainer} pointerEvents="none">
                  <Text style={styles.giantWatermark}>5minute Protected</Text>
                  <Text style={styles.giantSubWatermark}>Do Not Duplicate or Save</Text>
                </View>
                <View style={styles.fullscreenAntiDownloadShield} />
              </View>
            ))}
          </ScrollView>

          {images.length > 1 && (
            <View style={styles.arrowNavigationBox} pointerEvents="box-none">
              <TouchableOpacity style={[styles.navArrowBtn, currentImgIdx === 0 && { opacity: 0.3 }]} disabled={currentImgIdx === 0} onPress={() => { const prev = currentImgIdx - 1; galleryScrollRef.current?.scrollTo({ x: prev * SCREEN_WIDTH, animated: true }); setCurrentImgIdx(prev); }}>
                <Text style={styles.arrowText}>‹</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.navArrowBtn, currentImgIdx === images.length - 1 && { opacity: 0.3 }]} disabled={currentImgIdx === images.length - 1} onPress={() => { const next = currentImgIdx + 1; galleryScrollRef.current?.scrollTo({ x: next * SCREEN_WIDTH, animated: true }); setCurrentImgIdx(next); }}>
                <Text style={styles.arrowText}>›</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Modal>

      <View style={styles.footer}>
        {isCustomOrderAllowed ? (
          <TouchableOpacity style={styles.contactBtn} onPress={handleCustomOrderRequest}>
            <Text style={styles.contactBtnText}>Request Custom Order</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.contactBtn} onPress={() => alert('Chat system coming soon!')}>
            <Text style={styles.contactBtnText}>💬 Contact</Text>
          </TouchableOpacity>
        )}
        
        <TouchableOpacity 
          style={[styles.buyBtn, purchasing && { opacity: 0.7 }]} 
          onPress={handleCheckout} 
          disabled={purchasing}
        >
          {purchasing ? (
            <ActivityIndicator color="#111" />
          ) : (
            <Text style={styles.buyBtnText}>Continue (${getTotalPrice()})</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' }, loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { position: 'absolute', top: 0, zIndex: 10, width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 15, paddingTop: 50, backgroundColor: 'rgba(255,255,255,0.9)' },
  backBtn: { backgroundColor: '#FFF', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 5, elevation: 3 },
  backText: { fontSize: 13, fontWeight: '800', color: '#111' }, scroll: { paddingBottom: 100 },
  carouselContainer: { position: 'relative' }, imageScroll: { width: SCREEN_WIDTH, height: 260 },
  heroImage: { width: SCREEN_WIDTH, height: 260, resizeMode: 'cover' },
  watermarkOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  watermarkText: { color: 'rgba(255,255,255,0.3)', fontSize: 32, fontWeight: '900', transform: [{ rotate: '-25deg' }], letterSpacing: 2 },
  antiDownloadShield: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0)' },
  galleryBadge: { position: 'absolute', bottom: 12, right: 12, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  galleryBadgeText: { color: '#fff', fontSize: 11, fontWeight: 'bold' },
  content: { padding: 20 },
  categoryBadge: { alignSelf: 'flex-start', backgroundColor: '#F1F5F9', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 4, fontSize: 11, fontWeight: '800', color: '#10B981', textTransform: 'uppercase', marginBottom: 10 },
  title: { fontSize: 22, fontWeight: '900', color: '#111', lineHeight: 30, marginBottom: 8 },
  author: { fontSize: 14, color: '#64748B', fontWeight: '600', marginBottom: 20, paddingBottom: 20, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  sectionTitle: { fontSize: 16, fontWeight: '900', color: '#111', marginTop: 10, marginBottom: 12 },
  descText: { fontSize: 14, color: '#475569', lineHeight: 24, marginBottom: 20 },
  pkgRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  pkgBox: { flex: 1, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', padding: 12, borderRadius: 8, alignItems: 'center' },
  pkgActive: { borderColor: '#FFD100', borderWidth: 2, backgroundColor: '#FFFBEB' },
  pkgName: { fontSize: 12, fontWeight: '900', color: '#475569', marginBottom: 5 },
  pkgPrice: { fontSize: 20, fontWeight: '900', color: '#111', marginBottom: 8 },
  pkgDesc: { fontSize: 11, color: '#64748B', textAlign: 'center', lineHeight: 16 },
  metaBox: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: '#F1F5F9', padding: 15, borderRadius: 8, marginBottom: 20 },
  metaText: { fontSize: 13, fontWeight: 'bold', color: '#334155' },
  
  extrasSection: { marginBottom: 20 },
  extraItemBox: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, marginBottom: 10 },
  extraItemBoxActive: { backgroundColor: '#ECFDF5', borderColor: '#10B981' },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: '#CBD5E1', marginRight: 15, justifyContent: 'center', alignItems: 'center' },
  checkboxActive: { backgroundColor: '#10B981', borderColor: '#10B981' },
  checkmark: { color: '#FFF', fontSize: 12, fontWeight: 'bold', marginTop: -2 },
  extraTitle: { fontSize: 14, fontWeight: '800', color: '#1E293B', marginBottom: 2 },
  extraDesc: { fontSize: 12, color: '#64748B', lineHeight: 16 },
  extraPrice: { fontSize: 16, fontWeight: '900', color: '#10B981', marginLeft: 10 },

  infoBlock: { backgroundColor: '#F8FAFC', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#F1F5F9', marginBottom: 24 },
  infoRow: { flexDirection: 'column', marginBottom: 12 },
  infoLabel: { fontSize: 13, fontWeight: '800', color: '#1E293B', marginBottom: 4 }, 
  infoValue: { color: '#64748B', fontSize: 13, lineHeight: 20 },
  faqQ: { fontSize: 14, fontWeight: '800', color: '#1E293B', marginBottom: 4 }, faqA: { fontSize: 13, color: '#64748B', lineHeight: 20 },
  modalBackdrop: { flex: 1, backgroundColor: '#000000', justifyContent: 'center' },
  modalHeader: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 15, zIndex: 1000, backgroundColor: 'rgba(0,0,0,0.5)' },
  modalCounter: { color: '#fff', fontSize: 16, fontWeight: '700' },
  closeModalBtn: { backgroundColor: 'rgba(255,255,255,0.2)', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20 }, closeModalText: { color: '#fff', fontSize: 13, fontWeight: 'bold' },
  fullscreenScroll: { flex: 1 }, fullscreenImage: { width: SCREEN_WIDTH, height: SCREEN_HEIGHT * 0.7 },
  fullscreenWatermarkContainer: { position: 'absolute', alignSelf: 'center', justifyContent: 'center', alignItems: 'center' },
  giantWatermark: { color: 'rgba(255,255,255,0.15)', fontSize: 38, fontWeight: '900', transform: [{ rotate: '-25deg' }], letterSpacing: 3, textTransform: 'uppercase' },
  giantSubWatermark: { color: 'rgba(255,255,255,0.1)', fontSize: 12, fontWeight: 'bold', marginTop: 10, textTransform: 'uppercase', letterSpacing: 1 },
  fullscreenAntiDownloadShield: { position: 'absolute', width: SCREEN_WIDTH, height: SCREEN_HEIGHT, backgroundColor: 'rgba(0,0,0,0)' },
  arrowNavigationBox: { ...StyleSheet.absoluteFillObject, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 15 },
  navArrowBtn: { backgroundColor: 'rgba(0,0,0,0.5)', width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  arrowText: { color: '#fff', fontSize: 28, fontWeight: '300', marginTop: -4 },
  
  footer: { position: 'absolute', bottom: 0, width: '100%', backgroundColor: '#fff', padding: 15, paddingBottom: 25, borderTopWidth: 1, borderColor: '#E2E8F0', flexDirection: 'row', gap: 10, zIndex: 999, elevation: 10 },
  contactBtn: { flex: 1, backgroundColor: '#FFF', padding: 14, borderRadius: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#111' },
  contactBtnText: { fontSize: 13, fontWeight: '800', color: '#111' },
  buyBtn: { flex: 1, backgroundColor: '#10B981', padding: 14, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  buyBtnText: { fontSize: 14, fontWeight: '900', color: '#FFF' }
});