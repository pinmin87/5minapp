// components/profile/BillingPayments.tsx (Subscription Status + Days Remaining Countdown + Paid Subscription Invoices + Cancel Subscribe)
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../../lib/supabase';

const PROFILE_CACHE_KEY = '5min_provider_profile_cache_v5';
const ADS_CACHE_KEY = '5min_cache_active_ads_v1';

const CustomCheckboxLocal = ({
  value,
  onValueChange,
  styles,
}: {
  value: boolean;
  onValueChange: (val: boolean) => void;
  styles: any;
}) => (
  <TouchableOpacity
    activeOpacity={0.7}
    onPress={() => onValueChange(!value)}
    style={[styles.customCheckbox, value && styles.customCheckboxChecked]}
  >
    {value && <Text style={styles.customCheckmark}>✓</Text>}
  </TouchableOpacity>
);

export default function BillingPayments(props: any) {
  const {
    billingTab,
    setBillingTab,
    billingSearch,
    setBillingSearch,
    billingFilterDate,
    billingFilterDoc,
    billingFilterCurrency,
    setFilterModal,
    filteredInvoices,
    selectedInvoices,
    handleSelectAllInvoices,
    handleSelectInvoice,
    handleDownloadSelectedPDF,
    handleDownloadReport,
    handleDownloadSinglePDF,
    billName,
    setBillName,
    billCompany,
    setBillCompany,
    billCountry,
    setShowCountryDropdown,
    billState,
    setBillState,
    billAddress,
    setBillAddress,
    billCity,
    setBillCity,
    billZip,
    setBillZip,
    billTax,
    setBillTax,
    billEmailInvoices,
    setBillEmailInvoices,
    isSavingBillInfo,
    handleSaveBillingInfo,
    metrics,
    savedPaymentMethods,
    setAddPaymentModalVisible,
    setActiveView,
    showCustomAlert,
    BILLING_TABS,
    styles,
  } = props;

  const [userId, setUserId] = useState<string | null>(null);
  const [subProfile, setSubProfile] = useState<any>(null);
  const [subInvoices, setSubInvoices] = useState<any[]>([]);
  const [loadingSub, setLoadingSub] = useState(true);
  const [cancellingSub, setCancellingSub] = useState(false);
  const [cancelModalVisible, setCancelModalVisible] = useState(false);

  const loadSubscriptionAndInvoices = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        setLoadingSub(false);
        return;
      }
      const uid = session.user.id;
      setUserId(uid);

      const [profRes, subOrdersRes] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, is_subscribed, subscription_plan, subscription_expires_at, created_at')
          .eq('id', uid)
          .maybeSingle(),
        supabase
          .from('orders')
          .select('*')
          .eq('buyer_id', uid)
          .eq('seller_id', uid)
          .order('created_at', { ascending: false }),
      ]);

      if (profRes.data) {
        setSubProfile(profRes.data);
      }

      // Combine local subscription receipts + DB subscription orders
      let localList: any[] = [];
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        try {
          const raw = window.localStorage.getItem(`5min_sub_invoices_${uid}`);
          if (raw) localList = JSON.parse(raw);
        } catch {}
      }

      const dbSubRows = (subOrdersRes.data || []).map((row: any) => {
        const noteStr = String(row.notes || '');
        const parts = noteStr.split('|').map((s: string) => s.trim());
        const dObj = row.created_at ? new Date(row.created_at) : new Date();
        return {
          id: parts[0] || `INV-PRO-${String(row.id).slice(0, 6).toUpperCase()}`,
          date: dObj.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }),
          type: 'Subscription Receipt',
          service: parts[1] || '5minute Pro Plan Subscription',
          order: `SUB-${String(row.id).slice(0, 6).toUpperCase()}`,
          currency: 'MYR',
          total: Number(row.total_price || 49).toFixed(2),
          isSubscriptionInvoice: true,
        };
      });

      const mergedMap = new Map<string, any>();
      [...localList, ...dbSubRows].forEach((inv) => {
        if (inv && inv.id && !mergedMap.has(inv.id)) {
          mergedMap.set(inv.id, inv);
        }
      });
      setSubInvoices(Array.from(mergedMap.values()));
    } catch (err) {
      console.error('Billing subscription load error:', err);
    } finally {
      setLoadingSub(false);
    }
  }, []);

  useEffect(() => {
    loadSubscriptionAndInvoices();
  }, [loadSubscriptionAndInvoices]);

  const handleConfirmCancelSubscription = async () => {
    if (!userId) return;
    setCancelModalVisible(false);
    setCancellingSub(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          is_subscribed: false,
          license_verified: false,
          subscription_plan: 'free',
          subscription_expires_at: null,
        })
        .eq('id', userId);

      if (error) {
        const { error: fallbackErr } = await supabase
          .from('profiles')
          .update({
            is_subscribed: false,
            license_verified: false,
          })
          .eq('id', userId);
        if (fallbackErr) throw fallbackErr;
      }

      try {
        await supabase
          .from('active_ads')
          .update({ is_active: false, is_subscribed: false })
          .eq('seller_id', userId);
      } catch {}

      const g = global as any;
      if (g.CatDoesStore) {
        delete g.CatDoesStore[PROFILE_CACHE_KEY];
        delete g.CatDoesStore[ADS_CACHE_KEY];
      }
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        try {
          window.localStorage.removeItem(PROFILE_CACHE_KEY);
          window.localStorage.removeItem(ADS_CACHE_KEY);
        } catch {}
      }

      setSubProfile((prev: any) => ({
        ...(prev || {}),
        is_subscribed: false,
        subscription_plan: 'free',
        subscription_expires_at: null,
      }));

      showCustomAlert?.(
        'Subscription Cancelled',
        'Your Pro subscription has been cancelled and your account has reverted to the Free Plan.'
      );
    } catch (err: any) {
      showCustomAlert?.('Error', `Failed to cancel subscription: ${err.message}`);
    } finally {
      setCancellingSub(false);
    }
  };

  // Calculate Subscription Status & Days Remaining
  const isSubscribed = !!subProfile?.is_subscribed;
  const planTier = subProfile?.subscription_plan === 'yearly' ? 'Yearly Pro' : 'Monthly Pro';
  const planPriceLabel = subProfile?.subscription_plan === 'yearly' ? 'MYR 468.00 / yr' : 'MYR 49.00 / mo';

  let daysRemaining = 0;
  let expiryDateFormatted = '';
  if (isSubscribed) {
    if (subProfile?.subscription_expires_at) {
      const expTime = new Date(subProfile.subscription_expires_at).getTime();
      const diffMs = expTime - Date.now();
      daysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
      expiryDateFormatted = new Date(expTime).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } else {
      daysRemaining = 30;
      expiryDateFormatted = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString(
        'en-GB',
        { day: '2-digit', month: 'short', year: 'numeric' }
      );
    }
  }

  // Merge subscription invoices with regular order invoices for Billing History
  const combinedInvoices = [
    ...subInvoices.filter((inv) => {
      if (!billingSearch?.trim()) return true;
      const q = billingSearch.toLowerCase();
      return (
        String(inv.id).toLowerCase().includes(q) ||
        String(inv.service).toLowerCase().includes(q) ||
        String(inv.order).toLowerCase().includes(q)
      );
    }),
    ...(filteredInvoices || []),
  ];

  return (
    <ScrollView
      style={styles.flexScroll}
      contentContainerStyle={styles.scrollSettings}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity style={styles.billingBackBtn} onPress={() => setActiveView('menu')}>
        <Text style={styles.billingBackTxt}>← Back to Menu</Text>
      </TouchableOpacity>
      <Text style={styles.billingMainTitle}>Billing and payments</Text>

      {/* SUBSCRIPTION STATUS & DAYS REMAINING SUMMARY CARD */}
      {!loadingSub && (
        <View style={[subStyles.subStatusCard, isSubscribed && subStyles.subStatusCardPro]}>
          <View style={subStyles.subStatusTop}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <Text style={subStyles.subCardTitle}>
                  {isSubscribed ? `👑 5minute ${planTier}` : 'Free Plan'}
                </Text>
                <View style={[subStyles.statusPill, isSubscribed ? subStyles.pillActive : subStyles.pillFree]}>
                  <Text style={[subStyles.statusPillTxt, isSubscribed ? subStyles.pillActiveTxt : subStyles.pillFreeTxt]}>
                    {isSubscribed ? 'ACTIVE' : 'FREE TIER'}
                  </Text>
                </View>
              </View>

              {isSubscribed ? (
                <Text style={subStyles.daysRemainingTxt}>
                  ⏳ <Text style={{ fontWeight: '800', color: '#18181B' }}>{daysRemaining} days remaining</Text> · Valid until {expiryDateFormatted}
                </Text>
              ) : (
                <Text style={subStyles.daysRemainingTxt}>
                  In-app chat & packages enabled. Subscribe in Pro Plans & Ads Boost to unlock WhatsApp Direct & Past Work gallery.
                </Text>
              )}
            </View>

            {isSubscribed ? (
              <TouchableOpacity
                activeOpacity={0.85}
                disabled={cancellingSub}
                style={subStyles.cancelSubBtn}
                onPress={() => setCancelModalVisible(true)}
              >
                {cancellingSub ? (
                  <ActivityIndicator size="small" color="#E11D48" />
                ) : (
                  <Text style={subStyles.cancelSubBtnTxt}>Cancel Subscribe</Text>
                )}
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                activeOpacity={0.85}
                style={subStyles.upgradeProBtn}
                onPress={() => router.push('/upgrade-pro')}
              >
                <Text style={subStyles.upgradeProBtnTxt}>Upgrade Pro →</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      <View style={styles.billingTabsWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.billingTabsContainer}>
          {BILLING_TABS.map((tab: string) => (
            <TouchableOpacity
              key={tab}
              style={[styles.billingTab, billingTab === tab && styles.billingTabActive]}
              onPress={() => setBillingTab(tab)}
            >
              <Text style={[styles.billingTabTxt, billingTab === tab && styles.billingTabTxtActive]}>
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {billingTab === 'Billing history' && (
        <View style={styles.billingContent}>
          <Text style={styles.billingSubTitle}>Billing history</Text>
          <View style={styles.billingFiltersRow}>
            <View style={styles.billingDropdownGrp}>
              <TouchableOpacity
                style={[styles.billingFilterBtn, billingFilterDate !== 'Date range' && { borderColor: '#1E293B' }]}
                onPress={() => setFilterModal({ visible: true, type: 'Date range' })}
              >
                <Text style={styles.billingFilterBtnTxt}>{billingFilterDate} ⌄</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.billingFilterBtn, billingFilterDoc !== 'Document' && { borderColor: '#1E293B' }]}
                onPress={() => setFilterModal({ visible: true, type: 'Document' })}
              >
                <Text style={styles.billingFilterBtnTxt}>{billingFilterDoc} ⌄</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.billingFilterBtn, billingFilterCurrency !== 'Currency' && { borderColor: '#1E293B' }]}
                onPress={() => setFilterModal({ visible: true, type: 'Currency' })}
              >
                <Text style={styles.billingFilterBtnTxt}>{billingFilterCurrency} ⌄</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.billingSearchBox}>
              <Text style={styles.billingSearchIcon}>🔍</Text>
              <TextInput
                style={styles.billingSearchInput}
                placeholder="Search by invoice or order number"
                placeholderTextColor="#94A3B8"
                value={billingSearch}
                onChangeText={setBillingSearch}
              />
            </View>
          </View>
          <View style={styles.billingResultsRow}>
            <Text style={styles.billingResultsTxt}>
              Showing results 1-{combinedInvoices.length} of {combinedInvoices.length}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 15 }}>
              {selectedInvoices.length > 0 && (
                <>
                  <Text style={{ fontSize: 13, color: '#64748B', fontWeight: '600' }}>
                    Selected ({selectedInvoices.length})
                  </Text>
                  <TouchableOpacity style={styles.billingDownloadBtn} onPress={handleDownloadSelectedPDF}>
                    <Text style={{ color: '#E11D48', marginRight: 6, fontWeight: '800' }}>📄</Text>
                    <Text style={[styles.billingDownloadTxt, { color: '#1E293B' }]}>Download selected</Text>
                  </TouchableOpacity>
                </>
              )}
              <TouchableOpacity style={styles.billingDownloadBtn} onPress={handleDownloadReport}>
                <Text style={{ color: '#10B981', marginRight: 6, fontWeight: '800' }}>📄</Text>
                <Text style={styles.billingDownloadTxt}>Download report</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={{ width: '100%', marginBottom: 20 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={true} style={styles.tableScroll}>
              <View style={styles.tableContainer}>
                <View style={styles.tableHeader}>
                  <View style={[styles.tableColCheck, { alignItems: 'center' }]}>
                    <CustomCheckboxLocal
                      value={selectedInvoices.length === combinedInvoices.length && combinedInvoices.length > 0}
                      onValueChange={handleSelectAllInvoices}
                      styles={styles}
                    />
                  </View>
                  <Text style={[styles.tableColHeader, { width: 100 }]}>Date</Text>
                  <Text style={[styles.tableColHeader, { width: 180 }]}>Document</Text>
                  <Text style={[styles.tableColHeader, { width: 250 }]}>Service</Text>
                  <Text style={[styles.tableColHeader, { width: 150 }]}>Order</Text>
                  <Text style={[styles.tableColHeader, { width: 80 }]}>Currency</Text>
                  <Text style={[styles.tableColHeader, { width: 80 }]}>Total</Text>
                  <Text style={[styles.tableColHeader, { width: 60, textAlign: 'center' }]}>PDF</Text>
                </View>
                {combinedInvoices.map((inv: any) => {
                  const isSelected = selectedInvoices.includes(inv.id);
                  const formattedTotal = inv.isSubscriptionInvoice
                    ? parseFloat(inv.total).toFixed(2)
                    : (parseFloat(inv.total) + 48.43).toFixed(2);
                  return (
                    <View key={inv.id} style={[styles.tableRow, isSelected && styles.tableRowSelected]}>
                      <View style={[styles.tableColCheck, { alignItems: 'center' }]}>
                        <CustomCheckboxLocal
                          value={isSelected}
                          onValueChange={() => handleSelectInvoice(inv.id)}
                          styles={styles}
                        />
                      </View>
                      <Text style={[styles.tableColTxt, { width: 100 }]}>{inv.date}</Text>
                      <View style={{ width: 180 }}>
                        <Text style={styles.tableColTxt}>{inv.type}</Text>
                        <Text style={styles.tableColTxtSub}>{inv.id}</Text>
                      </View>
                      <Text style={[styles.tableColTxt, { width: 250 }]}>{inv.service}</Text>
                      <TouchableOpacity
                        style={{ width: 150 }}
                        onPress={() => showCustomAlert('Order Link', `Viewing details for ${inv.order}`)}
                      >
                        <Text style={styles.tableLinkTxt}>{inv.order}</Text>
                      </TouchableOpacity>
                      <Text style={[styles.tableColTxtBold, { width: 80 }]}>{inv.currency}</Text>
                      <Text style={[styles.tableColTxtBold, { width: 80 }]}>{formattedTotal}</Text>
                      <TouchableOpacity
                        style={{ width: 60, alignItems: 'center' }}
                        onPress={() => handleDownloadSinglePDF(inv.id)}
                      >
                        <Text style={{ fontSize: 16, color: '#64748B' }}>↓</Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}
                {combinedInvoices.length === 0 && (
                  <View style={{ padding: 40, alignItems: 'center' }}>
                    <Text style={{ color: '#94A3B8', fontSize: 14, fontWeight: '600' }}>
                      No invoices found matching your filters.
                    </Text>
                  </View>
                )}
              </View>
            </ScrollView>
          </View>
          <View style={styles.billingPaginationRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 15 }}>
              <TouchableOpacity style={styles.billingFilterBtn}>
                <Text style={styles.billingFilterBtnTxt}>1 ⌄</Text>
              </TouchableOpacity>
              <Text style={{ color: '#64748B', fontSize: 13 }}>of 1</Text>
              <TouchableOpacity>
                <Text style={{ color: '#CBD5E1', fontSize: 16 }}>〈</Text>
              </TouchableOpacity>
              <TouchableOpacity>
                <Text style={{ color: '#CBD5E1', fontSize: 16 }}>〉</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.billingFilterBtn}>
              <Text style={styles.billingFilterBtnTxt}>20 results/page ⌄</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {billingTab === 'Billing info' && (
        <View style={styles.billingContent}>
          <Text style={styles.billingSubTitle}>Billing information</Text>
          <View style={{ maxWidth: 600 }}>
            <View style={styles.formRow}>
              <Text style={styles.formLabel}>Full name</Text>
              <TextInput
                style={styles.formInput}
                value={billName}
                onChangeText={setBillName}
                placeholder="Enter your full name"
                placeholderTextColor="#94A3B8"
              />
            </View>
            <View style={styles.formRow}>
              <Text style={styles.formLabel}>Company name</Text>
              <TextInput
                style={styles.formInput}
                value={billCompany}
                onChangeText={setBillCompany}
                placeholder="Optional"
                placeholderTextColor="#94A3B8"
              />
            </View>
            <View style={styles.formRow}>
              <Text style={styles.formLabel}>Country</Text>
              <TouchableOpacity
                style={[
                  styles.formInput,
                  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
                ]}
                onPress={() => setShowCountryDropdown(true)}
              >
                <Text style={{ color: billCountry ? '#1E293B' : '#94A3B8', fontSize: 14 }}>
                  {billCountry || 'Select a country'}
                </Text>
                <Text style={{ color: '#94A3B8', fontSize: 12 }}>▼</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.formRow}>
              <Text style={styles.formLabel}>State/Region</Text>
              <TextInput
                style={styles.formInput}
                value={billState}
                onChangeText={setBillState}
                placeholder="Optional"
                placeholderTextColor="#94A3B8"
              />
            </View>
            <View style={styles.formRow}>
              <Text style={styles.formLabel}>Address</Text>
              <TextInput
                style={styles.formInput}
                value={billAddress}
                onChangeText={setBillAddress}
                placeholder="Street or POB"
                placeholderTextColor="#94A3B8"
              />
            </View>
            <View style={styles.formRow}>
              <Text style={styles.formLabel}>City</Text>
              <TextInput
                style={styles.formInput}
                value={billCity}
                onChangeText={setBillCity}
                placeholder="Enter city"
                placeholderTextColor="#94A3B8"
              />
            </View>
            <View style={styles.formRow}>
              <Text style={styles.formLabel}>Postal code</Text>
              <TextInput
                style={styles.formInput}
                value={billZip}
                onChangeText={setBillZip}
                placeholder="Enter postal code"
                placeholderTextColor="#94A3B8"
              />
            </View>
            <View style={styles.formRow}>
              <Text style={styles.formLabel}>Tax ID</Text>
              <TextInput
                style={styles.formInput}
                value={billTax}
                onChangeText={setBillTax}
                placeholder="Optional"
                placeholderTextColor="#94A3B8"
              />
            </View>
            <View style={{ marginTop: 20 }}>
              <Text style={[styles.formLabel, { fontSize: 15 }]}>Invoices</Text>
              <Text style={{ fontSize: 13, color: '#64748B', marginBottom: 15 }}>
                You will find your invoices under the{' '}
                <Text style={{ textDecorationLine: 'underline' }} onPress={() => setBillingTab('Billing history')}>
                  Billing history
                </Text>{' '}
                tab.
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 30 }}>
                <CustomCheckboxLocal
                  value={billEmailInvoices}
                  onValueChange={setBillEmailInvoices}
                  styles={styles}
                />
                <Text style={{ fontSize: 13, color: '#334155', marginLeft: 10 }}>
                  I want to get invoices via email as well.
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.blackBtnCentered}
              onPress={handleSaveBillingInfo}
              disabled={isSavingBillInfo}
            >
              {isSavingBillInfo ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.blackBtnTxt}>Save Changes</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {billingTab === 'Balances' && (
        <View style={styles.billingContent}>
          <Text style={styles.billingSubTitle}>Available balances</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 25 }}>
            <View style={{ flex: 1, minWidth: 320 }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#1E293B', marginBottom: 15 }}>
                5minute Balance
              </Text>
              <View style={styles.balanceCard}>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 20,
                  }}
                >
                  <Text style={styles.balanceLabel}>Earnings ⓘ</Text>
                  <TouchableOpacity onPress={() => setActiveView('seller_earnings')}>
                    <Text style={styles.balanceLink}>Your Earnings Page</Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.balanceAmt}>MYR {metrics?.available?.toFixed(2) || '0.00'}</Text>
                <Text style={[styles.balanceDesc, { marginBottom: 30 }]}>
                  Available for withdrawal or purchases.
                </Text>
                <View style={[styles.secDivider, { marginVertical: 25 }]} />
                <Text style={[styles.balanceLabel, { marginBottom: 12 }]}>From canceled orders ⓘ</Text>
                <Text style={[styles.balanceAmt, { fontSize: 24, marginBottom: 10 }]}>MYR 0.00</Text>
              </View>
            </View>
            <View style={{ flex: 1, minWidth: 320 }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#1E293B', marginBottom: 15 }}>
                5minute Credits
              </Text>
              <View style={styles.balanceCard}>
                <Text style={[styles.balanceLabel, { marginBottom: 20 }]}>Credits ⓘ</Text>
                <Text style={styles.balanceAmt}>MYR 0.00</Text>
                <Text style={[styles.balanceDesc, { marginBottom: 30 }]}>Use for purchases.</Text>
                <View style={[styles.secDivider, { marginVertical: 25 }]} />
                <Text style={{ fontSize: 18, fontWeight: '800', color: '#1E293B', marginBottom: 12 }}>
                  Like to earn some credits?
                </Text>
                <Text style={[styles.balanceDesc, { marginBottom: 20 }]}>
                  Refer people you know and everyone benefits!
                </Text>
                <TouchableOpacity
                  style={styles.blackBtnLeft}
                  onPress={() => showCustomAlert('Referral', 'Refer a friend feature coming soon!')}
                >
                  <Text style={styles.blackBtnTxt}>Earn 5minute Credits</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      )}

      {billingTab === 'Payment methods' && (
        <View style={styles.billingContent}>
          <Text style={styles.billingSubTitle}>Payment methods</Text>
          <Text style={styles.paymentDesc}>
            Easily manage your payments methods through our secure system.
          </Text>
          {savedPaymentMethods.map((pm: any, idx: number) => (
            <View key={idx} style={styles.savedPaymentRow}>
              <Text style={styles.savedPaymentIcon}>{pm.type === 'card' ? '💳' : '🅿️'}</Text>
              <Text style={styles.savedPaymentTitle}>
                {pm.type === 'card' ? 'Credit or debit card' : 'PayPal'}
              </Text>
              <Text style={styles.savedPaymentStatus}>● Connected</Text>
            </View>
          ))}
          <TouchableOpacity style={styles.addPaymentCard} onPress={() => setAddPaymentModalVisible(true)}>
            <Text style={styles.addPaymentPlus}>+</Text>
            <Text style={styles.addPaymentTxt}>Add a payment method</Text>
          </TouchableOpacity>
        </View>
      )}

      {billingTab === 'Ongoing payments' && (
        <View style={styles.billingContent}>
          <Text style={styles.billingSubTitle}>Ongoing payments & active subscriptions</Text>
          <View style={styles.ongoingTableWrapper}>
            <ScrollView horizontal showsHorizontalScrollIndicator={true}>
              <View style={{ minWidth: 820 }}>
                <View style={styles.ongoingTableHeader}>
                  <Text style={[styles.tableColHeader, { flex: 2 }]}>Service</Text>
                  <Text style={[styles.tableColHeader, { flex: 1 }]}>Status</Text>
                  <Text style={[styles.tableColHeader, { flex: 1.1 }]}>Price</Text>
                  <Text style={[styles.tableColHeader, { flex: 1.2 }]}>Days Remaining</Text>
                  <Text style={[styles.tableColHeader, { flex: 1.1 }]}>Expires On</Text>
                  <Text style={[styles.tableColHeader, { flex: 1.2, textAlign: 'right' }]}>Action</Text>
                </View>

                {isSubscribed ? (
                  <View style={subStyles.ongoingActiveRow}>
                    <View style={{ flex: 2, paddingRight: 10 }}>
                      <Text style={{ fontSize: 14, fontWeight: '800', color: '#1E293B' }}>
                        👑 5minute {planTier}
                      </Text>
                      <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                        WhatsApp Direct, Past Work Gallery & License Verification
                      </Text>
                    </View>

                    <View style={{ flex: 1 }}>
                      <View style={[subStyles.statusPill, subStyles.pillActive, { alignSelf: 'flex-start' }]}>
                        <Text style={[subStyles.statusPillTxt, subStyles.pillActiveTxt]}>ACTIVE</Text>
                      </View>
                    </View>

                    <Text style={{ flex: 1.1, fontSize: 13, fontWeight: '700', color: '#1E293B' }}>
                      {planPriceLabel}
                    </Text>

                    <Text style={{ flex: 1.2, fontSize: 13, fontWeight: '800', color: '#15803D' }}>
                      {daysRemaining} days left
                    </Text>

                    <Text style={{ flex: 1.1, fontSize: 13, color: '#475569' }}>
                      {expiryDateFormatted}
                    </Text>

                    <View style={{ flex: 1.2, alignItems: 'flex-end' }}>
                      <TouchableOpacity
                        style={subStyles.cancelSubBtn}
                        onPress={() => setCancelModalVisible(true)}
                      >
                        <Text style={subStyles.cancelSubBtnTxt}>Cancel Subscribe</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <View style={styles.ongoingEmptyState}>
                    <Text style={styles.ongoingEmptyTitle}>
                      You are currently on the Free Plan (No active subscription)
                    </Text>
                    <TouchableOpacity
                      style={[subStyles.upgradeProBtn, { marginTop: 12 }]}
                      onPress={() => router.push('/upgrade-pro')}
                    >
                      <Text style={subStyles.upgradeProBtnTxt}>Subscribe in Pro Plans & Ads Boost →</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </ScrollView>
          </View>
        </View>
      )}

      {/* CANCEL SUBSCRIPTION CONFIRMATION MODAL */}
      <Modal visible={cancelModalVisible} transparent animationType="fade">
        <View style={subStyles.modalOverlay}>
          <View style={subStyles.modalCard}>
            <Text style={subStyles.modalTitle}>Cancel Pro Subscription?</Text>
            <Text style={subStyles.modalDesc}>
              You still have {daysRemaining} days remaining. If you cancel now, your account will revert to the Free Plan immediately:
            </Text>

            <View style={subStyles.impactBox}>
              <Text style={subStyles.impactLine}>
                • WhatsApp Direct button & phone contact will be hidden
              </Text>
              <Text style={subStyles.impactLine}>
                • Past Work Photos & Social/Video links will be hidden
              </Text>
              <Text style={subStyles.impactLine}>
                • Official License Verification badge will be removed
              </Text>
              <Text style={[subStyles.impactLine, { fontWeight: '700', color: '#1E293B' }]}>
                • Your basic profile, Service Packages & In-App Chat remain active
              </Text>
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={subStyles.keepBtn}
                onPress={() => setCancelModalVisible(false)}
              >
                <Text style={subStyles.keepBtnTxt}>Keep Pro Plan</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={subStyles.confirmCancelBtn}
                onPress={handleConfirmCancelSubscription}
              >
                <Text style={subStyles.confirmCancelBtnTxt}>Confirm Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <View style={{ height: 150 }} />
    </ScrollView>
  );
}

const subStyles = StyleSheet.create({
  subStatusCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 18,
    marginBottom: 18,
  },
  subStatusCardPro: {
    borderColor: '#FDCB02',
    borderWidth: 1.5,
    backgroundColor: '#FFFDF5',
  },
  subStatusTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  subCardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#18181B',
  },
  statusPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  pillActive: {
    backgroundColor: '#DCFCE7',
  },
  pillActiveTxt: {
    color: '#15803D',
  },
  pillFree: {
    backgroundColor: '#F1F5F9',
  },
  pillFreeTxt: {
    color: '#475569',
  },
  statusPillTxt: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  daysRemainingTxt: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 19,
  },
  cancelSubBtn: {
    backgroundColor: '#FFF1F2',
    borderColor: '#F43F5E',
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
  },
  cancelSubBtnTxt: {
    color: '#E11D48',
    fontSize: 12,
    fontWeight: '800',
  },
  upgradeProBtn: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  upgradeProBtnTxt: {
    color: '#18181B',
    fontSize: 13,
    fontWeight: '800',
  },
  ongoingActiveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 22,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#18181B',
    marginBottom: 6,
  },
  modalDesc: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 19,
    marginBottom: 14,
  },
  impactBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 6,
    marginBottom: 18,
  },
  impactLine: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 18,
  },
  keepBtn: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  keepBtnTxt: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  confirmCancelBtn: {
    flex: 1,
    backgroundColor: '#E11D48',
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  confirmCancelBtnTxt: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});