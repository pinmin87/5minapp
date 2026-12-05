// app/service-detail.tsx (核心三闭环：高转化详情页 + 原生分享裂变 + Carsome 黄统一版)
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../lib/supabase';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const parseJsonArray = (val: any) => {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  try {
    return JSON.parse(val);
  } catch {
    return [];
  }
};

export default function ServiceDetailScreen() {
  const { id } = useLocalSearchParams();
  const [loading, setLoading] = useState(true);
  const [service, setService] = useState<any>(null);

  const [selectedPkg, setSelectedPkg] = useState<'lite' | 'plus' | 'pro'>('lite');
  const [purchasing, setPurchasing] = useState(false);
  const [selectedExtraIndices, setSelectedExtraIndices] = useState<number[]>([]);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [currentImgIdx, setCurrentImgIdx] = useState(0);
  const [liked, setLiked] = useState(false);
  const galleryScrollRef = useRef<ScrollView>(null);

  // 🚀 用户身份状态与收银台弹窗状态
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [showCheckout, setShowCheckout] = useState(false);

  useEffect(() => {
    async function fetchDetail() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) setCurrentUser(session.user);

      const { data, error } = await supabase.from('services').select('*, profiles(*)').eq('id', id).single();
      if (!error) setService(data);
      setLoading(false);
    }
    fetchDetail();
  }, [id]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  // 🚀 跨平台原生分享（支持手机 PWA 一键转发至 WhatsApp）
  const handleShareService = async () => {
    if (!service) return;
    const shareUrl =
      Platform.OS === 'web' && typeof window !== 'undefined'
        ? window.location.href
        : `https://5min.app/service-detail?id=${service.id}`;
    try {
      await Share.share({
        title: service.title,
        message: `Check out "${service.title}" (From US$${service.price_lite}) on 5minute: ${shareUrl}`,
        url: shareUrl,
      });
    } catch {
      // 用户取消分享时不报错
    }
  };

  const openGallery = (index: number) => {
    setCurrentImgIdx(index);
    setIsGalleryOpen(true);
    setTimeout(() => {
      galleryScrollRef.current?.scrollTo({ x: index * SCREEN_WIDTH, animated: false });
    }, 50);
  };

  // 🚀 核心沟通引擎：无缝衔接私信防跳单系统
  const handleStartRealChat = async () => {
    if (!currentUser) return Alert.alert('Sign In Required', '🔒 Please sign in to contact the provider.');
    if (currentUser.id === service.seller_id) return Alert.alert('Notice', '⚠️ You cannot chat with yourself!');

    try {
      const buyer_id = currentUser.id;
      const seller_id = service.seller_id;
      const orderTitle = service.title;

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
              buyer_id: buyer_id,
              seller_id: seller_id,
              last_message: 'Hi, I am interested in your service!',
            },
          ])
          .select()
          .single();
        if (insertError) throw insertError;
        router.push({ pathname: '/chat/[id]', params: { id: newConvo.id } });
      }
    } catch (err: any) {
      Alert.alert('Error', 'Failed to start chat: ' + err.message);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#FDCB02" />
      </SafeAreaView>
    );
  }
  if (!service) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: '#64748B' }}>Service not found.</Text>
      </SafeAreaView>
    );
  }

  const images = parseJsonArray(service.image_urls);
  const extras = parseJsonArray(service.custom_extras);
  const faqs = parseJsonArray(service.faqs);
  const extraServices = parseJsonArray(service.extra_services);

  const getBasePrice = () => {
    if (selectedPkg === 'lite') return service.price_lite || 0;
    if (selectedPkg === 'plus') return service.price_plus || 0;
    return service.price_pro || 0;
  };

  const getTotalPrice = () => {
    let total = getBasePrice();
    selectedExtraIndices.forEach(idx => {
      if (extraServices[idx] && extraServices[idx].price) {
        total += Number(extraServices[idx].price);
      }
    });
    return total;
  };

  const toggleExtraService = (index: number) => {
    if (selectedExtraIndices.includes(index)) {
      setSelectedExtraIndices(selectedExtraIndices.filter(i => i !== index));
    } else {
      setSelectedExtraIndices([...selectedExtraIndices, index]);
    }
  };

  // 🚀 核心闭环引擎：收银台确认与瞬时创单
  const confirmOrderAndPay = async () => {
    if (purchasing) return;
    setPurchasing(true);

    try {
      if (!currentUser) {
        Alert.alert('Authentication Required', 'Please login to place an order.');
        setPurchasing(false);
        return;
      }

      const extrasToSave = selectedExtraIndices.map(idx => extraServices[idx]);

      const { data: newOrder, error } = await supabase
        .from('orders')
        .insert({
          buyer_id: currentUser.id,
          seller_id: service.seller_id,
          service_id: service.id,
          package_selected: selectedPkg,
          price_paid: getTotalPrice(),
          extras_selected: extrasToSave,
          status: 'pending',
        })
        .select()
        .single();

      if (error) throw error;

      setShowCheckout(false);
      router.replace({ pathname: '/order-detail', params: { id: newOrder.id, viewRole: 'buyer' } });
    } catch (err: any) {
      console.error('下单报错日志:', err);
      Alert.alert('Checkout Failed', err.message || 'Network Error');
    } finally {
      setPurchasing(false);
    }
  };

  const coverImg = images.length > 0 ? images[0] : null;
  const hasPlus = service.price_plus > 0;
  const hasPro = service.price_pro > 0;

  let currentPrice = service.price_lite;
  let currentDesc = service.desc_lite;
  if (selectedPkg === 'plus') {
    currentPrice = service.price_plus;
    currentDesc = service.desc_plus;
  }
  if (selectedPkg === 'pro') {
    currentPrice = service.price_pro;
    currentDesc = service.desc_pro;
  }

  const sellerName = service.profiles?.display_name || service.profiles?.full_name || 'Verified Pro';
  const initial = sellerName.charAt(0).toUpperCase();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topNav}>
        <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <View style={styles.topActionsRow}>
          <TouchableOpacity style={styles.iconCircleBtn} onPress={handleShareService}>
            <Text style={styles.iconCircleTxt}>📤 Share</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconCircleBtn} onPress={() => setLiked(!liked)}>
            <Text style={{ fontSize: 16 }}>{liked ? '❤️' : '🤍'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        {/* 封面画廊（点击支持全屏查看） */}
        {coverImg ? (
          <TouchableOpacity activeOpacity={0.95} onPress={() => openGallery(0)}>
            <Image source={{ uri: coverImg }} style={styles.coverImage} />
            {images.length > 1 && (
              <View style={styles.photoCountBadge}>
                <Text style={styles.photoCountTxt}>📷 1 / {images.length}</Text>
              </View>
            )}
          </TouchableOpacity>
        ) : (
          <View style={[styles.coverImage, { backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center' }]}>
            <Text style={{ color: '#94A3B8', fontWeight: '600' }}>No Cover Image</Text>
          </View>
        )}

        <View style={styles.contentBody}>
          {service.category_name && (
            <Text style={styles.categoryBadge}>{service.category_name}</Text>
          )}
          <Text style={styles.serviceTitle}>{service.title}</Text>

          {/* 点击直达服务商公开主页 */}
          <TouchableOpacity
            style={styles.sellerRow}
            activeOpacity={0.8}
            onPress={() => router.push({ pathname: '/public-profile', params: { id: service.seller_id } })}
          >
            {service.profiles?.avatar_url ? (
              <Image source={{ uri: service.profiles.avatar_url }} style={styles.sellerAvatar} />
            ) : (
              <View style={styles.sellerAvatarPlaceholder}>
                <Text style={styles.sellerInitial}>{initial}</Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.sellerName}>
                {sellerName} <Text style={{ color: '#D97706', fontSize: 13 }}>★ {service.rating || '5.0'}</Text>
              </Text>
              <Text style={styles.sellerMeta}>
                Verified Provider{service.profiles?.country ? ` · ${service.profiles.country}` : ''} · Rapid Response
              </Text>
            </View>
            <Text style={{ fontSize: 13, fontWeight: '800', color: '#64748B' }}>Profile ›</Text>
          </TouchableOpacity>

          <View style={styles.divider} />

          {/* 套餐选择器 */}
          <View style={styles.packageBox}>
            <View style={styles.pkgTabsRow}>
              <TouchableOpacity style={[styles.pkgTab, selectedPkg === 'lite' && styles.pkgTabActive]} onPress={() => setSelectedPkg('lite')}>
                <Text style={[styles.pkgTabTxt, selectedPkg === 'lite' && styles.pkgTabTxtActive]}>Lite</Text>
              </TouchableOpacity>
              {hasPlus && (
                <TouchableOpacity style={[styles.pkgTab, selectedPkg === 'plus' && styles.pkgTabActive]} onPress={() => setSelectedPkg('plus')}>
                  <Text style={[styles.pkgTabTxt, selectedPkg === 'plus' && styles.pkgTabTxtActive]}>Plus</Text>
                </TouchableOpacity>
              )}
              {hasPro && (
                <TouchableOpacity style={[styles.pkgTab, selectedPkg === 'pro' && styles.pkgTabActive]} onPress={() => setSelectedPkg('pro')}>
                  <Text style={[styles.pkgTabTxt, selectedPkg === 'pro' && styles.pkgTabTxtActive]}>Pro</Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.pkgDetails}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
                <Text style={styles.pkgPrice}>US${currentPrice}</Text>
              </View>
              <Text style={styles.pkgDesc}>{currentDesc || 'Standard service package with core deliverables.'}</Text>

              <View style={styles.pkgFeatures}>
                <Text style={styles.featureItem}>⏱️ {service.delivery_days || 3} Days Completion / Delivery</Text>
                <Text style={styles.featureItem}>🔄 {service.revisions || 1} Revisions / Follow-ups</Text>
                <Text style={styles.featureItem}>🛡️ Protected by 5minute Escrow</Text>
              </View>
            </View>
          </View>

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>About This Service</Text>
          <Text style={styles.aboutText}>{service.description || 'No description provided by the service provider.'}</Text>

          {/* 动态加购项目 */}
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

          {/* 买家需知区域 */}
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
                  <View key={i} style={{ marginBottom: 10 }}>
                    <Text style={styles.faqQ}>Q: {faq.question}</Text>
                    <Text style={styles.faqA}>A: {faq.answer}</Text>
                  </View>
                ))}
              </View>
            </>
          )}
        </View>
      </ScrollView>

      {/* 图片画廊保护壳 */}
      <Modal visible={isGalleryOpen} transparent={true} animationType="fade" onRequestClose={() => setIsGalleryOpen(false)}>
        <View style={styles.modalBackdrop}>
          <SafeAreaView style={styles.modalHeader}>
            <Text style={styles.modalCounter}>
              {currentImgIdx + 1} / {images.length}
            </Text>
            <TouchableOpacity style={styles.closeModalBtn} onPress={() => setIsGalleryOpen(false)}>
              <Text style={styles.closeModalText}>Close ✕</Text>
            </TouchableOpacity>
          </SafeAreaView>

          <ScrollView
            horizontal
            pagingEnabled
            ref={galleryScrollRef}
            showsHorizontalScrollIndicator={false}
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
              <TouchableOpacity
                style={[styles.navArrowBtn, currentImgIdx === 0 && { opacity: 0.3 }]}
                disabled={currentImgIdx === 0}
                onPress={() => {
                  const prev = currentImgIdx - 1;
                  galleryScrollRef.current?.scrollTo({ x: prev * SCREEN_WIDTH, animated: true });
                  setCurrentImgIdx(prev);
                }}
              >
                <Text style={styles.arrowText}>‹</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.navArrowBtn, currentImgIdx === images.length - 1 && { opacity: 0.3 }]}
                disabled={currentImgIdx === images.length - 1}
                onPress={() => {
                  const next = currentImgIdx + 1;
                  galleryScrollRef.current?.scrollTo({ x: next * SCREEN_WIDTH, animated: true });
                  setCurrentImgIdx(next);
                }}
              >
                <Text style={styles.arrowText}>›</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Modal>

      {/* 底部悬浮操控栏 */}
      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.contactBtn} onPress={handleStartRealChat}>
          <Text style={styles.contactBtnTxt}>💬 Chat</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.orderBtn}
          onPress={() => {
            if (!currentUser) return Alert.alert('Sign In Required', '🔒 Please sign in to place an order.');
            if (currentUser.id === service.seller_id) return Alert.alert('Notice', '⚠️ You cannot order your own service!');
            setShowCheckout(true);
          }}
        >
          <Text style={styles.orderBtnTxt}>Book / Continue (${getTotalPrice()})</Text>
        </TouchableOpacity>
      </View>

      {/* 🎯 原生收银台弹窗 */}
      <Modal visible={showCheckout} transparent animationType="slide">
        <View style={styles.modalOverlayCheckout}>
          <View style={styles.checkoutModal}>
            <View style={styles.modalHeaderCheckout}>
              <Text style={styles.modalTitleCheckout}>Order Summary</Text>
              <TouchableOpacity onPress={() => setShowCheckout(false)}>
                <Text style={{ fontSize: 20, color: '#64748B' }}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>{selectedPkg.toUpperCase()} Package</Text>
              <Text style={styles.summaryValue}>US${getBasePrice().toFixed(2)}</Text>
            </View>

            {selectedExtraIndices.map(idx => (
              <View key={idx} style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>+ {extraServices[idx].title}</Text>
                <Text style={styles.summaryValue}>US${Number(extraServices[idx].price).toFixed(2)}</Text>
              </View>
            ))}

            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Platform Protection Fee</Text>
              <Text style={styles.summaryValue}>US$2.50</Text>
            </View>

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total to Pay</Text>
              <Text style={styles.totalValue}>US${(getTotalPrice() + 2.5).toFixed(2)}</Text>
            </View>

            <View style={styles.paymentMethodBox}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#64748B', marginBottom: 10, letterSpacing: 1 }}>PAYMENT METHOD</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: 24, marginRight: 10 }}>💳</Text>
                <Text style={{ flex: 1, fontWeight: '700', color: '#1E293B', fontSize: 16 }}>5minute Balance / Card</Text>
                <Text style={{ color: '#1E1E1E', fontWeight: '900', fontSize: 18 }}>✓</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.payBtn} onPress={confirmOrderAndPay} disabled={purchasing}>
              {purchasing ? <ActivityIndicator color="#1E1E1E" /> : <Text style={styles.payBtnTxt}>Confirm & Pay</Text>}
            </TouchableOpacity>
            <Text style={styles.secureText}>🔒 Secure payment held in 5minute Escrow until job completion.</Text>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  topNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 15, paddingBottom: 10, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  backBtn: { paddingVertical: 5 },
  backText: { fontSize: 15, fontWeight: '800', color: '#1E293B' },
  topActionsRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconCircleBtn: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  iconCircleTxt: { fontSize: 12, fontWeight: '800', color: '#1E293B' },
  coverImage: { width: '100%', height: SCREEN_WIDTH * 0.6, resizeMode: 'cover' },
  photoCountBadge: { position: 'absolute', bottom: 12, right: 12, backgroundColor: 'rgba(30,30,30,0.75)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  photoCountTxt: { color: '#FFF', fontSize: 11, fontWeight: '800' },
  contentBody: { padding: 20 },
  categoryBadge: { alignSelf: 'flex-start', backgroundColor: '#FEF9C3', color: '#854D0E', fontSize: 11, fontWeight: '800', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, marginBottom: 10, overflow: 'hidden' },
  serviceTitle: { fontSize: 22, fontWeight: '900', color: '#1E293B', lineHeight: 30, marginBottom: 15 },
  sellerRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0' },
  sellerAvatar: { width: 44, height: 44, borderRadius: 22, marginRight: 12 },
  sellerAvatarPlaceholder: { width: 44, height: 44, borderRadius: 22, marginRight: 12, backgroundColor: '#FDCB02', justifyContent: 'center', alignItems: 'center' },
  sellerInitial: { fontSize: 18, fontWeight: '900', color: '#1E1E1E' },
  sellerName: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
  sellerMeta: { fontSize: 12, color: '#64748B', marginTop: 2 },
  divider: { height: 1, backgroundColor: '#F1F5F9', marginVertical: 24 },
  packageBox: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, overflow: 'hidden' },
  pkgTabsRow: { flexDirection: 'row', backgroundColor: '#F8FAFC', borderBottomWidth: 1, borderColor: '#E2E8F0' },
  pkgTab: { flex: 1, paddingVertical: 15, alignItems: 'center', borderBottomWidth: 3, borderColor: 'transparent' },
  pkgTabActive: { borderColor: '#FDCB02', backgroundColor: '#FFF' },
  pkgTabTxt: { fontSize: 14, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' },
  pkgTabTxtActive: { color: '#1E1E1E', fontWeight: '900' },
  pkgDetails: { padding: 20 },
  pkgPrice: { fontSize: 28, fontWeight: '900', color: '#1E293B' },
  pkgDesc: { fontSize: 14, color: '#475569', lineHeight: 22, marginBottom: 20 },
  pkgFeatures: { gap: 10 },
  featureItem: { fontSize: 13, fontWeight: '600', color: '#334155' },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: '#1E293B', marginBottom: 12, marginTop: 10 },
  aboutText: { fontSize: 15, color: '#475569', lineHeight: 24 },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#FFF', flexDirection: 'row', padding: 20, paddingTop: 15, borderTopWidth: 1, borderColor: '#E2E8F0', gap: 12 },
  contactBtn: { paddingVertical: 16, paddingHorizontal: 20, borderRadius: 12, borderWidth: 1.5, borderColor: '#1E1E1E', justifyContent: 'center', alignItems: 'center' },
  contactBtnTxt: { fontSize: 14, fontWeight: '800', color: '#1E1E1E' },
  orderBtn: { flex: 1, backgroundColor: '#FDCB02', paddingVertical: 16, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  orderBtnTxt: { fontSize: 16, fontWeight: '900', color: '#1E1E1E' },

  extrasSection: { marginTop: 20, marginBottom: 20 },
  extraItemBox: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, marginBottom: 10 },
  extraItemBoxActive: { backgroundColor: '#FEFCE8', borderColor: '#FDCB02' },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: '#CBD5E1', marginRight: 15, justifyContent: 'center', alignItems: 'center' },
  checkboxActive: { backgroundColor: '#FDCB02', borderColor: '#FDCB02' },
  checkmark: { color: '#1E1E1E', fontSize: 12, fontWeight: '900', marginTop: -2 },
  extraTitle: { fontSize: 14, fontWeight: '800', color: '#1E293B', marginBottom: 2 },
  extraDesc: { fontSize: 12, color: '#64748B', lineHeight: 16 },
  extraPrice: { fontSize: 16, fontWeight: '900', color: '#1E1E1E', marginLeft: 10 },

  infoBlock: { backgroundColor: '#F8FAFC', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#F1F5F9', marginBottom: 24 },
  infoRow: { flexDirection: 'column', marginBottom: 12 },
  infoLabel: { fontSize: 13, fontWeight: '800', color: '#1E293B', marginBottom: 4 },
  infoValue: { color: '#64748B', fontSize: 13, lineHeight: 20 },
  faqQ: { fontSize: 14, fontWeight: '800', color: '#1E293B', marginBottom: 4 },
  faqA: { fontSize: 13, color: '#64748B', lineHeight: 20 },

  modalBackdrop: { flex: 1, backgroundColor: '#000000', justifyContent: 'center' },
  modalHeader: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 15, zIndex: 1000, backgroundColor: 'rgba(0,0,0,0.5)' },
  modalCounter: { color: '#fff', fontSize: 16, fontWeight: '700' },
  closeModalBtn: { backgroundColor: 'rgba(255,255,255,0.2)', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20 },
  closeModalText: { color: '#fff', fontSize: 13, fontWeight: 'bold' },
  fullscreenScroll: { flex: 1 },
  fullscreenImage: { width: SCREEN_WIDTH, height: SCREEN_HEIGHT * 0.7 },
  fullscreenWatermarkContainer: { position: 'absolute', alignSelf: 'center', justifyContent: 'center', alignItems: 'center' },
  giantWatermark: { color: 'rgba(255,255,255,0.15)', fontSize: 38, fontWeight: '900', transform: [{ rotate: '-25deg' }], letterSpacing: 3, textTransform: 'uppercase' },
  giantSubWatermark: { color: 'rgba(255,255,255,0.1)', fontSize: 12, fontWeight: 'bold', marginTop: 10, textTransform: 'uppercase', letterSpacing: 1 },
  fullscreenAntiDownloadShield: { position: 'absolute', width: SCREEN_WIDTH, height: SCREEN_HEIGHT, backgroundColor: 'rgba(0,0,0,0)' },
  arrowNavigationBox: { ...StyleSheet.absoluteFillObject, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 15 },
  navArrowBtn: { backgroundColor: 'rgba(0,0,0,0.5)', width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  arrowText: { color: '#fff', fontSize: 28, fontWeight: '300', marginTop: -4 },

  modalOverlayCheckout: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  checkoutModal: { backgroundColor: '#FFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  modalHeaderCheckout: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitleCheckout: { fontSize: 20, fontWeight: '900', color: '#1E293B' },
  summaryItem: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  summaryLabel: { fontSize: 15, color: '#64748B', fontWeight: '500' },
  summaryValue: { fontSize: 15, color: '#1E293B', fontWeight: '800' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, paddingTop: 20, borderTopWidth: 1, borderColor: '#E2E8F0', marginBottom: 25 },
  totalLabel: { fontSize: 18, fontWeight: '800', color: '#1E293B' },
  totalValue: { fontSize: 24, fontWeight: '900', color: '#1E1E1E' },
  paymentMethodBox: { backgroundColor: '#FEFCE8', padding: 20, borderRadius: 12, borderWidth: 1, borderColor: '#FDCB02', marginBottom: 25 },
  payBtn: { backgroundColor: '#FDCB02', paddingVertical: 18, borderRadius: 12, alignItems: 'center', marginBottom: 15 },
  payBtnTxt: { color: '#1E1E1E', fontSize: 16, fontWeight: '900' },
  secureText: { textAlign: 'center', fontSize: 12, color: '#94A3B8', fontWeight: '600' },
});