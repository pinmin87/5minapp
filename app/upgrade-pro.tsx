import { router, useNavigation } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase';

export default function UpgradeProScreen() {
  const navigation = useNavigation();
  const scrollRef = useRef<ScrollView>(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<'plans' | 'ads'>('plans');
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string; action?: 'signup' | 'profile' } | null>(null);

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [settings, setSettings] = useState<any>(null);
  const [earlyBirdClaimedCount, setEarlyBirdClaimedCount] = useState(0);
  const [myRequests, setMyRequests] = useState<any[]>([]);
  const [adBillingCycle, setAdBillingCycle] = useState<'weekly' | 'monthly'>('weekly');

  const showBanner = (type: 'error' | 'success', text: string, action?: 'signup' | 'profile') => {
    setFeedback({ type, text, action });
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setCurrentUser(null);
        setProfile(null);
      } else {
        setCurrentUser(session.user);
      }

      const [profRes, setRes, reqRes, trialCountRes] = await Promise.all([
        session?.user?.id
          ? supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle()
          : Promise.resolve({ data: null }),
        supabase.from('monetization_settings').select('*').eq('id', 1).maybeSingle(),
        session?.user?.id
          ? supabase.from('monetization_requests').select('*').eq('seller_id', session.user.id).order('created_at', { ascending: false })
          : Promise.resolve({ data: [] }),
        supabase.from('monetization_requests').select('id', { count: 'exact', head: true }).eq('request_type', 'early_bird_trial'),
      ]);

      setProfile((profRes as any)?.data || null);
      setSettings(setRes.data || {
        pro_monthly_myr: 59,
        pro_yearly_myr: 590,
        comm_free_pct: 12,
        comm_monthly_pct: 8,
        comm_yearly_pct: 5,
        buyer_fee_pct: 5,
        buyer_fee_min_myr: 3,
        buyer_fee_max_myr: 30,
        ad_hero_weekly_myr: 199,
        ad_hero_monthly_myr: 599,
        ad_category_weekly_myr: 39,
        ad_category_monthly_myr: 119,
        ad_featured_weekly_myr: 79,
        ad_featured_monthly_myr: 229,
        ad_urgent_lead_myr: 15,
        early_bird_limit: 100,
      });
      setMyRequests((reqRes as any)?.data || []);
      setEarlyBirdClaimedCount(trialCountRes.count || 0);
    } catch (err: any) {
      showBanner('error', `Load error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleEarlyBirdPress = async () => {
    // 1. 还没 Sign Up / 未登录：引导去 Sign Up，并直接跳转个人中心登录/注册
    if (!currentUser?.id) {
      showBanner(
        'error',
        'Please Sign Up first to create your account before filling out your Provider Profile and verifying your license.',
        'signup'
      );
      router.push('/(tabs)/two');
      return;
    }

    // 2. 已登录但执照尚未通过核验：直接跳转到 Provider Profile 填写和提交核验
    if (!profile?.license_verified) {
      showBanner(
        'error',
        'Please complete your Provider Profile and submit your official license (SSM / CIDB / ACRA) for verification.',
        'profile'
      );
      router.push('/become-seller');
      return;
    }

    const alreadyClaimed = myRequests.some((r) => r.request_type === 'early_bird_trial');
    if (alreadyClaimed) {
      showBanner('error', 'You have already claimed your 30-day Early-Bird Pro Trial.');
      return;
    }
    if (earlyBirdClaimedCount >= (settings?.early_bird_limit || 100)) {
      showBanner('error', 'All 100 Early-Bird slots have been claimed.');
      return;
    }

    setSubmitting(true);
    try {
      const sellerName = profile?.display_name || profile?.full_name || currentUser.email?.split('@')[0] || 'Provider';
      const expiresAt = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();

      await supabase.from('monetization_requests').insert({
        seller_id: currentUser.id,
        seller_name: sellerName,
        request_type: 'early_bird_trial',
        item_code: 'monthly',
        item_label: 'Early-Bird 30-Day Pro Trial (First 100 Verified)',
        duration_days: 30,
        amount_myr: 0,
        status: 'approved',
        approved_at: new Date().toISOString(),
      });

      await supabase.from('profiles').upsert({
        id: currentUser.id,
        display_name: sellerName,
        full_name: sellerName,
        is_seller: true,
        is_subscribed: true,
        subscription_plan: 'monthly',
        subscription_expires_at: expiresAt,
      });

      showBanner('success', 'Congratulations! Your 30-Day Pro Subscription & WhatsApp Direct Button are now LIVE.');
      await loadData();
    } catch (err: any) {
      showBanner('error', `Failed: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitOrder = async (
    requestType: 'subscription' | 'ad_boost',
    itemCode: string,
    itemLabel: string,
    durationDays: number,
    amountMyr: number
  ) => {
    if (!currentUser?.id) {
      showBanner('error', 'Please Sign Up or Sign In first before submitting a plan or ad request.', 'signup');
      router.push('/(tabs)/two');
      return;
    }
    setSubmitting(true);
    try {
      const sellerName = profile?.display_name || profile?.full_name || currentUser.email?.split('@')[0] || 'Provider';

      if (!profile) {
        await supabase.from('profiles').upsert({
          id: currentUser.id,
          display_name: sellerName,
          full_name: sellerName,
          is_seller: true,
        });
      }

      const { error } = await supabase.from('monetization_requests').insert({
        seller_id: currentUser.id,
        seller_name: sellerName,
        request_type: requestType,
        item_code: itemCode,
        item_label: itemLabel,
        duration_days: durationDays,
        amount_myr: amountMyr,
        status: 'pending',
      });
      if (error) throw error;

      showBanner('success', `Request submitted for "${itemLabel}" (MYR ${amountMyr}). Admin will activate it shortly.`);
      await loadData();
    } catch (err: any) {
      showBanner('error', `Submission failed: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSafeBack = () => {
    if (navigation.canGoBack()) router.back();
    else router.replace('/(tabs)/two');
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#FDCB02" />
      </SafeAreaView>
    );
  }

  const remainingEarlyBird = Math.max(0, (settings?.early_bird_limit || 100) - earlyBirdClaimedCount);
  const currentPlan = (profile?.subscription_plan || 'free').toLowerCase();

  const adSlots = [
    {
      code: 'hero_banner',
      title: '1. Regional Home Hero Banner',
      desc: 'Full-width top banner shown to buyers in your selected State/Region with smart rotation.',
      tag: 'Smart State Rotation · High Visibility',
      weekly: settings.ad_hero_weekly_myr,
      monthly: settings.ad_hero_monthly_myr,
    },
    {
      code: 'category_top',
      title: '2. Category & District Sponsored Pool',
      desc: 'Appear at the top of your service category & covered districts with a SPONSORED badge.',
      tag: 'District & Category Targeted Rotation',
      weekly: settings.ad_category_weekly_myr,
      monthly: settings.ad_category_monthly_myr,
    },
    {
      code: 'featured_strip',
      title: '3. Local Featured Providers Carousel',
      desc: 'Highlighted business card on the Home screen showing your avatar, districts & direct WhatsApp.',
      tag: 'Local Area Rotation · Direct WhatsApp',
      weekly: settings.ad_featured_weekly_myr,
      monthly: settings.ad_featured_monthly_myr,
    },
  ];

  const earlyBirdBtnLabel = !currentUser
    ? 'Sign Up & Verify License to Unlock Free Trial'
    : profile?.is_subscribed
    ? 'Pro Subscription Already Active'
    : profile?.license_verified
    ? 'Claim 30-Day Free Pro Trial Now'
    : 'Verify License in Profile to Unlock Free Trial';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleSafeBack}><Text style={styles.backTxt}>← Back</Text></TouchableOpacity>
        <Text style={styles.headerTitle}>Pro Plans & Ads Boost</Text>
        <View style={{ width: 50 }} />
      </View>

      <View style={styles.tabRow}>
        <TouchableOpacity style={[styles.tabBtn, activeTab === 'plans' && styles.tabBtnActive]} onPress={() => setActiveTab('plans')}>
          <Text style={[styles.tabTxt, activeTab === 'plans' && styles.tabTxtActive]}>Subscription Plans</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tabBtn, activeTab === 'ads' && styles.tabBtnActive]} onPress={() => setActiveTab('ads')}>
          <Text style={[styles.tabTxt, activeTab === 'ads' && styles.tabTxtActive]}>Featured Ads</Text>
        </TouchableOpacity>
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={styles.scroll}>
        {feedback && (
          <View style={[styles.banner, feedback.type === 'success' ? styles.bannerOk : styles.bannerErr]}>
            <Text style={[styles.bannerTxt, { color: feedback.type === 'success' ? '#065F46' : '#BE123C' }]}>{feedback.text}</Text>
            {feedback.action === 'signup' && (
              <TouchableOpacity style={styles.inlineActionBtn} onPress={() => router.push('/(tabs)/two')}>
                <Text style={styles.inlineActionTxt}>Go to Sign Up / Sign In →</Text>
              </TouchableOpacity>
            )}
            {feedback.action === 'profile' && (
              <TouchableOpacity style={styles.inlineActionBtn} onPress={() => router.push('/become-seller')}>
                <Text style={styles.inlineActionTxt}>Go to Provider Profile & Verify →</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <View style={styles.earlyBirdCard}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <Text style={styles.earlyBirdTitle}>Launch Promo: 30-Day Pro Trial</Text>
            <View style={styles.slotBadge}><Text style={styles.slotBadgeTxt}>{remainingEarlyBird} / {settings.early_bird_limit} LEFT</Text></View>
          </View>
          <Text style={styles.earlyBirdDesc}>
            First {settings.early_bird_limit} Official License-Verified Providers (SSM / CIDB / ACRA) get 30 days of Pro WhatsApp Direct Access FREE.
          </Text>
          <TouchableOpacity
            style={[styles.earlyBirdBtn, profile?.is_subscribed && { opacity: 0.65 }]}
            onPress={handleEarlyBirdPress}
            disabled={submitting || !!profile?.is_subscribed}
          >
            <Text style={styles.earlyBirdBtnTxt}>{earlyBirdBtnLabel}</Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'plans' ? (
          <>
            <View style={styles.planCard}>
              <View style={styles.planHeader}>
                <Text style={styles.planName}>Free Starter</Text>
                <Text style={styles.planPrice}>MYR 0</Text>
              </View>
              <Text style={styles.planBullet}>• Up to 2 active service listings</Text>
              <Text style={styles.planBullet}>• In-app chat & 3-tier service packages ({settings.comm_free_pct}% commission)</Text>
              <Text style={styles.planBullet}>• 3 Job Board quotes / month</Text>
              <Text style={styles.planBulletMuted}>• WhatsApp Direct button locked on profile</Text>
            </View>

            <View style={[styles.planCard, styles.planCardHighlight]}>
              <View style={styles.planHeader}>
                <Text style={styles.planName}>Pro Monthly</Text>
                <Text style={styles.planPrice}>MYR {settings.pro_monthly_myr} <Text style={{ fontSize: 12 }}>/ mo</Text></Text>
              </View>
              <Text style={styles.planBullet}>• Unlock Direct WhatsApp Button on Profile & Services (0% offline commission)</Text>
              <Text style={styles.planBullet}>• Up to 10 active service listings</Text>
              <Text style={styles.planBullet}>• Reduced {settings.comm_monthly_pct}% online package commission</Text>
              <Text style={styles.planBullet}>• Unlimited Job Board quotes & +20% search boost</Text>
              <TouchableOpacity
                style={styles.subscribeBtn}
                onPress={() => handleSubmitOrder('subscription', 'monthly', 'Pro Monthly Plan (30 Days)', 30, settings.pro_monthly_myr)}
                disabled={submitting}
              >
                <Text style={styles.subscribeBtnTxt}>
                  {currentPlan === 'monthly' && profile?.is_subscribed ? 'Extend Pro Monthly (+30 Days)' : `Subscribe Pro Monthly · MYR ${settings.pro_monthly_myr}`}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.planCard, styles.planCardDark]}>
              <View style={styles.planHeader}>
                <Text style={[styles.planName, { color: '#FDCB02' }]}>Pro Yearly (Save 2 Months)</Text>
                <Text style={[styles.planPrice, { color: '#FFF' }]}>MYR {settings.pro_yearly_myr} <Text style={{ fontSize: 12 }}>/ yr</Text></Text>
              </View>
              <Text style={[styles.planBullet, { color: '#E2E8F0' }]}>• Unlock Direct WhatsApp Button + Gold PRO Badge</Text>
              <Text style={[styles.planBullet, { color: '#E2E8F0' }]}>• Unlimited active service listings</Text>
              <Text style={[styles.planBullet, { color: '#E2E8F0' }]}>• Lowest {settings.comm_yearly_pct}% online package commission</Text>
              <Text style={[styles.planBullet, { color: '#E2E8F0' }]}>• +50% top search priority & instant lead alerts</Text>
              <TouchableOpacity
                style={styles.subscribeBtn}
                onPress={() => handleSubmitOrder('subscription', 'yearly', 'Pro Yearly Plan (365 Days)', 365, settings.pro_yearly_myr)}
                disabled={submitting}
              >
                <Text style={styles.subscribeBtnTxt}>
                  {currentPlan === 'yearly' && profile?.is_subscribed ? 'Extend Pro Yearly (+365 Days)' : `Subscribe Pro Yearly · MYR ${settings.pro_yearly_myr}`}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <>
            <View style={styles.cycleToggle}>
              <TouchableOpacity
                style={[styles.cycleBtn, adBillingCycle === 'weekly' && styles.cycleBtnActive]}
                onPress={() => setAdBillingCycle('weekly')}
              >
                <Text style={[styles.cycleTxt, adBillingCycle === 'weekly' && styles.cycleTxtActive]}>Weekly Boost (7 Days)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.cycleBtn, adBillingCycle === 'monthly' && styles.cycleBtnActive]}
                onPress={() => setAdBillingCycle('monthly')}
              >
                <Text style={[styles.cycleTxt, adBillingCycle === 'monthly' && styles.cycleTxtActive]}>Monthly Boost (30 Days)</Text>
              </TouchableOpacity>
            </View>

            {adSlots.map((ad) => {
              const price = adBillingCycle === 'weekly' ? ad.weekly : ad.monthly;
              const days = adBillingCycle === 'weekly' ? 7 : 30;
              return (
                <View key={ad.code} style={styles.planCard}>
                  <Text style={styles.planName}>{ad.title}</Text>
                  <Text style={styles.limitTag}>{ad.tag}</Text>
                  <Text style={styles.adDesc}>{ad.desc}</Text>
                  <TouchableOpacity
                    style={styles.subscribeBtn}
                    onPress={() => handleSubmitOrder('ad_boost', ad.code, `${ad.title} (${days} Days)`, days, price)}
                    disabled={submitting}
                  >
                    <Text style={styles.subscribeBtnTxt}>Book Ad Boost · MYR {price} / {adBillingCycle === 'weekly' ? 'Week' : 'Month'}</Text>
                  </TouchableOpacity>
                </View>
              );
            })}

            <View style={styles.planCard}>
              <Text style={styles.planName}>4. Urgent Job Lead Direct Push</Text>
              <Text style={styles.limitTag}>Pro Subscribers Only · Per Lead Push</Text>
              <Text style={styles.adDesc}>Pin your provider card at the top when a buyer posts a new job in your covered districts.</Text>
              <TouchableOpacity
                style={styles.subscribeBtn}
                onPress={() => handleSubmitOrder('ad_boost', 'urgent_lead', 'Urgent Job Lead Direct Push', 7, settings.ad_urgent_lead_myr)}
                disabled={submitting}
              >
                <Text style={styles.subscribeBtnTxt}>Buy Lead Push · MYR {settings.ad_urgent_lead_myr}</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {myRequests.length > 0 && (
          <View style={{ marginTop: 20 }}>
            <Text style={styles.historyTitle}>My Subscription & Ad Requests ({myRequests.length})</Text>
            {myRequests.map((r) => (
              <View key={r.id} style={styles.reqCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.reqLabel}>{r.item_label}</Text>
                  <Text style={styles.reqMeta}>MYR {Number(r.amount_myr).toFixed(2)} · {new Date(r.created_at).toLocaleDateString('en-GB')}</Text>
                </View>
                <View style={[styles.statusBadge, r.status === 'approved' ? styles.stApproved : r.status === 'rejected' ? styles.stRejected : styles.stPending]}>
                  <Text style={styles.stTxt}>{r.status.toUpperCase()}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        <View style={{ height: 140 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, backgroundColor: '#FFF', borderBottomWidth: 1, borderColor: '#E2E8F0' },
  backTxt: { fontSize: 15, fontWeight: '800', color: '#64748B' },
  headerTitle: { fontSize: 16, fontWeight: '900', color: '#1E293B' },
  tabRow: { flexDirection: 'row', backgroundColor: '#FFF', borderBottomWidth: 1, borderColor: '#E2E8F0' },
  tabBtn: { flex: 1, paddingVertical: 14, alignItems: 'center', borderBottomWidth: 3, borderColor: 'transparent' },
  tabBtnActive: { borderColor: '#FDCB02' },
  tabTxt: { fontSize: 13, fontWeight: '700', color: '#64748B' },
  tabTxtActive: { color: '#1E1E1E', fontWeight: '900' },
  scroll: { padding: 20 },
  banner: { padding: 14, borderRadius: 10, borderWidth: 1, marginBottom: 16 },
  bannerOk: { backgroundColor: '#ECFDF5', borderColor: '#10B981' },
  bannerErr: { backgroundColor: '#FFF1F2', borderColor: '#F43F5E' },
  bannerTxt: { fontSize: 13, fontWeight: '700', lineHeight: 19 },
  inlineActionBtn: { marginTop: 10, backgroundColor: '#FDCB02', paddingVertical: 9, paddingHorizontal: 14, borderRadius: 8, alignSelf: 'flex-start' },
  inlineActionTxt: { fontSize: 12, fontWeight: '900', color: '#1E1E1E' },
  earlyBirdCard: { backgroundColor: '#FEFCE8', borderWidth: 1.5, borderColor: '#FDCB02', borderRadius: 14, padding: 16, marginBottom: 16 },
  earlyBirdTitle: { fontSize: 14, fontWeight: '900', color: '#1E1E1E' },
  slotBadge: { backgroundColor: '#1E1E1E', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  slotBadgeTxt: { fontSize: 10, fontWeight: '900', color: '#FDCB02' },
  earlyBirdDesc: { fontSize: 12, color: '#475569', lineHeight: 18, marginBottom: 12 },
  earlyBirdBtn: { backgroundColor: '#FDCB02', paddingVertical: 12, borderRadius: 8, alignItems: 'center', borderWidth: 1, borderColor: '#1E1E1E' },
  earlyBirdBtnTxt: { color: '#1E1E1E', fontSize: 12, fontWeight: '900' },
  planCard: { backgroundColor: '#FFF', borderRadius: 14, padding: 18, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 14 },
  planCardHighlight: { borderColor: '#FDCB02', borderWidth: 2 },
  planCardDark: { backgroundColor: '#1E1E1E', borderColor: '#FDCB02', borderWidth: 1.5 },
  planHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  planName: { fontSize: 16, fontWeight: '900', color: '#1E293B' },
  planPrice: { fontSize: 20, fontWeight: '900', color: '#15803D' },
  planBullet: { fontSize: 12, color: '#334155', marginBottom: 6, lineHeight: 18, fontWeight: '600' },
  planBulletMuted: { fontSize: 12, color: '#94A3B8', marginBottom: 6 },
  subscribeBtn: { backgroundColor: '#FDCB02', paddingVertical: 13, borderRadius: 8, alignItems: 'center', marginTop: 12 },
  subscribeBtnTxt: { fontSize: 13, fontWeight: '900', color: '#1E1E1E' },
  cycleToggle: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  cycleBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: '#E2E8F0', alignItems: 'center' },
  cycleBtnActive: { backgroundColor: '#1E1E1E' },
  cycleTxt: { fontSize: 12, fontWeight: '800', color: '#475569' },
  cycleTxtActive: { color: '#FDCB02' },
  limitTag: { fontSize: 11, fontWeight: '800', color: '#D97706', marginTop: 4, marginBottom: 6 },
  adDesc: { fontSize: 12, color: '#475569', lineHeight: 18 },
  historyTitle: { fontSize: 13, fontWeight: '900', color: '#64748B', textTransform: 'uppercase', marginBottom: 10 },
  reqCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', padding: 14, borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 8 },
  reqLabel: { fontSize: 13, fontWeight: '800', color: '#1E293B' },
  reqMeta: { fontSize: 11, color: '#64748B', marginTop: 2 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  stApproved: { backgroundColor: '#DCFCE7' },
  stRejected: { backgroundColor: '#FFE4E6' },
  stPending: { backgroundColor: '#FEF9C3' },
  stTxt: { fontSize: 10, fontWeight: '900', color: '#1E1E1E' }
});