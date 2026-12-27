// components/profile/ProfileViews.tsx
// Profile & Settings sub-views + RoleSegmentedToggle + CustomCheckbox
// Safe for Web, iOS (App Store), and Android (Google Play).

import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import {
    ActivityIndicator,
    Animated,
    Image,
    Keyboard,
    Platform,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { FONT_SANS, ThemeToggleButton } from '../../theme';
import { BILLING_TABS, MOCK_INVOICES, triggerPDFDownload } from './accountHelpers';
import { PillButton } from './ProfileUI';

export const CustomCheckbox = ({ value, onValueChange }: any) => (
  <TouchableOpacity
    activeOpacity={0.7}
    onPress={() => onValueChange(!value)}
    style={[styles.customCheckbox, value && styles.customCheckboxChecked]}
    accessibilityRole="checkbox"
    accessibilityState={{ checked: !!value }}
  >
    {value ? <Text style={styles.customCheckmark}>✓</Text> : null}
  </TouchableOpacity>
);

// Left-Right Segmented Pill Toggle for Buyer / Provider (CSS transition on Web, native spring on iOS/Android)
export function RoleSegmentedToggle({
  role,
  onSelectRole,
  isDark,
  isCompactPhone,
  isWide,
}: {
  role: 'buyer' | 'seller';
  onSelectRole: (next: 'buyer' | 'seller') => void;
  isDark: boolean;
  isCompactPhone: boolean;
  isWide: boolean;
}) {
  const segWidth = isCompactPhone ? 58 : isWide ? 72 : 64;
  const thumbHeight = isCompactPhone ? 24 : isWide ? 28 : 26;
  const innerPad = 2;
  const borderW = 1;
  const trackWidth = segWidth * 2 + innerPad * 2 + borderW * 2;
  const trackHeight = thumbHeight + innerPad * 2 + borderW * 2;
  const fontSize = isCompactPhone ? 10 : isWide ? 11.5 : 11;
  const isSeller = role === 'seller';

  const slideAnim = useRef(new Animated.Value(isSeller ? segWidth : 0)).current;

  useEffect(() => {
    if (Platform.OS === 'web') return;
    Animated.spring(slideAnim, {
      toValue: isSeller ? segWidth : 0,
      bounciness: 3,
      speed: 20,
      useNativeDriver: true,
    }).start();
  }, [isSeller, segWidth, slideAnim]);

  const trackBg = isDark ? '#1E1E22' : '#ECECEF';
  const trackBorder = isDark ? '#3A3A40' : '#D4D4D8';
  const inactiveText = isDark ? '#A1A1AA' : '#62646A';
  const thumbBg = '#FDCB02';
  const activeText = '#18181B';

  const thumbBaseStyle = {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    width: segWidth,
    height: thumbHeight,
    borderRadius: thumbHeight / 2,
    backgroundColor: thumbBg,
    zIndex: 0,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: isDark ? 0.35 : 0.14,
        shadowRadius: 3,
      },
      android: { elevation: 2 },
      default: {},
    }),
  };

  return (
    <View
      style={[
        styles.roleToggleTrack,
        {
          width: trackWidth,
          height: trackHeight,
          borderRadius: trackHeight / 2,
          borderWidth: borderW,
          backgroundColor: trackBg,
          borderColor: trackBorder,
        },
        Platform.OS === 'web'
          ? ({
              boxShadow: isDark
                ? 'inset 0 1px 3px rgba(0,0,0,0.45)'
                : 'inset 0 1px 2px rgba(0,0,0,0.08)',
            } as any)
          : null,
      ]}
    >
      <View style={[styles.roleToggleInner, { margin: innerPad }]}>
        {Platform.OS === 'web' ? (
          <View
            style={[
              thumbBaseStyle,
              {
                transform: [{ translateX: isSeller ? segWidth : 0 }],
                transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                pointerEvents: 'none',
              } as any,
            ]}
          />
        ) : (
          <Animated.View
            pointerEvents="none"
            style={[thumbBaseStyle, { transform: [{ translateX: slideAnim }] }]}
          />
        )}

        <TouchableOpacity
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Switch to Buyer"
          accessibilityState={{ selected: !isSeller }}
          onPress={() => onSelectRole('buyer')}
          style={[
            styles.roleToggleOption,
            { width: segWidth, height: thumbHeight },
            Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
          ]}
        >
          <Text
            style={[
              styles.roleToggleTxt,
              { fontSize, color: !isSeller ? activeText : inactiveText },
              !isSeller && styles.roleToggleTxtActive,
            ]}
            numberOfLines={1}
          >
            Buyer
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Switch to Provider"
          accessibilityState={{ selected: isSeller }}
          onPress={() => onSelectRole('seller')}
          style={[
            styles.roleToggleOption,
            { width: segWidth, height: thumbHeight },
            Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
          ]}
        >
          <Text
            style={[
              styles.roleToggleTxt,
              { fontSize, color: isSeller ? activeText : inactiveText },
              isSeller && styles.roleToggleTxtActive,
            ]}
            numberOfLines={1}
          >
            Provider
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// Redesigned Fiverr-style Buyer Profile Editor
export const BuyerProfileView = (props: any) => {
  const {
    avatarUrl,
    uploadingAvatar,
    handlePickBuyerAvatar,
    buyerName,
    setBuyerName,
    buyerLangs,
    setShowBuyerLangDropdown,
    buyerCountry,
    setShowBuyerCountryDropdown,
    isSavingBuyerProfile,
    handleSaveBuyerProfile,
    setActiveView,
    colors,
    isDark,
  } = props;
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#62646A';
  const hairline = isDark ? colors.border : '#E4E5E7';
  const cardBg = isDark ? colors.surface : '#FFFFFF';

  return (
    <ScrollView
      style={styles.flexScroll}
      contentContainerStyle={styles.scrollSettings}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity
        activeOpacity={0.7}
        style={[
          styles.innerBackBtn,
          { borderBottomColor: hairline },
          Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
        ]}
        onPress={() => setActiveView('menu')}
      >
        <Text style={[styles.innerBackTxt, { color: primaryText }]}>← Back to Profile</Text>
      </TouchableOpacity>

      <View style={{ maxWidth: 680 }}>
        <Text style={[styles.acctMainTitle, { color: primaryText }]}>Edit Profile</Text>
        <Text style={[styles.acctSubtext, { color: secondaryText, marginBottom: 22 }]}>
          Update your photo and public details shown to service providers.
        </Text>

        <View style={[styles.fiverrCard, { backgroundColor: cardBg, borderColor: hairline }]}>
          <View style={styles.buyerAvatarRow}>
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={uploadingAvatar}
              onPress={handlePickBuyerAvatar}
              style={[
                styles.buyerAvatarCircle,
                { backgroundColor: colors.brandSoft, borderColor: colors.brand },
                Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
              ]}
            >
              {uploadingAvatar ? (
                <ActivityIndicator size="small" color="#18181B" />
              ) : avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={styles.buyerAvatarImg} />
              ) : (
                <Text style={{ fontSize: 30 }}>📷</Text>
              )}
            </TouchableOpacity>

            <View style={{ flex: 1 }}>
              <PillButton
                title={uploadingAvatar ? 'Uploading...' : avatarUrl ? 'Change photo' : 'Upload photo'}
                variant="outline"
                size="sm"
                loading={uploadingAvatar}
                isDark={isDark}
                onPress={handlePickBuyerAvatar}
                style={{ alignSelf: 'flex-start' }}
              />
              <Text style={[styles.buyerAvatarHint, { color: secondaryText }]}>
                JPG or PNG · Max 5 MB. Cropped to 1:1 automatically.
              </Text>
            </View>
          </View>

          <View style={styles.formRow}>
            <Text style={[styles.formLabel, { color: primaryText }]}>Display Name</Text>
            <TextInput
              style={[
                styles.formInput,
                {
                  backgroundColor: isDark ? colors.bg : '#FFFFFF',
                  borderColor: colors.borderStrong,
                  color: primaryText,
                },
              ]}
              value={buyerName}
              onChangeText={setBuyerName}
              placeholder="What should we call you?"
              placeholderTextColor="#95979D"
            />
          </View>

          <View style={styles.formRow}>
            <Text style={[styles.formLabel, { color: primaryText }]}>Spoken Languages</Text>
            <TouchableOpacity
              style={[
                styles.formInput,
                styles.dropdownInput,
                { backgroundColor: isDark ? colors.bg : '#FFFFFF', borderColor: colors.borderStrong },
              ]}
              onPress={() => setShowBuyerLangDropdown(true)}
            >
              <Text style={{ color: buyerLangs ? primaryText : '#95979D', fontSize: 14, fontFamily: FONT_SANS }}>
                {buyerLangs || 'Select a language'}
              </Text>
              <Text style={{ color: '#95979D', fontSize: 11 }}>▼</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.formRow, { marginBottom: 24 }]}>
            <Text style={[styles.formLabel, { color: primaryText }]}>Country</Text>
            <TouchableOpacity
              style={[
                styles.formInput,
                styles.dropdownInput,
                { backgroundColor: isDark ? colors.bg : '#FFFFFF', borderColor: colors.borderStrong },
              ]}
              onPress={() => setShowBuyerCountryDropdown(true)}
            >
              <Text style={{ color: buyerCountry ? primaryText : '#95979D', fontSize: 14, fontFamily: FONT_SANS }}>
                {buyerCountry || 'Select a country'}
              </Text>
              <Text style={{ color: '#95979D', fontSize: 11 }}>▼</Text>
            </TouchableOpacity>
          </View>

          <View style={{ flexDirection: 'row', gap: 12 }}>
            <PillButton
              title="Save Changes"
              variant="brand"
              loading={isSavingBuyerProfile}
              isDark={isDark}
              onPress={handleSaveBuyerProfile}
            />
            <PillButton
              title="Cancel"
              variant="ghost"
              isDark={isDark}
              onPress={() => setActiveView('menu')}
            />
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

export const BillingPaymentsView = (props: any) => {
  const {
    subInvoices,
    displayName,
    showCustomAlert,
    setActiveView,
    navigateToView,
    billingTab,
    setBillingTab,
    billingSearch,
    setBillingSearch,
    selectedInvoices,
    setSelectedInvoices,
    billingFilterDate,
    billingFilterDoc,
    billingFilterCurrency,
    setFilterModal,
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
    setIsSavingBillInfo,
    metrics,
    savedPaymentMethods,
    setAddPaymentModalVisible,
    isSubscribed,
    planTierLabel,
    planPriceText,
    daysRemaining,
    expiresDateText,
    cancellingSub,
    setCancelSubModalVisible,
    colors,
    isDark,
  } = props;

  const hairline = isDark ? colors.border : '#E4E5E7';
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#62646A';
  const allInvoices = [...subInvoices, ...MOCK_INVOICES];

  const handleDownloadSelectedPDF = () => {
    if (selectedInvoices.length === 0) return;
    if (Platform.OS !== 'web') {
      showCustomAlert('Web Feature', 'PDF invoice download is currently supported on the web app.');
      return;
    }
    const firstInvoice = allInvoices.find((i) => i.id === selectedInvoices[0]);
    if (firstInvoice) {
      triggerPDFDownload(`Invoice_${firstInvoice.id}.pdf`, firstInvoice, displayName);
      showCustomAlert('PDF Downloaded', 'Successfully generated PDF.', true);
      setSelectedInvoices([]);
    }
  };

  const handleDownloadSinglePDF = (id: string) => {
    if (Platform.OS !== 'web') {
      showCustomAlert('Web Feature', 'PDF invoice download is currently supported on the web app.');
      return;
    }
    const inv = allInvoices.find((i) => i.id === id);
    if (inv) {
      triggerPDFDownload(`Invoice_${id}.pdf`, inv, displayName);
      showCustomAlert('PDF Downloaded', `Invoice ${id} generated.`, true);
    }
  };

  const handleSelectAllInvoices = () => {
    if (selectedInvoices.length === filteredInvoices.length) setSelectedInvoices([]);
    else setSelectedInvoices(filteredInvoices.map((inv) => inv.id));
  };

  const handleSelectInvoice = (id: string) => {
    if (selectedInvoices.includes(id)) {
      setSelectedInvoices(selectedInvoices.filter((i: string) => i !== id));
    } else {
      setSelectedInvoices([...selectedInvoices, id]);
    }
  };

  const filteredInvoices = allInvoices.filter((inv) => {
    const q = billingSearch.toLowerCase();
    const matchSearch =
      !q ||
      inv.id.toLowerCase().includes(q) ||
      inv.order.toLowerCase().includes(q) ||
      String(inv.service || '').toLowerCase().includes(q);
    const matchDoc =
      billingFilterDoc === 'Document' ||
      billingFilterDoc === 'All Documents' ||
      inv.type.toLowerCase().includes(billingFilterDoc.toLowerCase());
    const matchCurrency =
      billingFilterCurrency === 'Currency' ||
      billingFilterCurrency === 'All Currencies' ||
      inv.currency === billingFilterCurrency;
    let matchDate = true;
    if (billingFilterDate === 'Dec 2026') matchDate = inv.date.includes('/12/2026');
    return matchSearch && matchDoc && matchCurrency && matchDate;
  });

  return (
    <ScrollView
      style={styles.flexScroll}
      contentContainerStyle={styles.scrollSettings}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity
        style={[styles.billingBackBtn, { borderBottomColor: hairline }]}
        onPress={() => setActiveView('menu')}
      >
        <Text style={[styles.billingBackTxt, { color: primaryText }]}>← Back to Profile</Text>
      </TouchableOpacity>
      <Text style={[styles.billingMainTitle, { color: primaryText }]}>Billing and payments</Text>

      <View style={[styles.billingTabsWrapper, { borderBottomColor: hairline }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.billingTabsContainer}>
          {BILLING_TABS.map((tab: string) => (
            <TouchableOpacity
              key={tab}
              style={[styles.billingTab, billingTab === tab && styles.billingTabActive]}
              onPress={() => setBillingTab(tab)}
            >
              <Text
                style={[
                  styles.billingTabTxt,
                  billingTab === tab && { color: primaryText, fontWeight: '600' },
                ]}
              >
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {billingTab === 'Billing history' && (
        <View style={styles.billingContent}>
          <View style={styles.billingFiltersRow}>
            <View style={styles.billingDropdownGrp}>
              <TouchableOpacity
                style={[
                  styles.billingFilterBtn,
                  billingFilterDate !== 'Date range' && { borderColor: '#222325' },
                ]}
                onPress={() => setFilterModal({ visible: true, type: 'Date range' })}
              >
                <Text style={styles.billingFilterBtnTxt}>{billingFilterDate} ⌄</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.billingFilterBtn,
                  billingFilterDoc !== 'Document' && { borderColor: '#222325' },
                ]}
                onPress={() => setFilterModal({ visible: true, type: 'Document' })}
              >
                <Text style={styles.billingFilterBtnTxt}>{billingFilterDoc} ⌄</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.billingSearchBox}>
              <Text style={styles.billingSearchIcon}>🔍</Text>
              <TextInput
                style={styles.billingSearchInput}
                placeholder="Search by invoice, plan or order"
                placeholderTextColor="#94A3B8"
                value={billingSearch}
                onChangeText={setBillingSearch}
              />
            </View>
          </View>

          <View style={styles.billingResultsRow}>
            <Text style={[styles.billingResultsTxt, { color: secondaryText }]}>
              Showing results 1-{filteredInvoices.length} of {filteredInvoices.length}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 15 }}>
              {selectedInvoices.length > 0 && (
                <>
                  <Text style={{ fontSize: 13, color: secondaryText, fontWeight: '600' }}>
                    Selected ({selectedInvoices.length})
                  </Text>
                  <TouchableOpacity style={styles.billingDownloadBtn} onPress={handleDownloadSelectedPDF}>
                    <Text style={{ color: '#E11D48', marginRight: 6, fontWeight: '700' }}>📄</Text>
                    <Text style={[styles.billingDownloadTxt, { color: primaryText }]}>
                      Download selected
                    </Text>
                  </TouchableOpacity>
                </>
              )}
              <TouchableOpacity
                style={styles.billingDownloadBtn}
                onPress={() => showCustomAlert('Export', 'CSV Export triggered.', true)}
              >
                <Text style={{ color: primaryText, marginRight: 6, fontWeight: '700' }}>📄</Text>
                <Text style={[styles.billingDownloadTxt, { color: primaryText }]}>Download report</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={{ width: '100%', marginBottom: 20 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={true} style={styles.tableScroll}>
              <View style={styles.tableContainer}>
                <View style={styles.tableHeader}>
                  <View style={[styles.tableColCheck, { alignItems: 'center' }]}>
                    <CustomCheckbox
                      value={
                        selectedInvoices.length === filteredInvoices.length &&
                        filteredInvoices.length > 0
                      }
                      onValueChange={handleSelectAllInvoices}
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
                {filteredInvoices.map((inv: any) => {
                  const isSelected = selectedInvoices.includes(inv.id);
                  const totalVal = inv.isSubscriptionInvoice
                    ? parseFloat(inv.total).toFixed(2)
                    : (parseFloat(inv.total) + 15.0).toFixed(2);
                  return (
                    <View key={inv.id} style={[styles.tableRow, isSelected && styles.tableRowSelected]}>
                      <View style={[styles.tableColCheck, { alignItems: 'center' }]}>
                        <CustomCheckbox
                          value={isSelected}
                          onValueChange={() => handleSelectInvoice(inv.id)}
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
                      <Text style={[styles.tableColTxtBold, { width: 80 }]}>{totalVal}</Text>
                      <TouchableOpacity
                        style={{ width: 60, alignItems: 'center' }}
                        onPress={() => handleDownloadSinglePDF(inv.id)}
                      >
                        <Text style={{ fontSize: 16, color: '#64748B' }}>↓</Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        </View>
      )}

      {billingTab === 'Billing info' && (
        <View style={styles.billingContent}>
          <View style={{ maxWidth: 600 }}>
            {[
              { label: 'Full name', val: billName, set: setBillName, ph: 'Enter your full name' },
              { label: 'Company name', val: billCompany, set: setBillCompany, ph: 'Optional' },
            ].map((f) => (
              <View key={f.label} style={styles.formRow}>
                <Text style={[styles.formLabel, { color: primaryText }]}>{f.label}</Text>
                <TextInput
                  style={[
                    styles.formInput,
                    { backgroundColor: colors.surface, borderColor: colors.borderStrong, color: primaryText },
                  ]}
                  value={f.val}
                  onChangeText={f.set}
                  placeholder={f.ph}
                  placeholderTextColor="#95979D"
                />
              </View>
            ))}

            <View style={styles.formRow}>
              <Text style={[styles.formLabel, { color: primaryText }]}>Country</Text>
              <TouchableOpacity
                style={[
                  styles.formInput,
                  styles.dropdownInput,
                  { backgroundColor: colors.surface, borderColor: colors.borderStrong },
                ]}
                onPress={() => setShowCountryDropdown(true)}
              >
                <Text style={{ color: billCountry ? primaryText : '#95979D', fontSize: 14 }}>
                  {billCountry || 'Select a country'}
                </Text>
                <Text style={{ color: '#95979D', fontSize: 12 }}>▼</Text>
              </TouchableOpacity>
            </View>

            {[
              { label: 'State/Region', val: billState, set: setBillState, ph: 'e.g. Johor / Selangor' },
              { label: 'Address', val: billAddress, set: setBillAddress, ph: 'Street or POB' },
              { label: 'City', val: billCity, set: setBillCity, ph: 'e.g. Johor Bahru' },
              { label: 'Postal code', val: billZip, set: setBillZip, ph: 'Enter postal code' },
              { label: 'Tax ID / SSM / ACRA No.', val: billTax, set: setBillTax, ph: 'Optional' },
            ].map((f) => (
              <View key={f.label} style={styles.formRow}>
                <Text style={[styles.formLabel, { color: primaryText }]}>{f.label}</Text>
                <TextInput
                  style={[
                    styles.formInput,
                    { backgroundColor: colors.surface, borderColor: colors.borderStrong, color: primaryText },
                  ]}
                  value={f.val}
                  onChangeText={f.set}
                  placeholder={f.ph}
                  placeholderTextColor="#95979D"
                />
              </View>
            ))}

            <View style={{ marginTop: 12 }}>
              <Text style={[styles.formLabel, { fontSize: 15, color: primaryText }]}>Invoices</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 24 }}>
                <CustomCheckbox value={billEmailInvoices} onValueChange={setBillEmailInvoices} />
                <Text style={{ fontSize: 13, color: secondaryText, marginLeft: 10 }}>
                  I want to get invoices via email as well.
                </Text>
              </View>
            </View>

            <PillButton
              title="Save Changes"
              variant="brand"
              loading={isSavingBillInfo}
              isDark={isDark}
              onPress={() => {
                setIsSavingBillInfo(true);
                setTimeout(() => {
                  setIsSavingBillInfo(false);
                  showCustomAlert('Success', 'Billing info updated', true);
                }, 600);
              }}
            />
          </View>
        </View>
      )}

      {billingTab === 'Balances' && (
        <View style={styles.billingContent}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 25 }}>
            <View style={{ flex: 1, minWidth: 300 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: primaryText, marginBottom: 15 }}>
                5minute Balance
              </Text>
              <View style={[styles.balanceCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                  <Text style={styles.balanceLabel}>Earnings ⓘ</Text>
                  <TouchableOpacity onPress={() => navigateToView('seller_earnings')}>
                    <Text style={styles.balanceLink}>Your Earnings Page</Text>
                  </TouchableOpacity>
                </View>
                <Text style={[styles.balanceAmt, { color: primaryText }]}>
                  MYR {metrics?.available?.toFixed(2) || '0.00'}
                </Text>
                <Text style={[styles.balanceDesc, { marginBottom: 30 }]}>
                  Available for withdrawal or purchases.
                </Text>
                <View style={[styles.secDivider, { marginVertical: 25, backgroundColor: hairline }]} />
                <Text style={[styles.balanceLabel, { marginBottom: 12 }]}>From canceled orders ⓘ</Text>
                <Text style={[styles.balanceAmt, { fontSize: 24, marginBottom: 10, color: primaryText }]}>
                  MYR 0.00
                </Text>
              </View>
            </View>

            <View style={{ flex: 1, minWidth: 300 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: primaryText, marginBottom: 15 }}>
                5minute Credits
              </Text>
              <View style={[styles.balanceCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.balanceLabel, { marginBottom: 20 }]}>Credits ⓘ</Text>
                <Text style={[styles.balanceAmt, { color: primaryText }]}>MYR 0.00</Text>
                <Text style={[styles.balanceDesc, { marginBottom: 30 }]}>Use for purchases.</Text>
                <View style={[styles.secDivider, { marginVertical: 25, backgroundColor: hairline }]} />
                <Text style={{ fontSize: 18, fontWeight: '700', color: primaryText, marginBottom: 12 }}>
                  Like to earn some credits?
                </Text>
                <Text style={[styles.balanceDesc, { marginBottom: 20 }]}>
                  Refer people you know and everyone benefits!
                </Text>
                <PillButton
                  title="Earn 5minute Credits"
                  variant="brand"
                  isDark={isDark}
                  onPress={() =>
                    showCustomAlert('Referral', 'Share your 5minute link via WhatsApp to earn credits!')
                  }
                />
              </View>
            </View>
          </View>
        </View>
      )}

      {billingTab === 'Payment methods' && (
        <View style={styles.billingContent}>
          {savedPaymentMethods.map((pm: any, idx: number) => (
            <View
              key={idx}
              style={[styles.savedPaymentRow, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <Text style={styles.savedPaymentIcon}>{pm.type === 'card' ? '💳' : '🅿️'}</Text>
              <Text style={[styles.savedPaymentTitle, { color: primaryText }]}>
                {pm.type === 'card' ? 'Credit or debit card' : 'PayPal'}
              </Text>
              <Text style={styles.savedPaymentStatus}>● Connected</Text>
            </View>
          ))}
          <TouchableOpacity
            style={[styles.addPaymentCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => setAddPaymentModalVisible(true)}
          >
            <Text style={[styles.addPaymentPlus, { color: primaryText }]}>+</Text>
            <Text style={[styles.addPaymentTxt, { color: primaryText }]}>Add a payment method</Text>
          </TouchableOpacity>
        </View>
      )}

      {billingTab === 'Ongoing payments' && (
        <View style={styles.billingContent}>
          <View style={[styles.ongoingTableWrapper, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ScrollView horizontal showsHorizontalScrollIndicator={true}>
              <View style={{ minWidth: 820 }}>
                <View style={styles.ongoingTableHeader}>
                  <Text style={[styles.tableColHeader, { flex: 2 }]}>Service</Text>
                  <Text style={[styles.tableColHeader, { flex: 1 }]}>Status</Text>
                  <Text style={[styles.tableColHeader, { flex: 1 }]}>Price</Text>
                  <Text style={[styles.tableColHeader, { flex: 1.2 }]}>Days Remaining</Text>
                  <Text style={[styles.tableColHeader, { flex: 1.1 }]}>Expires On</Text>
                  <Text style={[styles.tableColHeader, { flex: 1.2, textAlign: 'right' }]}>
                    Subscription
                  </Text>
                </View>

                {isSubscribed ? (
                  <View style={styles.ongoingSubRow}>
                    <View style={{ flex: 2, paddingRight: 10 }}>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: '#222325' }}>
                        👑 5minute {planTierLabel}
                      </Text>
                      <Text style={{ fontSize: 12, color: '#62646A', marginTop: 2 }}>
                        WhatsApp Direct, Past Work Gallery &amp; License Verification
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={[styles.subStateBadge, { backgroundColor: '#DCFCE7', alignSelf: 'flex-start' }]}>
                        <Text style={[styles.subStateBadgeTxt, { color: '#15803D' }]}>ACTIVE</Text>
                      </View>
                    </View>
                    <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: '#222325' }}>
                      {planPriceText}
                    </Text>
                    <Text style={{ flex: 1.2, fontSize: 13, fontWeight: '700', color: '#15803D' }}>
                      {daysRemaining} days left
                    </Text>
                    <Text style={{ flex: 1.1, fontSize: 13, color: '#62646A' }}>{expiresDateText}</Text>
                    <View style={{ flex: 1.2, alignItems: 'flex-end' }}>
                      <PillButton
                        title="Cancel Subscribe"
                        variant="danger"
                        size="sm"
                        loading={cancellingSub}
                        onPress={() => setCancelSubModalVisible(true)}
                      />
                    </View>
                  </View>
                ) : (
                  <View style={styles.ongoingEmptyState}>
                    <Text style={[styles.ongoingEmptyTitle, { color: primaryText }]}>
                      You don&apos;t have any ongoing payments (Free Plan)
                    </Text>
                    <PillButton
                      title="Subscribe in Pro Subscription →"
                      variant="brand"
                      isDark={isDark}
                      onPress={() => router.push('/upgrade-pro')}
                      style={{ marginTop: 8 }}
                    />
                  </View>
                )}
              </View>
            </ScrollView>
          </View>
        </View>
      )}
    </ScrollView>
  );
};

export const AccountSettingsView = ({ setActiveView, colors, isDark, setThemeMode }: any) => {
  const hairline = isDark ? colors.border : '#E4E5E7';
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#62646A';
  const cardBg = isDark ? colors.surface : '#FFFFFF';

  return (
    <ScrollView
      style={styles.flexScroll}
      contentContainerStyle={styles.scrollSettings}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity
        style={[styles.innerBackBtn, { borderBottomColor: hairline }]}
        onPress={() => setActiveView('menu')}
      >
        <Text style={[styles.innerBackTxt, { color: primaryText }]}>← Back to Profile</Text>
      </TouchableOpacity>
      <View style={styles.acctHeaderBlock}>
        <Text style={[styles.acctMainTitle, { color: primaryText }]}>Account Settings</Text>
        <Text style={[styles.acctSubtext, { color: secondaryText }]}>
          Manage your appearance, personal information, security, and notifications.
        </Text>
      </View>

      <View
        style={[
          styles.acctCard,
          { backgroundColor: cardBg, borderColor: isDark ? colors.brandBorder : hairline },
        ]}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ fontSize: 22 }}>{isDark ? '🌙' : '☀️'}</Text>
            <Text style={[styles.acctCardTitle, { color: primaryText, marginBottom: 0 }]}>
              Appearance (Light / Dark Mode)
            </Text>
          </View>
          <ThemeToggleButton compact />
        </View>
        <Text style={[styles.acctCardDesc, { color: secondaryText, marginBottom: 14 }]}>
          Choose how 5minute looks across all screens. Changes apply immediately everywhere.
        </Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <PillButton
            title="☀️ Light Mode"
            variant={!isDark ? 'brand' : 'outline'}
            size="sm"
            isDark={isDark}
            onPress={() => setThemeMode('light')}
            style={{ flex: 1 }}
          />
          <PillButton
            title="🌙 Dark Mode"
            variant={isDark ? 'brand' : 'outline'}
            size="sm"
            isDark={isDark}
            onPress={() => setThemeMode('dark')}
            style={{ flex: 1 }}
          />
        </View>
      </View>

      <View style={styles.acctGrid}>
        <TouchableOpacity
          style={[styles.acctCard, { backgroundColor: cardBg, borderColor: hairline }]}
          onPress={() => setActiveView('personal_info')}
        >
          <Text style={styles.acctCardIcon}>👤</Text>
          <Text style={[styles.acctCardTitle, { color: primaryText }]}>Personal info</Text>
          <Text style={[styles.acctCardDesc, { color: secondaryText }]}>
            Provide personal details and how we can reach you.
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.acctCard, { backgroundColor: cardBg, borderColor: hairline }]}
          onPress={() => setActiveView('account_security')}
        >
          <Text style={styles.acctCardIcon}>🔒</Text>
          <Text style={[styles.acctCardTitle, { color: primaryText }]}>Account security</Text>
          <Text style={[styles.acctCardDesc, { color: secondaryText }]}>
            Manage your password, login methods, and account status.
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.acctCard, { backgroundColor: cardBg, borderColor: hairline }]}
          onPress={() => setActiveView('notifications')}
        >
          <Text style={styles.acctCardIcon}>🔔</Text>
          <Text style={[styles.acctCardTitle, { color: primaryText }]}>Notifications</Text>
          <Text style={[styles.acctCardDesc, { color: secondaryText }]}>
            Decide how you&apos;d like to stay updated on your 5minute activity.
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

export const PersonalInfoView = ({ setActiveView, profile, user, openEditModal, colors, isDark }: any) => {
  const hairline = isDark ? colors.border : '#E4E5E7';
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#62646A';
  const cardBg = isDark ? colors.surface : '#FFFFFF';

  return (
    <ScrollView
      style={styles.flexScroll}
      contentContainerStyle={styles.scrollSettings}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity
        style={[styles.innerBackBtn, { borderBottomColor: hairline }]}
        onPress={() => setActiveView('account_settings')}
      >
        <Text style={[styles.innerBackTxt, { color: primaryText }]}>← Back to Account Settings</Text>
      </TouchableOpacity>
      <Text style={[styles.acctMainTitle, { color: primaryText }]}>Personal info</Text>
      <View style={styles.piContainer}>
        <View style={styles.piList}>
          {[
            { label: 'Full name', value: profile?.full_name || '', field: 'name' as const },
            { label: 'Display name', value: profile?.display_name || '', field: 'name' as const },
            { label: 'Email address', value: user?.email || '', field: 'email' as const },
            { label: 'Visibility', value: profile?.visibility || 'Online', field: 'visibility' as const },
          ].map((item) => (
            <View key={item.label} style={[styles.piRow, { borderBottomColor: hairline }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.piLabel, { color: primaryText }]}>{item.label}</Text>
                <Text style={[styles.piValue, { color: secondaryText }]}>{item.value || 'Not set'}</Text>
              </View>
              <PillButton
                title={item.field === 'visibility' ? 'Change' : 'Edit'}
                variant="ghost"
                size="sm"
                isDark={isDark}
                onPress={() => openEditModal(item.field, item.value)}
              />
            </View>
          ))}
        </View>
        <View style={[styles.piInfoCard, { backgroundColor: cardBg, borderColor: hairline }]}>
          <View style={styles.piInfoIconBox}>
            <Text style={styles.piInfoIcon}>🛡️</Text>
          </View>
          <Text style={[styles.piInfoTitle, { color: primaryText }]}>Which details can be edited?</Text>
          <Text style={[styles.piInfoDesc, { color: secondaryText }]}>
            Contact info and display names can be edited. Personal identities require verification.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

export const AccountSecurityView = (props: any) => {
  const {
    setActiveView,
    currentPassword,
    setCurrentPassword,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    showCurrentPassword,
    setShowCurrentPassword,
    showNewPassword,
    setShowNewPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    isUpdatingPassword,
    handleChangePassword,
    tfaEnabled,
    setTfaEnabled,
    isDeactivated,
    setStatusModalVisible,
    colors,
    isDark,
  } = props;
  const hairline = isDark ? colors.border : '#E4E5E7';
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#62646A';
  const cardBg = isDark ? colors.surface : '#FFFFFF';

  return (
    <ScrollView
      style={styles.flexScroll}
      contentContainerStyle={styles.scrollSettings}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity
        style={[styles.innerBackBtn, { borderBottomColor: hairline }]}
        onPress={() => setActiveView('account_settings')}
      >
        <Text style={[styles.innerBackTxt, { color: primaryText }]}>← Back to Account Settings</Text>
      </TouchableOpacity>
      <Text style={[styles.acctMainTitle, { color: primaryText }]}>Account security</Text>
      <View style={styles.secContainer}>
        <View style={[styles.secBlock, { borderBottomWidth: 1, borderColor: hairline }]}>
          <Text style={styles.secSectionTitle}>PASSWORD</Text>
          {[
            { label: 'Current password', val: currentPassword, set: setCurrentPassword, show: showCurrentPassword, setShow: setShowCurrentPassword },
            { label: 'New password', val: newPassword, set: setNewPassword, show: showNewPassword, setShow: setShowNewPassword },
            { label: 'Confirm password', val: confirmPassword, set: setConfirmPassword, show: showConfirmPassword, setShow: setShowConfirmPassword },
          ].map((pw, idx) => (
            <View
              key={pw.label}
              style={[styles.formRow, idx === 0 && { marginTop: 20 }, { flexDirection: 'row', alignItems: 'center' }]}
            >
              <Text style={[styles.secLabel, { color: primaryText }]}>{pw.label}</Text>
              <View style={[styles.secInputWrapper, { backgroundColor: cardBg, borderColor: colors.borderStrong }]}>
                <TextInput
                  style={[styles.secInputInner, { color: primaryText }]}
                  value={pw.val}
                  onChangeText={pw.set}
                  secureTextEntry={!pw.show}
                />
                <TouchableOpacity style={styles.eyeBtn} onPress={() => pw.setShow(!pw.show)}>
                  <Text>{pw.show ? '🙈' : '👁️'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
          <Text style={styles.secHint}>
            At least 8 characters long, must contain uppercase, lowercase and a number.
          </Text>
          <View style={{ alignItems: 'flex-end', marginTop: 15 }}>
            <PillButton
              title="Change password"
              variant="brand"
              size="sm"
              loading={isUpdatingPassword}
              isDark={isDark}
              onPress={handleChangePassword}
            />
          </View>
        </View>

        <View style={[styles.secBlock, { borderBottomWidth: 1, borderColor: hairline }]}>
          <Text style={styles.secSectionTitle}>ACCOUNT ACCESS</Text>
          <View style={[styles.secRowTextBtn, { marginTop: 20 }]}>
            <Text style={[styles.secLabel, { color: primaryText }]}>Two-factor authentication</Text>
            <Text style={[styles.secDescText, { color: secondaryText }]}>
              Adds an extra layer of security to your 5minute account.
            </Text>
            <Switch
              value={tfaEnabled}
              onValueChange={setTfaEnabled}
              trackColor={{ false: '#E4E5E7', true: '#FDCB02' }}
              thumbColor={'#18181B'}
            />
          </View>
        </View>

        <View style={[styles.secBlock, { borderBottomWidth: 0 }]}>
          <Text style={styles.secSectionTitle}>ACCOUNT STATUS</Text>
          <View style={[styles.secRowTextBtn, { marginTop: 20, alignItems: 'flex-start' }]}>
            <Text style={[styles.secLabel, { color: primaryText }]}>Visibility &amp; status</Text>
            <View style={{ flex: 1, marginRight: 20 }}>
              <View
                style={[
                  styles.statusTagLocalReadOnly,
                  {
                    alignSelf: 'flex-start',
                    marginBottom: 6,
                    paddingVertical: 4,
                    backgroundColor: isDeactivated ? '#FFE4E6' : '#FEF9C3',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusTagTxtLocalReadOnly,
                    { fontSize: 10, color: isDeactivated ? '#E11D48' : '#854D0E' },
                  ]}
                >
                  {isDeactivated ? 'ACCOUNT DEACTIVATED' : 'ACCOUNT ACTIVE'}
                </Text>
              </View>
              <Text style={[styles.secDescText, { color: secondaryText }]}>
                {isDeactivated
                  ? 'Your services are hidden and you cannot accept new orders.'
                  : 'Your profile and services are public. Toggle below to change.'}
              </Text>
            </View>
            <PillButton
              title={isDeactivated ? 'Reactivate' : 'Deactivate'}
              variant={isDeactivated ? 'outline' : 'danger'}
              size="sm"
              isDark={isDark}
              onPress={() => setStatusModalVisible(true)}
            />
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

export const NotificationsView = ({
  setActiveView,
  notifPrefs,
  setNotifPrefs,
  isSavingNotifs,
  setIsSavingNotifs,
  showCustomAlert,
  colors,
  isDark,
}: any) => {
  const hairline = isDark ? colors.border : '#E4E5E7';
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#62646A';

  const handleSaveNotifs = () => {
    Keyboard.dismiss();
    setIsSavingNotifs(true);
    setTimeout(() => {
      setIsSavingNotifs(false);
      showCustomAlert('Success', 'Preferences updated.', true);
    }, 600);
  };

  return (
    <ScrollView
      style={styles.flexScroll}
      contentContainerStyle={styles.scrollSettings}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity
        style={[styles.innerBackBtn, { borderBottomColor: hairline }]}
        onPress={() => setActiveView('account_settings')}
      >
        <Text style={[styles.innerBackTxt, { color: primaryText }]}>← Back to Account Settings</Text>
      </TouchableOpacity>
      <Text style={[styles.acctMainTitle, { color: primaryText }]}>Notifications</Text>
      <Text style={[styles.notifSubDesc, { color: secondaryText }]}>
        Choose how you receive updates. Preferences are synced across your devices.
      </Text>
      <View style={[styles.notifHeaderRow, { borderColor: colors.borderStrong }]}>
        <Text style={[styles.notifHeaderTxt, styles.notifLabelCol, { color: primaryText }]}>TYPE</Text>
        <Text style={[styles.notifHeaderTxt, styles.notifCheckCol, { color: primaryText }]}>EMAIL</Text>
        <Text style={[styles.notifHeaderTxt, styles.notifCheckCol, { color: primaryText }]}>PUSH</Text>
      </View>
      {[
        { key: 'inbox', label: 'New inbox messages' },
        { key: 'order_msg', label: 'Order messages' },
        { key: 'order_upd', label: 'Order updates' },
        { key: 'rating', label: 'Order ratings' },
        { key: 'buyer', label: 'Job leads (if provider)' },
        { key: 'gig', label: 'Service performance (if provider)' },
      ].map((item) => (
        <View key={item.key} style={[styles.notifRow, { borderColor: hairline }]}>
          <View style={styles.notifLabelCol}>
            <Text style={[styles.notifLabelTxt, { color: primaryText }]}>{item.label}</Text>
          </View>
          <View style={styles.notifCheckCol}>
            <CustomCheckbox
              value={notifPrefs[`${item.key}_email`]}
              onValueChange={(v: boolean) => setNotifPrefs({ ...notifPrefs, [`${item.key}_email`]: v })}
            />
          </View>
          <View style={styles.notifCheckCol}>
            <CustomCheckbox
              value={notifPrefs[`${item.key}_push`]}
              onValueChange={(v: boolean) => setNotifPrefs({ ...notifPrefs, [`${item.key}_push`]: v })}
            />
          </View>
        </View>
      ))}
      <View style={[styles.notifRealtimeRow, { borderColor: hairline }]}>
        <View style={{ flex: 1, marginRight: 20 }}>
          <Text style={[styles.notifLabelTxt, { color: primaryText }]}>Real-time updates</Text>
          <Text style={{ fontSize: 12, color: secondaryText, marginTop: 4 }}>
            Enable sound and dynamic visual alerts in app.
          </Text>
        </View>
        <Switch
          value={notifPrefs.realtime}
          onValueChange={(v) => setNotifPrefs({ ...notifPrefs, realtime: v, sound: v })}
          trackColor={{ false: '#E4E5E7', true: '#FDCB02' }}
          thumbColor={'#18181B'}
        />
      </View>
      <PillButton
        title="Save preferences"
        variant="brand"
        loading={isSavingNotifs}
        isDark={isDark}
        onPress={handleSaveNotifs}
        style={{ marginTop: 18, alignSelf: 'flex-start' }}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  flexScroll: { flex: 1, width: '100%' },
  scrollSettings: { flexGrow: 1, paddingBottom: 130 },
  innerBackBtn: { paddingVertical: 14, marginBottom: 18, borderBottomWidth: 1, borderColor: '#EFEFEF' },
  innerBackTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600', color: '#18181B' },

  customCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#DADBDD',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFF',
  },
  customCheckboxChecked: { backgroundColor: '#FDCB02', borderColor: '#FDCB02' },
  customCheckmark: { color: '#18181B', fontSize: 12, fontWeight: '700' },

  roleToggleTrack: { overflow: 'hidden', flexShrink: 0 },
  roleToggleInner: { flex: 1, flexDirection: 'row', alignItems: 'center', position: 'relative' },
  roleToggleOption: { justifyContent: 'center', alignItems: 'center', zIndex: 1, flexShrink: 0 },
  roleToggleTxt: { fontFamily: FONT_SANS, fontWeight: '500', letterSpacing: 0.1 },
  roleToggleTxtActive: { fontWeight: '600' },

  fiverrCard: { borderWidth: 1, borderRadius: 16, padding: 24 },
  buyerAvatarRow: { flexDirection: 'row', alignItems: 'center', gap: 18, marginBottom: 24 },
  buyerAvatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    flexShrink: 0,
  },
  buyerAvatarImg: { width: '100%', height: '100%', resizeMode: 'cover' },
  buyerAvatarHint: { fontFamily: FONT_SANS, fontSize: 12, marginTop: 8 },

  formRow: { marginBottom: 18 },
  formLabel: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600', color: '#18181B', marginBottom: 8 },
  formInput: {
    fontFamily: FONT_SANS,
    borderWidth: 1,
    borderColor: '#DADBDD',
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: '#18181B',
    backgroundColor: '#FFF',
  },
  dropdownInput: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },

  acctMainTitle: {
    fontFamily: FONT_SANS,
    fontSize: 24,
    fontWeight: '600',
    letterSpacing: -0.5,
    color: '#18181B',
    marginBottom: 4,
  },
  acctHeaderBlock: { marginBottom: 20 },
  acctSubtext: { fontFamily: FONT_SANS, fontSize: 14, color: '#62646A', lineHeight: 20 },
  acctGrid: { marginTop: 10 },
  acctCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E4E5E7',
    marginBottom: 14,
  },
  acctCardIcon: { fontSize: 22, marginBottom: 10 },
  acctCardTitle: { fontFamily: FONT_SANS, fontSize: 16, fontWeight: '600', color: '#18181B', marginBottom: 5 },
  acctCardDesc: { fontFamily: FONT_SANS, fontSize: 14, color: '#62646A', lineHeight: 20 },

  piContainer: { flexDirection: 'column', marginTop: 10 },
  piList: { width: '100%' },
  piRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFEF',
    paddingVertical: 16,
  },
  piLabel: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '600', color: '#18181B', marginBottom: 4 },
  piValue: { fontFamily: FONT_SANS, fontSize: 14, color: '#62646A' },
  piInfoCard: {
    backgroundColor: '#F7F7F7',
    padding: 20,
    borderRadius: 14,
    marginTop: 24,
    borderWidth: 1,
    borderColor: '#E4E5E7',
  },
  piInfoIconBox: { marginBottom: 10 },
  piInfoIcon: { fontSize: 22 },
  piInfoTitle: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '600', color: '#18181B', marginBottom: 6 },
  piInfoDesc: { fontFamily: FONT_SANS, fontSize: 14, color: '#62646A', lineHeight: 20 },

  secSectionTitle: { fontFamily: FONT_SANS, fontSize: 11, fontWeight: '600', color: '#62646A', marginBottom: 15, letterSpacing: 0.5 },
  secContainer: { marginTop: 10 },
  secBlock: { paddingVertical: 24 },
  secDivider: { height: 1, backgroundColor: '#EFEFEF' },
  secLabel: { fontFamily: FONT_SANS, flex: 1, fontSize: 14, fontWeight: '500', color: '#18181B' },
  secInputWrapper: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DADBDD',
    borderRadius: 10,
    backgroundColor: '#FFF',
  },
  secInputInner: {
    fontFamily: FONT_SANS,
    flex: 1,
    padding: 10,
    fontSize: 14,
    color: '#18181B',
    ...Platform.select({ web: { outlineStyle: 'none' as any }, default: {} }),
  },
  eyeBtn: { paddingHorizontal: 12, paddingVertical: 8 },
  secHint: { fontFamily: FONT_SANS, fontSize: 12, color: '#95979D', marginTop: 8, lineHeight: 16 },
  secRowTextBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  secDescText: { fontFamily: FONT_SANS, flex: 1, fontSize: 13.5, color: '#62646A', lineHeight: 20, marginRight: 20 },
  statusTagLocalReadOnly: { paddingHorizontal: 8, borderRadius: 4 },
  statusTagTxtLocalReadOnly: { fontWeight: '700' },

  notifSubDesc: { fontFamily: FONT_SANS, fontSize: 14, color: '#62646A', lineHeight: 20, marginBottom: 20 },
  notifHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: '#DADBDD',
    paddingBottom: 14,
    marginBottom: 4,
  },
  notifHeaderTxt: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '600', color: '#18181B', letterSpacing: 0.4 },
  notifRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: '#EFEFEF',
    paddingVertical: 16,
  },
  notifLabelCol: { flex: 3 },
  notifLabelTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500', color: '#18181B' },
  notifCheckCol: { flex: 1, alignItems: 'center' },
  notifRealtimeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: '#EFEFEF',
    paddingVertical: 16,
  },

  billingBackBtn: { paddingVertical: 15, marginBottom: 15, borderBottomWidth: 1 },
  billingBackTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600', color: '#18181B' },
  billingMainTitle: {
    fontFamily: FONT_SANS,
    fontSize: 28,
    fontWeight: '600',
    letterSpacing: -0.7,
    color: '#18181B',
    marginBottom: 20,
  },
  billingTabsWrapper: { borderBottomWidth: 1, borderBottomColor: '#EFEFEF', marginBottom: 24 },
  billingTabsContainer: { flexDirection: 'row' },
  billingTab: { paddingVertical: 14, marginRight: 28, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  billingTabActive: { borderBottomColor: '#FDCB02' },
  billingTabTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500', color: '#95979D' },
  billingContent: { width: '100%' },
  billingFiltersRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    flexWrap: 'wrap',
    gap: 15,
  },
  billingDropdownGrp: { flexDirection: 'row', gap: 12 },
  billingFilterBtn: {
    borderWidth: 1,
    borderColor: '#E4E5E7',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: '#FFF',
  },
  billingFilterBtnTxt: { fontFamily: FONT_SANS, fontSize: 13, fontWeight: '600', color: '#18181B' },
  billingSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E4E5E7',
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: '#FFF',
    minWidth: 240,
  },
  billingSearchIcon: { fontSize: 14, marginRight: 8 },
  billingSearchInput: {
    fontFamily: FONT_SANS,
    flex: 1,
    paddingVertical: 9,
    fontSize: 13,
    color: '#18181B',
    ...Platform.select({ web: { outlineStyle: 'none' as any }, default: {} }),
  },
  billingResultsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  billingResultsTxt: { fontFamily: FONT_SANS, fontSize: 13, color: '#62646A' },
  billingDownloadBtn: { flexDirection: 'row', alignItems: 'center' },
  billingDownloadTxt: { fontFamily: FONT_SANS, fontSize: 13, fontWeight: '600', color: '#18181B' },
  tableScroll: { backgroundColor: '#FFF' },
  tableContainer: { minWidth: 1000, flexDirection: 'column' },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 14,
    paddingHorizontal: 15,
    backgroundColor: '#FAFAFA',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#E4E5E7',
  },
  tableColHeader: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '600', color: '#18181B' },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 18,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFEF',
    alignItems: 'center',
  },
  tableRowSelected: { backgroundColor: '#FEFCE8' },
  tableColCheck: { width: 50 },
  tableColTxt: { fontFamily: FONT_SANS, fontSize: 13, color: '#62646A' },
  tableColTxtSub: { fontFamily: FONT_SANS, fontSize: 11, color: '#95979D', marginTop: 4 },
  tableColTxtBold: { fontFamily: FONT_SANS, fontSize: 13, fontWeight: '600', color: '#18181B' },
  tableLinkTxt: { fontFamily: FONT_SANS, fontSize: 13, color: '#62646A', textDecorationLine: 'underline', fontWeight: '500' },

  balanceCard: { backgroundColor: '#FFF', borderRadius: 12, borderWidth: 1, borderColor: '#E4E5E7', padding: 24, minHeight: 200 },
  balanceLabel: { fontFamily: FONT_SANS, fontSize: 13, fontWeight: '500', color: '#62646A', marginBottom: 10 },
  balanceAmt: { fontFamily: FONT_SANS, fontSize: 28, fontWeight: '600', color: '#18181B', marginBottom: 5 },
  balanceDesc: { fontFamily: FONT_SANS, fontSize: 13, color: '#62646A' },
  balanceLink: { fontFamily: FONT_SANS, fontSize: 13, color: '#2563EB', fontWeight: '600' },
  savedPaymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderWidth: 1,
    borderColor: '#E4E5E7',
    borderRadius: 12,
    marginBottom: 10,
    maxWidth: 600,
  },
  savedPaymentIcon: { fontSize: 20, marginRight: 12 },
  savedPaymentTitle: { fontFamily: FONT_SANS, flex: 1, fontSize: 14, fontWeight: '500', color: '#18181B' },
  savedPaymentStatus: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '600', color: '#15803D' },
  addPaymentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    borderWidth: 1,
    borderColor: '#E4E5E7',
    borderRadius: 12,
    backgroundColor: '#FFF',
    maxWidth: 600,
  },
  addPaymentPlus: { fontSize: 20, color: '#18181B', fontWeight: '600', marginRight: 14, marginTop: -2 },
  addPaymentTxt: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '500', color: '#18181B' },
  ongoingTableWrapper: { borderWidth: 1, borderColor: '#E4E5E7', borderRadius: 12, backgroundColor: '#FFF', overflow: 'hidden' },
  ongoingTableHeader: {
    flexDirection: 'row',
    paddingVertical: 14,
    paddingHorizontal: 20,
    backgroundColor: '#FAFAFA',
    borderBottomWidth: 1,
    borderBottomColor: '#E4E5E7',
  },
  ongoingSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFEF',
    backgroundColor: '#FFFDF5',
  },
  subStateBadge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  subStateBadgeTxt: { fontFamily: FONT_SANS, fontSize: 10, fontWeight: '700', letterSpacing: 0.4 },
  ongoingEmptyState: { paddingVertical: 70, alignItems: 'center', justifyContent: 'center' },
  ongoingEmptyTitle: { fontFamily: FONT_SANS, fontSize: 17, fontWeight: '600', color: '#18181B', marginBottom: 12 },
});