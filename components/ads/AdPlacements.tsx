import { router } from 'expo-router';
import { Image, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const openWhatsApp = (phone: string, sellerName: string) => {
  const clean = (phone || '').replace(/[^0-9]/g, '');
  if (!clean) return;
  const msg = encodeURIComponent(`Hi ${sellerName}, I saw your featured listing on 5minute and would like to inquire.`);
  Linking.openURL(`https://wa.me/${clean}?text=${msg}`);
};

// 1. Regional Home Hero Banner (首页顶部按州属智能轮播大图 + 空位招租预览)
export function RegionalHeroBannerCarousel({ ads, selectedState }: { ads: any[]; selectedState?: string }) {
  const heroAds = ads.filter((a) => {
    if (a.ad_slot !== 'hero_banner' || !a.is_active) return false;
    if (new Date(a.expires_at).getTime() < Date.now()) return false;
    if (!selectedState || selectedState === 'All') return true;
    return !a.target_state || a.target_state === 'All Malaysia' || a.target_state === 'All Singapore' || a.target_state === selectedState;
  });

  if (heroAds.length === 0) {
    return (
      <View style={styles.heroWrap}>
        <TouchableOpacity
          style={styles.heroPlaceholderCard}
          activeOpacity={0.9}
          onPress={() => router.push('/upgrade-pro')}
        >
          <View style={{ flex: 1, paddingRight: 12 }}>
            <View style={styles.placeholderPill}>
              <Text style={styles.placeholderPillTxt}>HERO BANNER SLOT · AVAILABLE</Text>
            </View>
            <Text style={styles.placeholderTitle}>Advertise Your Business at the Top</Text>
            <Text style={styles.placeholderSub}>
              Reach local buyers on the Home screen {selectedState && selectedState !== 'All' ? `in ${selectedState}` : 'across Malaysia & Singapore'}.
            </Text>
            <View style={styles.heroCta}>
              <Text style={styles.heroCtaTxt}>Promote Here →</Text>
            </View>
          </View>
          <View style={styles.placeholderIconBox}>
            <Text style={{ fontSize: 28 }}>📢</Text>
          </View>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.heroWrap}>
      <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
        {heroAds.map((ad) => (
          <TouchableOpacity
            key={ad.id}
            style={styles.heroCard}
            activeOpacity={0.9}
            onPress={() => router.push({ pathname: '/public-profile', params: { id: ad.seller_id } })}
          >
            <View style={{ flex: 1, paddingRight: 12 }}>
              <View style={styles.sponsoredPillDark}>
                <Text style={styles.sponsoredPillDarkTxt}>SPONSORED · {ad.target_state || 'FEATURED'}</Text>
              </View>
              <Text style={styles.heroTitle} numberOfLines={1}>{ad.seller_name}</Text>
              <Text style={styles.heroSub} numberOfLines={2}>{ad.headline || 'Verified Local Specialist · Book Now'}</Text>
              <View style={styles.heroCta}>
                <Text style={styles.heroCtaTxt}>View Profile →</Text>
              </View>
            </View>
            {ad.banner_image_url ? (
              <Image source={{ uri: ad.banner_image_url }} style={styles.heroAvatar} />
            ) : (
              <View style={styles.heroAvatarPlaceholder}><Text style={{ fontSize: 28 }}>⚡️</Text></View>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

// 3. Local Featured Providers Carousel (首页中部本地精选服务商横向轮播 + 空位招租预览)
export function LocalFeaturedProvidersCarousel({ ads, selectedState }: { ads: any[]; selectedState?: string }) {
  const featuredAds = ads.filter((a) => {
    if (a.ad_slot !== 'featured_strip' || !a.is_active) return false;
    if (new Date(a.expires_at).getTime() < Date.now()) return false;
    if (!selectedState || selectedState === 'All') return true;
    return !a.target_state || a.target_state === 'All Malaysia' || a.target_state === 'All Singapore' || a.target_state === selectedState;
  });

  return (
    <View style={styles.featuredSection}>
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Featured Local Providers</Text>
        <Text style={styles.sectionTag}>SPONSORED</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 20 }}>
        {featuredAds.map((ad) => {
          const hasWa = !!ad.is_subscribed && !!(ad.whatsapp_number || '').trim();
          return (
            <View key={ad.id} style={styles.featCard}>
              <TouchableOpacity
                style={styles.featTop}
                onPress={() => router.push({ pathname: '/public-profile', params: { id: ad.seller_id } })}
              >
                {ad.banner_image_url ? (
                  <Image source={{ uri: ad.banner_image_url }} style={styles.featAvatar} />
                ) : (
                  <View style={styles.featAvatarFallback}>
                    <Text style={styles.featInitial}>{(ad.seller_name || 'P').charAt(0).toUpperCase()}</Text>
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.featName} numberOfLines={1}>{ad.seller_name}</Text>
                  <Text style={styles.featState} numberOfLines={1}>📍 {ad.target_state || 'Verified'}</Text>
                  <Text style={styles.featRating}>★ 5.0 · Featured Pro</Text>
                </View>
              </TouchableOpacity>

              <Text style={styles.featHeadline} numberOfLines={2}>{ad.headline}</Text>

              {hasWa ? (
                <TouchableOpacity style={styles.waBtn} onPress={() => openWhatsApp(ad.whatsapp_number, ad.seller_name)}>
                  <Text style={styles.waBtnTxt}>WhatsApp Direct</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.profileBtn}
                  onPress={() => router.push({ pathname: '/public-profile', params: { id: ad.seller_id } })}
                >
                  <Text style={styles.profileBtnTxt}>View Profile</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })}

        {/* 空位招租卡片：无论有无已入驻广告商，都提供一键投放入口 */}
        <TouchableOpacity
          style={styles.featSlotCard}
          activeOpacity={0.85}
          onPress={() => router.push('/upgrade-pro')}
        >
          <Text style={styles.slotBadgeMini}>OPEN SLOT</Text>
          <Text style={styles.slotCardTitle}>Feature Your Brand Here</Text>
          <Text style={styles.slotCardDesc}>Show your logo, coverage area & WhatsApp button to local buyers.</Text>
          <View style={styles.slotCardBtn}>
            <Text style={styles.slotCardBtnTxt}>Get Featured →</Text>
          </View>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

// 4. Urgent Job Lead Direct Push Banner (需求大厅急单直推置顶横幅)
export function UrgentLeadDirectPushList({ ads }: { ads: any[] }) {
  const urgentAds = ads.filter(
    (a) => a.ad_slot === 'urgent_lead' && a.is_active && new Date(a.expires_at).getTime() >= Date.now()
  );

  return (
    <View style={styles.urgentWrap}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <Text style={styles.urgentHeader}>Priority Urgent-Response Providers</Text>
        <TouchableOpacity onPress={() => router.push('/upgrade-pro')}>
          <Text style={styles.pushLinkTxt}>Boost Lead →</Text>
        </TouchableOpacity>
      </View>

      {urgentAds.length === 0 ? (
        <TouchableOpacity style={styles.urgentSlotCard} onPress={() => router.push('/upgrade-pro')}>
          <Text style={styles.urgentSlotTxt}>⚡ Pin your business at the top of urgent job leads</Text>
          <Text style={styles.urgentArrow}>Boost →</Text>
        </TouchableOpacity>
      ) : (
        urgentAds.map((ad) => (
          <TouchableOpacity
            key={ad.id}
            style={styles.urgentCard}
            onPress={() => router.push({ pathname: '/public-profile', params: { id: ad.seller_id } })}
          >
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <Text style={styles.urgentName}>{ad.seller_name}</Text>
                <View style={styles.urgentBadge}><Text style={styles.urgentBadgeTxt}>URGENT PUSH</Text></View>
              </View>
              <Text style={styles.urgentSub} numberOfLines={1}>📍 {ad.target_state} · {ad.headline}</Text>
            </View>
            <Text style={styles.urgentArrow}>View →</Text>
          </TouchableOpacity>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  heroWrap: { marginBottom: 16 },
  heroCard: {
    width: 330,
    backgroundColor: '#FDCB02',
    borderRadius: 16,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#1E1E1E',
  },
  heroPlaceholderCard: {
    backgroundColor: '#FEFCE8',
    borderRadius: 16,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#FDCB02',
    borderStyle: 'dashed',
  },
  placeholderPill: {
    backgroundColor: '#1E1E1E',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    marginBottom: 8,
  },
  placeholderPillTxt: { fontSize: 9, fontWeight: '900', color: '#FDCB02', letterSpacing: 0.5 },
  placeholderTitle: { fontSize: 17, fontWeight: '900', color: '#1E1E1E', marginBottom: 4 },
  placeholderSub: { fontSize: 12, color: '#475569', fontWeight: '600', lineHeight: 17, marginBottom: 12 },
  placeholderIconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FEF9C3',
    borderWidth: 1,
    borderColor: '#FDCB02',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sponsoredPillDark: {
    backgroundColor: '#1E1E1E',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    marginBottom: 8,
  },
  sponsoredPillDarkTxt: { fontSize: 9, fontWeight: '900', color: '#FDCB02', letterSpacing: 0.5 },
  heroTitle: { fontSize: 18, fontWeight: '900', color: '#1E1E1E', marginBottom: 4 },
  heroSub: { fontSize: 12, color: '#334155', fontWeight: '600', lineHeight: 17, marginBottom: 12 },
  heroCta: { backgroundColor: '#1E1E1E', alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  heroCtaTxt: { fontSize: 11, fontWeight: '900', color: '#FFF' },
  heroAvatar: { width: 76, height: 76, borderRadius: 38, borderWidth: 2, borderColor: '#1E1E1E', backgroundColor: '#FFF' },
  heroAvatarPlaceholder: { width: 76, height: 76, borderRadius: 38, backgroundColor: '#FEF9C3', borderWidth: 2, borderColor: '#1E1E1E', justifyContent: 'center', alignItems: 'center' },

  featuredSection: { marginBottom: 20 },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '900', color: '#1E293B' },
  sectionTag: { fontSize: 10, fontWeight: '900', color: '#64748B', backgroundColor: '#F1F5F9', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  featCard: {
    width: 210,
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#FDCB02',
  },
  featSlotCard: {
    width: 200,
    backgroundColor: '#FFFDF5',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#FDCB02',
    borderStyle: 'dashed',
    justifyContent: 'space-between',
  },
  slotBadgeMini: {
    alignSelf: 'flex-start',
    backgroundColor: '#1E1E1E',
    color: '#FDCB02',
    fontSize: 9,
    fontWeight: '900',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  slotCardTitle: { fontSize: 14, fontWeight: '900', color: '#1E293B', marginBottom: 4 },
  slotCardDesc: { fontSize: 11, color: '#64748B', lineHeight: 16, marginBottom: 12 },
  slotCardBtn: { backgroundColor: '#FDCB02', paddingVertical: 8, borderRadius: 6, alignItems: 'center' },
  slotCardBtnTxt: { fontSize: 11, fontWeight: '900', color: '#1E1E1E' },
  featTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  featAvatar: { width: 44, height: 44, borderRadius: 22 },
  featAvatarFallback: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FEF9C3', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#FDCB02' },
  featInitial: { fontSize: 16, fontWeight: '900', color: '#1E1E1E' },
  featName: { fontSize: 13, fontWeight: '900', color: '#1E293B' },
  featState: { fontSize: 11, color: '#64748B', marginTop: 1 },
  featRating: { fontSize: 11, fontWeight: '800', color: '#D97706', marginTop: 1 },
  featHeadline: { fontSize: 11, color: '#475569', lineHeight: 16, height: 32, marginBottom: 10 },
  waBtn: { backgroundColor: '#25D366', paddingVertical: 8, borderRadius: 6, alignItems: 'center' },
  waBtnTxt: { color: '#FFF', fontSize: 11, fontWeight: '900' },
  profileBtn: { backgroundColor: '#FDCB02', paddingVertical: 8, borderRadius: 6, alignItems: 'center' },
  profileBtnTxt: { color: '#1E1E1E', fontSize: 11, fontWeight: '900' },

  urgentWrap: { marginBottom: 16 },
  urgentHeader: { fontSize: 12, fontWeight: '900', color: '#64748B', textTransform: 'uppercase' },
  pushLinkTxt: { fontSize: 11, fontWeight: '800', color: '#D97706', textDecorationLine: 'underline' },
  urgentSlotCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFDF5',
    borderWidth: 1.5,
    borderColor: '#FDCB02',
    borderStyle: 'dashed',
    borderRadius: 10,
    padding: 12,
  },
  urgentSlotTxt: { fontSize: 12, fontWeight: '700', color: '#334155', flex: 1, paddingRight: 8 },
  urgentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEFCE8',
    borderWidth: 1.5,
    borderColor: '#FDCB02',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  urgentName: { fontSize: 14, fontWeight: '900', color: '#1E293B' },
  urgentBadge: { backgroundColor: '#1E1E1E', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  urgentBadgeTxt: { fontSize: 9, fontWeight: '900', color: '#FDCB02' },
  urgentSub: { fontSize: 12, color: '#475569' },
  urgentArrow: { fontSize: 12, fontWeight: '900', color: '#1E1E1E' },
});