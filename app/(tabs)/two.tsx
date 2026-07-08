// app/(tabs)/two.tsx (终极数据闭环版：修复外键联表 Bug，全量找回买家订单，打通双端 Chat 直通车)
import { router, useFocusEffect, useNavigation } from 'expo-router';
import { useEffect, useState, useCallback } from 'react';
import { ActivityIndicator, Image, Modal, SafeAreaView, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View, RefreshControl, Keyboard, Platform, FlatList } from 'react-native';
import { supabase } from '../../lib/supabase';

// =====================================================================
// 1. 全局配置与常量区 (Global Constants)
// =====================================================================
const SERVICE_STATUS_TABS = ['ACTIVE', 'PENDING APPROVAL', 'REQUIRES MODIFICATION', 'DRAFT', 'DENIED', 'PAUSED'];
const BILLING_TABS = ['Billing history', 'Billing info', 'Balances', 'Payment methods', 'Ongoing payments'];
const STANDARD_COUNTRIES = ['Argentina', 'Australia', 'Austria', 'Belgium', 'Brazil', 'Canada', 'Chile', 'China', 'Denmark', 'Egypt', 'Finland', 'France', 'Germany', 'Hong Kong', 'India', 'Indonesia', 'Ireland', 'Israel', 'Italy', 'Japan', 'Malaysia', 'Mexico', 'Netherlands', 'New Zealand', 'Norway', 'Philippines', 'Poland', 'Portugal', 'Saudi Arabia', 'Singapore', 'South Africa', 'South Korea', 'Spain', 'Sweden', 'Switzerland', 'Thailand', 'Turkey', 'United Arab Emirates', 'United Kingdom', 'United States', 'Vietnam'];
const STANDARD_LANGUAGES = ['English', 'Mandarin', 'Malay', 'Tamil', 'Hindi', 'Spanish', 'French', 'German', 'Japanese', 'Korean', 'Arabic', 'Russian'];
const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const MOCK_INVOICES = [
  { id: 'FI23216392526', date: '13/03/2022', type: 'Invoice', service: 'Website Builders & CMS', order: 'FO21282E4F786', currency: 'MYR', total: '880.60' },
  { id: 'FI20716225006', date: '10/03/2022', type: 'Invoice', service: 'Website Builders & CMS', order: 'FO5DDE230FC1', currency: 'MYR', total: '878.49' }
];

// =====================================================================
// 2. 通用工具函数区 (Utility Functions)
// =====================================================================
const checkIsFilled = (val: any) => { if (!val) return false; if (typeof val === 'string') return val.trim() !== '' && val !== '[]' && val !== '{}'; if (Array.isArray(val)) return val.length > 0; if (typeof val === 'object') return Object.keys(val).length > 0; return true; };
const validatePassword = (pw: string) => pw.length >= 8 && /[A-Z]/.test(pw) && /[a-z]/.test(pw) && /[0-9]/.test(pw);
const formatDate = (ds: string) => { if (!ds) return ''; const d = new Date(ds); return `${d.toLocaleDateString('en-GB')} ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`; };
const parseJsonArray = (val: any) => { if (!val) return []; if (Array.isArray(val)) return val; try { return JSON.parse(val); } catch { return []; } };

const generateCalendarGrid = (calDate: Date) => {
  const y = calDate.getFullYear(); const m = calDate.getMonth(); 
  const daysInM = new Date(y, m + 1, 0).getDate(); const firstDay = new Date(y, m, 1).getDay(); 
  const startOff = firstDay === 0 ? 6 : firstDay - 1; let days = []; 
  for(let i=0; i<startOff; i++) days.push({ day: '', current: false }); 
  for(let i=1; i<=daysInM; i++) days.push({ day: i, current: true, dateStr: `${i.toString().padStart(2,'0')}/${(m+1).toString().padStart(2,'0')}/${y}` }); 
  return days; 
};

const triggerPDFDownload = (filename: string, invoice: any, userName: string) => {
  if (Platform.OS === 'web') {
    try {
      const esc = (s: string) => (s||'').toString().replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
      let stream = "BT\n"; const write = (x: number, y: number, text: string, size: number) => { stream += `/F1 ${size} Tf\n1 0 0 1 ${x} ${y} Tm\n(${esc(text)}) Tj\n`; };
      const totalNum = parseFloat(invoice.total) || 0; let fee = 48.43; let base = totalNum > fee ? (totalNum - fee).toFixed(2) : totalNum.toFixed(2); if (totalNum <= fee) fee = 0;
      write(50, 740, `Invoice ${invoice.id}`, 18); write(450, 740, `5minute.`, 22); write(50, 665, userName || `Customer`, 10);
      let y = 600; write(50, y, `Service`, 10); write(300, y, `Quantity`, 10); write(400, y, `Unit price (${invoice.currency})`, 10); write(500, y, `Total (${invoice.currency})`, 10);
      y -= 25; write(50, y, `${invoice.service}`, 10); write(300, y, `1`, 10); write(400, y, `${base}`, 10); write(500, y, `${base}`, 10);
      stream += "ET\n"; const length = new Blob([stream]).size;
      const pdfData = `%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> >>\nendobj\n4 0 obj\n<< /Length ${length} >>\nstream\n${stream}endstream\nendobj\ntrailer\n<< /Root 1 0 R /Size 5 >>\n%%EOF`;
      const blob = new Blob([pdfData], { type: 'application/pdf' }); const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); document.body.removeChild(a);
    } catch(e) {}
  }
};

const g = global as any;
if (!g.CatDoesStore) {
  g.CatDoesStore = {
    role: 'buyer', activeView: 'menu', serviceStatusTab: 'ACTIVE', listeners: [],
    setRole(r: any) { this.role = r; this.listeners.forEach((l: any) => l(r)); },
    subscribe(l: any) { this.listeners.push(l); return () => { this.listeners = this.listeners.filter((x: any) => x !== l); }; }
  };
}

const MenuItem = ({ icon, title, onPress, isLast = false }: any) => (
  <TouchableOpacity activeOpacity={0.6} style={[styles.menuItem, !isLast && styles.menuItemBorder]} onPress={onPress}>
    {icon && <Text style={styles.menuIcon}>{icon}</Text>}
    <Text style={styles.menuTitle}>{title}</Text>
  </TouchableOpacity>
);

const CustomCheckbox = ({ value, onValueChange }: any) => (
  <TouchableOpacity activeOpacity={0.7} onPress={() => onValueChange(!value)} style={[styles.customCheckbox, value && styles.customCheckboxChecked]}>
    {value && <Text style={styles.customCheckmark}>✓</Text>}
  </TouchableOpacity>
);

// =====================================================================
// 3. 买家/卖家核心视图组件 (内部封装)
// =====================================================================
const BuyerProfileLocal = (props: any) => {
  const { buyerName, setBuyerName, buyerLangs, setShowBuyerLangDropdown, buyerCountry, setShowBuyerCountryDropdown, isSavingBuyerProfile, handleSaveBuyerProfile, setActiveView } = props;
  return (
    <ScrollView style={styles.flexScroll} contentContainerStyle={styles.scrollSettings} showsVerticalScrollIndicator={false}>
      <TouchableOpacity style={styles.innerBackBtn} onPress={() => setActiveView('menu')}><Text style={styles.innerBackTxt}>← Back to Menu</Text></TouchableOpacity>
      <Text style={styles.acctMainTitle}>Profile</Text>
      <View style={{maxWidth: 600, marginTop: 10}}>
        <View style={styles.formRow}><Text style={styles.formLabel}>Display Name</Text><TextInput style={styles.formInput} value={buyerName} onChangeText={setBuyerName} placeholder="What should we call you?" placeholderTextColor="#94A3B8" /></View>
        <View style={styles.formRow}><Text style={styles.formLabel}>Spoken Languages</Text><TouchableOpacity style={[styles.formInput, {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}]} onPress={() => setShowBuyerLangDropdown(true)}><Text style={{color: buyerLangs ? '#1E293B' : '#94A3B8', fontSize: 14}}>{buyerLangs || 'Select a language'}</Text><Text style={{color: '#94A3B8', fontSize: 12}}>▼</Text></TouchableOpacity></View>
        <View style={styles.formRow}><Text style={styles.formLabel}>Country</Text><TouchableOpacity style={[styles.formInput, {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}]} onPress={() => setShowBuyerCountryDropdown(true)}><Text style={{color: buyerCountry ? '#1E293B' : '#94A3B8', fontSize: 14}}>{buyerCountry || 'Select a country'}</Text><Text style={{color: '#94A3B8', fontSize: 12}}>▼</Text></TouchableOpacity></View>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 15, marginTop: 10}}><TouchableOpacity style={[styles.blackBtnCentered, {marginTop: 0}]} onPress={handleSaveBuyerProfile} disabled={isSavingBuyerProfile}>{isSavingBuyerProfile ? <ActivityIndicator color="#FFF" /> : <Text style={styles.blackBtnTxt}>Save Profile</Text>}</TouchableOpacity></View>
      </View>
    </ScrollView>
  );
};

const BuyerPurchasesLocal = ({ boughtOrders, setActiveView }: any) => {
  const renderItem = ({ item }: { item: any }) => {
    const imgs = parseJsonArray(item.service?.image_urls);
    return (
      <TouchableOpacity activeOpacity={0.9} style={styles.card} onPress={() => router.push({ pathname: '/order-detail', params: { id: item.id } })}>
        <View style={styles.cardHeader}><Text style={styles.badgeBuyer}>MY PURCHASE</Text><Text style={[styles.statusTxt, item.status === 'completed' ? {color:'#10B981'} : {color:'#F59E0B'}]}>● {(item.status || 'pending').toUpperCase()}</Text></View>
        
        <View style={styles.cardBody}>
          {imgs.length > 0 ? <Image source={{ uri: imgs[0] }} style={styles.serviceImg} /> : <View style={styles.serviceImgPlaceholder} />}
          <View style={styles.serviceInfo}>
            <Text style={styles.serviceTitle} numberOfLines={2}>{item.service?.title || 'Custom Service'}</Text>
            <Text style={styles.orderMeta}>Order #{item.id?.substring(0, 8).toUpperCase()}</Text>
            <Text style={styles.orderMeta}>{formatDate(item.created_at)}</Text>
          </View>
        </View>

        {/* 🌟 核心：为买家还原对方信息栏，支持直通 Chat！ */}
        <View style={styles.buyerRowWrapper}>
          <TouchableOpacity 
            style={styles.buyerClickableArea} 
            activeOpacity={0.5}
            onPress={(e) => {
              e.stopPropagation(); // 阻止点击事件冒泡，以免和卡片本身的详情跳转冲突
              if (item.seller?.id) {
                router.push({ pathname: '/(tabs)/inbox', params: { chatWith: item.seller.id, name: item.seller?.display_name || item.seller?.full_name || 'Seller' } });
              }
            }}
          >
            <View style={styles.avatarContainer}>
              {item.seller?.avatar_url ? <Image source={{ uri: item.seller.avatar_url }} style={styles.buyerAvatar} /> : <Text style={{ fontSize: 14 }}>👤</Text>}
            </View>
            <Text style={styles.buyerName} numberOfLines={1}>{item.seller?.display_name || item.seller?.full_name || 'Seller'}</Text>
            <View style={styles.chatBadge}><Text style={styles.chatBadgeTxt}>💬 Chat</Text></View>
          </TouchableOpacity>
          <Text style={styles.priceText}>US${item.price_paid || item.service?.price_lite || '0'}</Text>
        </View>
      </TouchableOpacity>
    );
  };
  return (
    <View style={styles.flexScroll}>
      <TouchableOpacity style={styles.innerBackBtn} onPress={() => setActiveView('menu')}><Text style={styles.innerBackTxt}>← Back to Menu</Text></TouchableOpacity>
      <Text style={[styles.acctMainTitle, {marginBottom: 15}]}>My Purchases</Text>
      <FlatList style={styles.flexScroll} data={boughtOrders} keyExtractor={(item) => item.id} renderItem={renderItem} showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom: 150}} ListEmptyComponent={() => (<View style={styles.emptyState}><Text style={{fontSize: 32, marginBottom: 10}}>🛍️</Text><Text style={styles.emptyTitle}>No purchases yet</Text><Text style={styles.emptySub}>Find the perfect service and place your first order.</Text></View>)} />
    </View>
  );
};

const SellerServicesLocal = (props: any) => {
  const { myServices, serviceStatusTab, setServiceStatusTab, acceptingOrders, togglingCustomOrder, handleToggleCustomOrders, setServiceToDelete, setDeleteModalVisible, setActiveView } = props;
  const filteredServices = myServices.filter((item: any) => (item.status ? item.status.replace(/_/g, ' ') : 'ACTIVE').toUpperCase() === serviceStatusTab);

  const renderHeader = () => (
    <View style={styles.gigsHeaderBox}>
      <View style={styles.gigsTopRow}>
        <Text style={styles.eMainTitle}>My Services</Text>
        <View style={{ alignItems: 'flex-end' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}><Text style={{ fontSize: 12, marginRight: 6, fontWeight: '800', color: '#1E293B' }}>Accept Custom Orders</Text><Switch disabled={togglingCustomOrder} value={acceptingOrders} onValueChange={handleToggleCustomOrders} trackColor={{ false: '#E2E8F0', true: '#10B981' }} thumbColor={'#FFF'} style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}/></View>
          <TouchableOpacity style={styles.createGigBtnCompact} onPress={() => router.push('/(tabs)/explore')}><Text style={styles.createGigBtnTxtCompact}>+ CREATE NEW SERVICE</Text></TouchableOpacity>
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom: 10, borderBottomWidth: 1, borderColor: '#E2E8F0'}}>
        {SERVICE_STATUS_TABS.map(tab => (<TouchableOpacity key={tab} style={[styles.gigTab, serviceStatusTab === tab && styles.gigTabActive]} onPress={() => setServiceStatusTab(tab)}><Text style={[styles.gigTabTxt, serviceStatusTab === tab && styles.gigTabTxtActive]}>{tab}</Text></TouchableOpacity>))}
      </ScrollView>
    </View>
  );

  const renderItem = ({ item }: { item: any }) => {
    const imgs = parseJsonArray(item.image_urls); const isActive = serviceStatusTab === 'ACTIVE';
    return (
      <View style={styles.gigCard}>
        <View style={styles.gigCardTop}>{imgs.length > 0 ? <Image source={{ uri: imgs[0] }} style={styles.gigThumb} /> : <View style={styles.gigThumbPlaceholder} />}<View style={styles.gigTitleBox}><Text style={styles.gigTitle} numberOfLines={2}>{item.title}</Text><Text style={styles.gigPrice}>Starting at ${item.price_lite}</Text></View></View>
        <View style={styles.gigFooterRow}>
          {isActive ? (<View style={styles.gigStatsCompact}><View style={[styles.gigStatItemCompact, { paddingLeft: 0 }]}><Text style={styles.gigStatValCompact}>{item.impressions || 0}</Text><Text style={styles.gigStatLabelCompact}>IMPRESSIONS</Text></View><View style={styles.gigStatItemCompact}><Text style={styles.gigStatValCompact}>{item.clicks || 0}</Text><Text style={styles.gigStatLabelCompact}>CLICKS</Text></View><View style={styles.gigStatItemCompact}><Text style={styles.gigStatValCompact}>{item.orders_count || 0}</Text><Text style={styles.gigStatLabelCompact}>ORDERS</Text></View><View style={[styles.gigStatItemCompact, { borderRightWidth: 0, paddingRight: 0 }]}><Text style={styles.gigStatValCompact}>{item.cancellations || 0}</Text><Text style={styles.gigStatLabelCompact}>CANCELLATIONS</Text></View></View>) : (<View style={{ flex: 1 }} />)}
          <View style={styles.gigActionCompact}><TouchableOpacity style={styles.gigDeleteBtnCompact} onPress={() => { setServiceToDelete(item.id); setDeleteModalVisible(true); }}><Text style={styles.gigDeleteBtnTextCompact}>🗑 Delete</Text></TouchableOpacity><TouchableOpacity style={styles.gigEditBtnCompact} onPress={() => router.push({ pathname: '/edit-service', params: { id: item.id } })}><Text style={styles.gigEditBtnTextCompact}>✏️ Edit</Text></TouchableOpacity></View>
        </View>
      </View>
    );
  };
  return (
    <View style={styles.flexScroll}><TouchableOpacity style={styles.innerBackBtn} onPress={() => setActiveView('menu')}><Text style={styles.innerBackTxt}>← Back to Menu</Text></TouchableOpacity><FlatList style={styles.flexScroll} data={filteredServices} keyExtractor={(item) => item.id} ListHeaderComponent={renderHeader} renderItem={renderItem} showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom: 150}} ListEmptyComponent={() => (<View style={styles.emptyState}><Text style={{fontSize: 32, marginBottom: 10}}>🚀</Text><Text style={styles.emptyTitle}>Ready to start selling?</Text><Text style={styles.emptySub}>Create your first service and offer your skills to the world.</Text></View>)} /></View>
  );
};

const SellerEarningsLocal = (props: any) => {
  const { metrics, receivedOrders, setPayoutModalVisible, setActiveView } = props;
  const renderHeader = () => (
    <View style={styles.earningsDashboard}>
      <Text style={styles.eMainTitle}>Earnings Dashboard</Text>
      <View style={styles.eCard}><Text style={styles.eCardHeader}>Available funds</Text><Text style={styles.eCardSub}>Balance available for use</Text><Text style={styles.eAmount}>US${metrics.available.toFixed(2)}</Text><TouchableOpacity style={styles.eActionBtn} onPress={() => setPayoutModalVisible(true)}><Text style={styles.eActionBtnTxt}>Add payout method</Text></TouchableOpacity></View>
      <View style={styles.eCard}><Text style={styles.eCardHeader}>Future payments</Text><Text style={styles.eCardSub}>Payments being cleared</Text><Text style={styles.eAmountMini}>US${metrics.clearing.toFixed(2)}</Text><View style={styles.eDivider} /><Text style={styles.eCardSub}>Payments for active orders</Text><Text style={styles.eAmountMini}>US${metrics.active.toFixed(2)}</Text></View>
      <View style={styles.eCard}><Text style={styles.eCardHeader}>Earnings & expenses</Text><Text style={styles.eCardSub}>Earnings to date</Text><Text style={styles.eAmountMini}>US${metrics.toDate.toFixed(2)}</Text><Text style={styles.eHintTxt}>Your earnings since joining.</Text><View style={styles.eDivider} /><Text style={styles.eCardSub}>Expenses to date</Text><Text style={styles.eAmountMini}>US${metrics.expenses.toFixed(2)}</Text><Text style={styles.eHintTxt}>Earnings spent on purchases since joining.</Text></View>
      <Text style={styles.sectionTitle}>Transaction History</Text>
    </View>
  );
  const renderItem = ({ item }: { item: any }) => {
    const isCompleted = item.status === 'completed';
    return (<TouchableOpacity activeOpacity={0.7} style={styles.transactionRow} onPress={() => router.push({ pathname: '/order-detail', params: { id: item.id } })}><View style={{ flex: 1 }}><Text style={styles.trxTitle} numberOfLines={1}>Order: {item.service?.title || 'Custom Service'}</Text><Text style={styles.trxMeta}>{formatDate(item.created_at)}</Text></View><View style={{ alignItems: 'flex-end' }}><Text style={[styles.trxAmount, isCompleted ? { color: '#10B981' } : { color: '#64748B' }]}>{isCompleted ? '+' : ''}US${(item.price_paid || 0).toFixed(2)}</Text></View></TouchableOpacity>);
  };
  return (
    <View style={styles.flexScroll}><TouchableOpacity style={styles.innerBackBtn} onPress={() => setActiveView('menu')}><Text style={styles.innerBackTxt}>← Back to Menu</Text></TouchableOpacity><FlatList style={styles.flexScroll} data={receivedOrders} keyExtractor={(item) => item.id} ListHeaderComponent={renderHeader} renderItem={renderItem} showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom: 150}} ListEmptyComponent={() => (<View style={styles.emptyState}><Text style={styles.emptyTitle}>No transactions yet.</Text></View>)} /></View>
  );
};

// =====================================================================
// 4. 主界面入口组件 (Main Profile Screen)
// =====================================================================
export default function ProfileScreen() {
  const [user, setUser] = useState<any>(null); 
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true); 
  const [refreshing, setRefreshing] = useState(false);
  
  const [role, _setRole] = useState<'buyer'|'seller'>(g.CatDoesStore.role); 
  const setRole = (val: 'buyer'|'seller') => { g.CatDoesStore.setRole(val); _setRole(val); };
  
  const [activeView, _setActiveView] = useState(g.CatDoesStore.activeView || 'menu'); 
  const setActiveView = (val: string) => { g.CatDoesStore.activeView = val; _setActiveView(val); };
  
  const [serviceStatusTab, _setServiceStatusTab] = useState(g.CatDoesStore.serviceStatusTab || 'ACTIVE'); 
  const setServiceStatusTab = (val: string) => { g.CatDoesStore.serviceStatusTab = val; _setServiceStatusTab(val); };

  const navigation = useNavigation();

  useFocusEffect(useCallback(() => { 
    if (g.CatDoesStore.role) _setRole(g.CatDoesStore.role); 
    if (g.CatDoesStore.activeView) _setActiveView(g.CatDoesStore.activeView); 
    if (g.CatDoesStore.serviceStatusTab) _setServiceStatusTab(g.CatDoesStore.serviceStatusTab); 
  }, []));

  useEffect(() => {
    const unsubscribe = navigation.addListener('tabPress', () => {
      setActiveView('menu');
    });
    return unsubscribe;
  }, [navigation]);

  // --- Seller & Buyer 状态 ---
  const [myServices, setMyServices] = useState<any[]>([]); 
  const [receivedOrders, setReceivedOrders] = useState<any[]>([]); 
  const [boughtOrders, setBoughtOrders] = useState<any[]>([]);
  const [metrics, setMetrics] = useState({ available: 0, clearing: 0, active: 0, toDate: 0, expenses: 0 });
  const [payoutModalVisible, setPayoutModalVisible] = useState(false); 
  const [deleteModalVisible, setDeleteModalVisible] = useState(false); 
  const [serviceToDelete, setServiceToDelete] = useState<string | null>(null);
  const [acceptingOrders, setAcceptingOrders] = useState(true); 
  const [togglingCustomOrder, setTogglingCustomOrder] = useState(false);

  // --- Profile 编辑状态 ---
  const [buyerName, setBuyerName] = useState(''); 
  const [buyerLangs, setBuyerLanguages] = useState('English'); 
  const [buyerCountry, setBuyerCountry] = useState('Malaysia');
  const [isSavingBuyerProfile, setIsSavingBuyerProfile] = useState(false); 
  const [showBuyerCountryDropdown, setShowBuyerCountryDropdown] = useState(false); 
  const [showBuyerLangDropdown, setShowBuyerLangDropdown] = useState(false);

  // --- Settings 状态 ---
  const [currentPassword, setCurrentPassword] = useState(''); 
  const [newPassword, setNewPassword] = useState(''); 
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false); 
  const [showNewPassword, setShowNewPassword] = useState(false); 
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false); 
  const [tfaEnabled, setTfaEnabled] = useState(true);
  const [editModalVisible, setEditModalVisible] = useState(false); 
  const [editField, setEditField] = useState<'name' | 'email' | 'visibility' | null>(null); 
  const [editValue, setEditValue] = useState('');
  const [isSavingInfo, setIsSavingInfo] = useState(false); 
  const [statusModalVisible, setStatusModalVisible] = useState(false); 
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isSavingNotifs, setIsSavingNotifs] = useState(false);
  const [notifPrefs, setNotifPrefs] = useState({ inbox_email: true, inbox_push: true, order_msg_email: true, order_msg_push: true, order_upd_email: true, order_upd_push: true, rating_email: true, rating_push: true, buyer_email: true, buyer_push: true, account_push: true, gig_push: true, other_email: true, realtime: true, sound: true });

  // --- Billing 状态 ---
  const [billingTab, setBillingTab] = useState(BILLING_TABS[0]); 
  const [billingSearch, setBillingSearch] = useState(''); 
  const [selectedInvoices, setSelectedInvoices] = useState<string[]>([]);
  const [billingFilterDate, setBillingFilterDate] = useState('Date range'); 
  const [billingFilterDoc, setBillingFilterDoc] = useState('Document'); 
  const [billingFilterCurrency, setBillingFilterCurrency] = useState('Currency');
  const [filterModal, setFilterModal] = useState<{visible: boolean, type: 'Date range' | 'Document' | 'Currency'}>({visible: false, type: 'Date range'});
  
  const [dateRangeFrom, setDateRangeFrom] = useState(''); 
  const [dateRangeTo, setDateRangeTo] = useState('');
  const [showMonthDropdown, setShowMonthDropdown] = useState(false); 
  const [activeDateInput, setActiveDateInput] = useState<'from'|'to'|null>(null); 
  const [calDate, setCalDate] = useState(new Date(2026, 5, 1)); 

  const [billName, setBillName] = useState(''); 
  const [billCompany, setBillCompany] = useState(''); 
  const [billCountry, setBillCountry] = useState('Malaysia');
  const [billState, setBillState] = useState(''); 
  const [billAddress, setBillAddress] = useState(''); 
  const [billCity, setBillCity] = useState('');
  const [billZip, setBillZip] = useState(''); 
  const [billTax, setBillTax] = useState(''); 
  const [billEmailInvoices, setBillEmailInvoices] = useState(false);
  const [isSavingBillInfo, setIsSavingBillInfo] = useState(false); 
  const [showCountryDropdown, setShowCountryDropdown] = useState(false);
  const [addPaymentModalVisible, setAddPaymentModalVisible] = useState(false); 
  const [selectedPaymentType, setSelectedPaymentType] = useState<string | null>(null); 
  const [savedPaymentMethods, setSavedPaymentMethods] = useState<any[]>([]);

  const [globalAlert, setGlobalAlert] = useState<{visible: boolean, title: string, message: string, isSuccess: boolean}>({visible: false, title: '', message: '', isSuccess: false});
  const showCustomAlert = (title: string, message: string, isSuccess = false) => { setGlobalAlert({ visible: true, title, message, isSuccess }); };

  // =====================================================================
  // 🚨 核心同步数据引擎 (应用层关联拼接：解决外键错误，100%找回订单)
  // =====================================================================
  const fetchCoreData = async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setUser(null); setProfile(null); setLoading(false); return; }
      setUser(session.user);
      const currentUserId = session.user.id;
      
      // 1. 获取基本 Profile 设置
      const { data: pData } = await supabase.from('profiles').select('*').eq('id', currentUserId).single();
      if (pData) { 
        setProfile(pData); setAcceptingOrders(pData.accepts_custom_orders !== false); 
        const dName = pData.display_name || pData.full_name || ''; 
        setBillName(dName); setBuyerName(dName);
        if (pData.speak_language) setBuyerLanguages(pData.speak_language);
        if (pData.country) { setBillCountry(pData.country); setBuyerCountry(pData.country); }
      }

      // 2. 无脑拉取所有订单数据（包括买的、卖的）
      const { data: rawOrders, error } = await supabase
        .from('orders')
        .select(`*, service:services(title, image_urls, price_lite)`)
        .or(`seller_id.eq.${currentUserId},buyer_id.eq.${currentUserId}`)
        .order('created_at', { ascending: false });

      if (!error && rawOrders) {
        // 抽取所有相关人员的 ID
        const profileIds = new Set<string>();
        rawOrders.forEach((o: any) => {
          if (o.buyer_id) profileIds.add(o.buyer_id);
          if (o.seller_id) profileIds.add(o.seller_id);
        });

        // 统一查询人员资料
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, full_name, display_name, avatar_url')
          .in('id', Array.from(profileIds));

        const profileMap: Record<string, any> = {};
        if (profilesData) {
          profilesData.forEach((p: any) => { profileMap[p.id] = p; });
        }

        // 把人整合进订单
        const enrichedOrders = rawOrders.map((o: any) => ({
          ...o,
          buyer: profileMap[o.buyer_id] || null,
          seller: profileMap[o.seller_id] || null,
        }));

        // 分发到本地的 Buyer 和 Seller 状态栏！订单全数复活！
        const bOrders = enrichedOrders.filter((o: any) => o.buyer_id === currentUserId);
        const rOrders = enrichedOrders.filter((o: any) => o.seller_id === currentUserId);
        setBoughtOrders(bOrders);
        setReceivedOrders(rOrders);

        // 统计资金流水
        let activeAmt = 0, completedAmt = 0;
        rOrders.forEach((o: any) => { 
          const price = Number(o.price_paid) || 0; 
          if (o.status === 'in_progress' || o.status === 'pending') activeAmt += price; 
          if (o.status === 'completed') completedAmt += price; 
        });
        setMetrics({ available: completedAmt, clearing: 0, active: activeAmt, toDate: completedAmt, expenses: 0 });
      }

      // 3. 获取上架的服务
      const { data: svcs } = await supabase.from('services').select('*').eq('seller_id', currentUserId).order('created_at', { ascending: false }); 
      setMyServices(svcs || []);
      
    } catch (err) {
      console.error(err);
    } finally { 
      setLoading(false); setRefreshing(false); 
    }
  };
  
  useEffect(() => { fetchCoreData(); }, []);
  const onRefresh = useCallback(() => { setRefreshing(true); fetchCoreData(); }, []);

  const handleSaveBuyerProfile = async () => { Keyboard.dismiss(); setIsSavingBuyerProfile(true); try { const { error } = await supabase.from('profiles').update({ display_name: buyerName, speak_language: buyerLangs, country: buyerCountry }).eq('id', user.id); if (error) throw error; setProfile({ ...profile, display_name: buyerName, speak_language: buyerLangs, country: buyerCountry }); showCustomAlert('Success', 'Profile updated.', true); } catch (e: any) { showCustomAlert('Update Failed', e.message); } finally { setIsSavingBuyerProfile(false); } };
  const handleToggleRole = () => { if (role === 'buyer') { setRole('seller'); } else { setRole('buyer'); } setActiveView('menu'); };

  let filledCount = 0; ['display_name', 'speak_language', 'title', 'country', 'about', 'skills_and_expertise', 'work_experience', 'education', 'certifications', 'intro_video', 'portfolio_website'].forEach(f => { if (checkIsFilled(profile?.[f])) filledCount++; });
  const currentStrength = Math.round((filledCount / 11) * 100);

  const openEditModal = (f: 'name' | 'email' | 'visibility', val: string) => { setEditField(f); setEditValue(val); setEditModalVisible(true); };
  const isDeactivated = profile?.account_status === 'deactivated';
  
  const confirmStatusChange = async () => { setIsUpdatingStatus(true); const nextStatus = isDeactivated ? 'active' : 'deactivated'; try { await supabase.from('profiles').update({ account_status: nextStatus }).eq('id', user.id); setProfile({ ...profile, account_status: nextStatus }); setStatusModalVisible(false); showCustomAlert('Success', `Account ${nextStatus}.`, true); } catch (e: any) { showCustomAlert('Error', e.message); } finally { setIsUpdatingStatus(false); } };
  const savePersonalInfo = async () => { if (!editField || (!editValue.trim() && editField !== 'visibility')) return; setIsSavingInfo(true); try { if (editField === 'name') { await supabase.from('profiles').update({ full_name: editValue, display_name: editValue }).eq('id', user.id); setProfile({ ...profile, full_name: editValue, display_name: editValue }); } else if (editField === 'email') { await supabase.auth.updateUser({ email: editValue }); showCustomAlert('Verification Sent', 'Please check your new email inbox.', true); } else if (editField === 'visibility') { await supabase.from('profiles').update({ visibility: editValue }).eq('id', user.id); setProfile({ ...profile, visibility: editValue }); } setEditModalVisible(false); } catch (e: any) { showCustomAlert('Update Failed', e.message); } finally { setIsSavingInfo(false); } };
  const handleChangePassword = async () => { Keyboard.dismiss(); if (!currentPassword || !newPassword || !confirmPassword) return showCustomAlert('Error', 'Please fill in all password fields.'); if (newPassword !== confirmPassword) return showCustomAlert('Error', 'New passwords do not match.'); if (!validatePassword(newPassword)) return showCustomAlert('Weak Password', '8+ chars, upper, lower, numbers required.'); setIsUpdatingPassword(true); try { await supabase.auth.updateUser({ password: newPassword }); showCustomAlert('Success', 'Password updated.', true); setCurrentPassword(''); setNewPassword(''); setConfirmPassword(''); } catch (e: any) { showCustomAlert('Update Failed', e.message); } finally { setIsUpdatingPassword(false); } };
  const handleToggleCustomOrders = async (v: boolean) => { setAcceptingOrders(v); setTogglingCustomOrder(true); try { const { data: { session } } = await supabase.auth.getSession(); if (session) await supabase.from('profiles').update({ accepts_custom_orders: v }).eq('id', session.user.id); } catch (err) { setAcceptingOrders(!v); } finally { setTogglingCustomOrder(false); } };
  const confirmDelete = async () => { if (!serviceToDelete) return; setLoading(true); setDeleteModalVisible(false); try { await supabase.from('services').delete().eq('id', serviceToDelete); fetchCoreData(); } catch (err: any) { showCustomAlert('Delete Error', err.message); setLoading(false); } finally { setServiceToDelete(null); } };
  const changeMonthClick = (offset: number) => { setCalDate(new Date(calDate.getFullYear(), calDate.getMonth() + offset, 1)); };

  // =====================================================================
  // 5. 局部视图渲染区
  // =====================================================================
  const renderAccountSettingsMenu = () => (
    <ScrollView style={styles.flexScroll} contentContainerStyle={styles.scrollSettings} showsVerticalScrollIndicator={false}>
      <TouchableOpacity style={styles.innerBackBtn} onPress={() => setActiveView('menu')}><Text style={styles.innerBackTxt}>← Back to Menu</Text></TouchableOpacity>
      <View style={styles.acctHeaderBlock}>
        <Text style={styles.acctMainTitle}>Account settings</Text>
        <Text style={styles.acctSubtext}>{profile?.full_name || 'User'} ({user?.email})</Text>
      </View>
      <View style={styles.acctGrid}>
        <TouchableOpacity activeOpacity={0.8} style={styles.acctCard} onPress={() => setActiveView('personal_info')}>
          <Text style={styles.acctCardIcon}>👤</Text>
          <Text style={styles.acctCardTitle}>Personal information</Text>
          <Text style={styles.acctCardDesc}>Update your name, email address, online visibility, and account status.</Text>
        </TouchableOpacity>
        <TouchableOpacity activeOpacity={0.8} style={styles.acctCard} onPress={() => setActiveView('account_security')}>
          <Text style={styles.acctCardIcon}>🛡️</Text>
          <Text style={styles.acctCardTitle}>Account security</Text>
          <Text style={styles.acctCardDesc}>Update your password and manage additional security settings.</Text>
        </TouchableOpacity>
        <TouchableOpacity activeOpacity={0.8} style={styles.acctCard} onPress={() => setActiveView('notifications')}>
          <Text style={styles.acctCardIcon}>🔔</Text>
          <Text style={styles.acctCardTitle}>Notifications</Text>
          <Text style={styles.acctCardDesc}>Select the notifications you'd like to receive and how you'd like to receive them.</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderPersonalInfo = () => (
    <ScrollView style={styles.flexScroll} contentContainerStyle={styles.scrollSettings} showsVerticalScrollIndicator={false}>
      <TouchableOpacity style={styles.innerBackBtn} onPress={() => setActiveView('account_settings')}><Text style={styles.innerBackTxt}>← Account settings</Text></TouchableOpacity>
      <Text style={styles.acctMainTitle}>Personal information</Text>
      <View style={styles.piContainer}>
        <View style={styles.piList}>
          <View style={styles.piRow}><View style={{flex: 1}}><Text style={styles.piLabel}>Full name</Text><Text style={styles.piValue}>{profile?.full_name || 'Anonymous'}</Text></View><TouchableOpacity onPress={() => openEditModal('name', profile?.full_name || '')}><Text style={styles.piActionText}>Edit</Text></TouchableOpacity></View>
          <View style={styles.piRow}><View style={{flex: 1}}><Text style={styles.piLabel}>Email address</Text><Text style={styles.piValue}>{user?.email}</Text></View><TouchableOpacity onPress={() => openEditModal('email', user?.email || '')}><Text style={styles.piActionText}>Edit</Text></TouchableOpacity></View>
          <View style={styles.piRow}><View style={{flex: 1}}><Text style={styles.piLabel}>Visibility</Text><Text style={styles.piValue}>{profile?.visibility || 'Online'}</Text></View><TouchableOpacity onPress={() => openEditModal('visibility', profile?.visibility || 'Online')}><Text style={styles.piActionText}>Edit</Text></TouchableOpacity></View>
          <View style={[styles.piRow, { borderBottomWidth: 0, marginTop: 10 }]}><View style={{flex: 1}}><Text style={styles.piLabel}>{isDeactivated ? 'Reactivate account' : 'Deactivate account'}</Text>{isDeactivated && <Text style={{fontSize: 11, color: '#10B981', marginTop: 4, fontWeight: '700'}}>Your account is currently deactivated.</Text>}</View><TouchableOpacity onPress={() => setStatusModalVisible(true)}><Text style={[styles.piActionText, isDeactivated ? {color: '#10B981'} : {color: '#E11D48'}]}>{isDeactivated ? 'Reactivate' : 'Deactivate'}</Text></TouchableOpacity></View>
        </View>
      </View>
    </ScrollView>
  );

  const renderAccountSecurity = () => (
    <ScrollView style={styles.flexScroll} contentContainerStyle={styles.scrollSettings} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <TouchableOpacity style={styles.innerBackBtn} onPress={() => setActiveView('account_settings')}><Text style={styles.innerBackTxt}>← Settings</Text></TouchableOpacity>
      <View style={styles.secContainer}>
        <View style={styles.secBlock}>
          <Text style={styles.secSectionTitle}>CHANGE PASSWORD</Text>
          <View style={styles.secRow}><Text style={styles.secLabel}>Current Password</Text><View style={styles.secInputWrapper}><TextInput style={styles.secInputInner} secureTextEntry={!showCurrentPassword} value={currentPassword} onChangeText={setCurrentPassword} placeholder="Enter current password" placeholderTextColor="#94A3B8" /><TouchableOpacity onPress={() => setShowCurrentPassword(!showCurrentPassword)} style={styles.eyeBtn}><Text style={{fontSize: 16}}>{showCurrentPassword ? '🙈' : '👁️'}</Text></TouchableOpacity></View></View>
          <View style={styles.secRow}><Text style={styles.secLabel}>New Password</Text><View style={styles.secInputWrapper}><TextInput style={styles.secInputInner} secureTextEntry={!showNewPassword} value={newPassword} onChangeText={setNewPassword} placeholder="Enter new password" placeholderTextColor="#94A3B8" /><TouchableOpacity onPress={() => setShowNewPassword(!showNewPassword)} style={styles.eyeBtn}><Text style={{fontSize: 16}}>{showNewPassword ? '🙈' : '👁️'}</Text></TouchableOpacity></View></View>
          <View style={styles.secRow}><Text style={styles.secLabel}>Confirm Password</Text><View style={{flex: 2}}><View style={[styles.secInputWrapper, { flex: undefined }]}><TextInput style={styles.secInputInner} secureTextEntry={!showConfirmPassword} value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Confirm new password" placeholderTextColor="#94A3B8" /><TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)} style={styles.eyeBtn}><Text style={{fontSize: 16}}>{showConfirmPassword ? '🙈' : '👁️'}</Text></TouchableOpacity></View><View style={{alignItems: 'flex-end', marginTop: 10}}><TouchableOpacity style={styles.secGreenBtn} onPress={handleChangePassword} disabled={isUpdatingPassword}>{isUpdatingPassword ? <ActivityIndicator color="#FFF" /> : <Text style={styles.secGreenBtnTxt}>Save Changes</Text>}</TouchableOpacity></View></View></View>
        </View>
        <View style={styles.secDivider} />
        <View style={styles.secBlock}><Text style={styles.secSectionTitle}>PHONE VERIFICATION</Text><View style={styles.secRowTextBtn}><Text style={styles.secDescText}>Your phone is not verified with 5minute.</Text><TouchableOpacity style={styles.secGreenBtn} onPress={() => showCustomAlert('Verify', 'Phone verification coming soon.')}><Text style={styles.secGreenBtnTxt}>Verify Now</Text></TouchableOpacity></View></View>
        <View style={styles.secDivider} />
        <View style={styles.secBlock}><Text style={styles.secSectionTitle}>SECURITY QUESTION</Text><View style={styles.secRowTextBtn}><Text style={styles.secDescText}>By creating a security question, you will add an additional layer of protection.</Text><TouchableOpacity style={styles.secGreenBtn} onPress={() => showCustomAlert('Set', 'Coming soon.')}><Text style={styles.secGreenBtnTxt}>Set</Text></TouchableOpacity></View></View>
        <View style={styles.secDivider} />
        <View style={styles.secBlock}><View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start'}}><View><Text style={styles.secSectionTitle}>TWO FACTOR AUTHENTICATION</Text></View><Switch value={tfaEnabled} onValueChange={setTfaEnabled} trackColor={{ false: '#E2E8F0', true: '#10B981' }} thumbColor={'#FFF'} /></View><Text style={[styles.secDescText, {marginTop: 10}]}>To help keep your account secure, we'll ask you to submit a code when using a new device.</Text></View>
        <View style={styles.secDivider} />
        <View style={styles.secBlock}><Text style={styles.secSectionTitle}>CONNECTED DEVICES</Text><View style={styles.secDeviceCard}><Text style={styles.secDeviceIcon}>💻</Text><View style={{flex: 1}}><Text style={styles.secDeviceName}>Chrome 149.0.0.0, Mac OS  <Text style={styles.secDeviceActiveTag}>THIS DEVICE</Text></Text><Text style={styles.secDeviceMeta}>Last Activity 14 minutes ago • Johor Bahru, Malaysia, MY</Text></View><TouchableOpacity><Text style={styles.secSignOutTxt}>Sign Out</Text></TouchableOpacity></View><TouchableOpacity style={{alignItems: 'flex-end', marginTop: 15}}><Text style={styles.secSignOutAllTxt}>Sign Out From All Devices</Text></TouchableOpacity></View>
      </View>
    </ScrollView>
  );

  const renderNotifications = () => {
    const NotifRow = ({ label, emailKey, pushKey, showInfo = false }: any) => (
      <View style={styles.notifRow}>
        <View style={styles.notifLabelCol}><Text style={styles.notifLabelTxt}>{label} {showInfo && <Text style={{fontWeight: '400', color: '#94A3B8'}}>ⓘ</Text>}</Text></View>
        <View style={styles.notifCheckCol}>{emailKey ? <CustomCheckbox value={(notifPrefs as any)[emailKey]} onValueChange={(val:any) => setNotifPrefs({...notifPrefs, [emailKey]: val})} /> : null}</View>
        <View style={styles.notifCheckCol}>{pushKey ? <CustomCheckbox value={(notifPrefs as any)[pushKey]} onValueChange={(val:any) => setNotifPrefs({...notifPrefs, [pushKey]: val})} /> : null}</View>
      </View>
    );

    return (
      <ScrollView style={styles.flexScroll} contentContainerStyle={styles.scrollSettings} showsVerticalScrollIndicator={false}>
        <TouchableOpacity style={styles.innerBackBtn} onPress={() => setActiveView('account_settings')}><Text style={styles.innerBackTxt}>← Account settings</Text></TouchableOpacity>
        <View style={{marginBottom: 20}}><Text style={styles.acctMainTitle}>Notifications</Text><Text style={styles.notifSubDesc}>Select the notifications you want and how you'd like to receive them.</Text></View>
        <View style={styles.notifHeaderRow}><View style={styles.notifLabelCol}></View><View style={styles.notifCheckCol}><Text style={styles.notifHeaderTxt}>Email</Text></View><View style={styles.notifCheckCol}><Text style={styles.notifHeaderTxt}>Push</Text></View></View>
        
        <View style={{borderBottomWidth: 1, borderColor: '#E2E8F0', paddingBottom: 10, marginBottom: 20}}>
          {/* 通用通知 */}
          <NotifRow label="Inbox messages" emailKey="inbox_email" pushKey="inbox_push" />
          
          {/* Seller 专属通知 */}
          {role === 'seller' && (
            <>
              <NotifRow label="New orders" emailKey="order_msg_email" pushKey="order_msg_push" />
              <NotifRow label="Service updates" emailKey={null} pushKey="gig_push" />
              <NotifRow label="Rating reminders" emailKey="rating_email" pushKey="rating_push" />
            </>
          )}

          {/* Buyer 专属通知 */}
          {role === 'buyer' && (
            <>
              <NotifRow label="Order updates" emailKey="order_upd_email" pushKey="order_upd_push" />
              <NotifRow label="Buyer briefs" emailKey="buyer_email" pushKey="buyer_push" />
            </>
          )}

          {/* 通用账户通知 */}
          <NotifRow label="Account updates" emailKey={null} pushKey="account_push" />
          <NotifRow label="Other" emailKey="other_email" pushKey={null} showInfo={true} />
        </View>

        <View style={{marginBottom: 30}}>
          <Text style={[styles.acctMainTitle, {fontSize: 20, marginBottom: 8}]}>Real-time notifications</Text>
          <View style={styles.notifRealtimeRow}>
            <Text style={styles.notifLabelTxt}>Real-time notifications</Text>
            <View style={{flexDirection: 'row', alignItems: 'center'}}><TouchableOpacity onPress={() => showCustomAlert('Ding!', 'This is a test notification.')}><Text style={{fontSize: 14, fontWeight: '700', color: '#334155', textDecorationLine: 'underline', marginRight: 15}}>Try me</Text></TouchableOpacity><Switch value={notifPrefs.realtime} onValueChange={(val) => setNotifPrefs({...notifPrefs, realtime: val})} trackColor={{ false: '#E2E8F0', true: '#1E293B' }} thumbColor={'#FFF'} /></View>
          </View>
          <View style={styles.notifRealtimeRow}>
            <Text style={styles.notifLabelTxt}>Sound effects</Text>
            <Switch value={notifPrefs.sound} onValueChange={(val) => setNotifPrefs({...notifPrefs, sound: val})} trackColor={{ false: '#E2E8F0', true: '#1E293B' }} thumbColor={'#FFF'} />
          </View>
        </View>
        <TouchableOpacity style={styles.notifUpdateBtn} onPress={() => {setIsSavingNotifs(true); setTimeout(() => {setIsSavingNotifs(false); showCustomAlert('Success', 'Preferences updated', true)}, 800)}} disabled={isSavingNotifs}>{isSavingNotifs ? <ActivityIndicator color="#FFF" /> : <Text style={styles.notifUpdateBtnTxt}>Update preferences</Text>}</TouchableOpacity>
      </ScrollView>
    );
  };

  const renderBillingPayments = () => {
    const handleDownloadSelectedPDF = () => { if (selectedInvoices.length === 0) return; const firstInvoice = MOCK_INVOICES.find(i => i.id === selectedInvoices[0]); if (firstInvoice) { triggerPDFDownload(`Invoice_${firstInvoice.id}.pdf`, firstInvoice, profile?.display_name || profile?.full_name || 'Customer'); showCustomAlert('PDF Downloaded', `Successfully generated PDF.`, true); setSelectedInvoices([]); } };
    const handleDownloadSinglePDF = (id: string) => { const inv = MOCK_INVOICES.find(i => i.id === id); if(inv) { triggerPDFDownload(`Invoice_${id}.pdf`, inv, profile?.display_name || profile?.full_name || 'Customer'); showCustomAlert('PDF Downloaded', `Invoice ${id} generated.`, true); } };
    const handleDownloadReport = () => { showCustomAlert('Export', 'CSV Export triggered.', true); };
    const handleSelectAllInvoices = () => { if (selectedInvoices.length === MOCK_INVOICES.length) setSelectedInvoices([]); else setSelectedInvoices(MOCK_INVOICES.map(inv => inv.id)); };
    const handleSelectInvoice = (id: string) => { if (selectedInvoices.includes(id)) setSelectedInvoices(selectedInvoices.filter(i => i !== id)); else setSelectedInvoices([...selectedInvoices, id]); };

    const filteredInvoices = MOCK_INVOICES.filter(inv => {
      const matchSearch = inv.id.toLowerCase().includes(billingSearch.toLowerCase()) || inv.order.toLowerCase().includes(billingSearch.toLowerCase()); 
      const matchDoc = billingFilterDoc === 'Document' || inv.type === billingFilterDoc; 
      const matchCurrency = billingFilterCurrency === 'Currency' || inv.currency === billingFilterCurrency; 
      let matchDate = true;
      if (billingFilterDate !== 'Date range') { 
        if (billingFilterDate === 'Jun 2026') matchDate = inv.date.includes('/06/2026'); 
        else if (billingFilterDate === 'Jul 2026') matchDate = inv.date.includes('/07/2026'); 
        else if (billingFilterDate === 'Aug 2026') matchDate = inv.date.includes('/08/2026'); 
      }
      return matchSearch && matchDoc && matchCurrency && matchDate;
    });

    return (
      <ScrollView style={styles.flexScroll} contentContainerStyle={styles.scrollSettings} showsVerticalScrollIndicator={false}>
        <TouchableOpacity style={styles.billingBackBtn} onPress={() => setActiveView('menu')}><Text style={styles.billingBackTxt}>← Back to Menu</Text></TouchableOpacity>
        <Text style={styles.billingMainTitle}>Billing and payments</Text>
        <View style={styles.billingTabsWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.billingTabsContainer}>
            {BILLING_TABS.map((tab: string) => (
              <TouchableOpacity key={tab} style={[styles.billingTab, billingTab === tab && styles.billingTabActive]} onPress={() => setBillingTab(tab)}>
                <Text style={[styles.billingTabTxt, billingTab === tab && styles.billingTabTxtActive]}>{tab}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {billingTab === 'Billing history' && (
          <View style={styles.billingContent}>
            <View style={styles.billingFiltersRow}>
              <View style={styles.billingDropdownGrp}>
                <TouchableOpacity style={[styles.billingFilterBtn, billingFilterDate !== 'Date range' && {borderColor: '#1E293B'}]} onPress={() => setFilterModal({visible: true, type: 'Date range'})}>
                  <Text style={styles.billingFilterBtnTxt}>{billingFilterDate} ⌄</Text>
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.billingResultsRow}>
              <Text style={styles.billingResultsTxt}>Showing results 1-{filteredInvoices.length} of {filteredInvoices.length}</Text>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 15}}>
                {selectedInvoices.length > 0 && (
                  <>
                    <Text style={{ fontSize: 13, color: '#64748B', fontWeight: '600' }}>Selected ({selectedInvoices.length})</Text>
                    <TouchableOpacity style={styles.billingDownloadBtn} onPress={handleDownloadSelectedPDF}><Text style={{color:'#E11D48', marginRight: 6, fontWeight: '800'}}>📄</Text><Text style={[styles.billingDownloadTxt, {color: '#1E293B'}]}>Download selected</Text></TouchableOpacity>
                  </>
                )}
                <TouchableOpacity style={styles.billingDownloadBtn} onPress={handleDownloadReport}><Text style={{color:'#10B981', marginRight: 6, fontWeight: '800'}}>📄</Text><Text style={styles.billingDownloadTxt}>Download report</Text></TouchableOpacity>
              </View>
            </View>
            <View style={{ width: '100%', marginBottom: 20 }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={true} style={styles.tableScroll}>
                <View style={styles.tableContainer}>
                  <View style={styles.tableHeader}>
                    <View style={[styles.tableColCheck, {alignItems: 'center'}]}><CustomCheckbox value={selectedInvoices.length === filteredInvoices.length && filteredInvoices.length > 0} onValueChange={handleSelectAllInvoices} /></View>
                    <Text style={[styles.tableColHeader, {width: 100}]}>Date</Text><Text style={[styles.tableColHeader, {width: 180}]}>Document</Text><Text style={[styles.tableColHeader, {width: 250}]}>Service</Text>
                    <Text style={[styles.tableColHeader, {width: 150}]}>Order</Text><Text style={[styles.tableColHeader, {width: 80}]}>Currency</Text><Text style={[styles.tableColHeader, {width: 80}]}>Total</Text><Text style={[styles.tableColHeader, {width: 60, textAlign: 'center'}]}>PDF</Text>
                  </View>
                  {filteredInvoices.map((inv: any) => {
                    const isSelected = selectedInvoices.includes(inv.id);
                    return (
                      <View key={inv.id} style={[styles.tableRow, isSelected && styles.tableRowSelected]}>
                        <View style={[styles.tableColCheck, {alignItems: 'center'}]}><CustomCheckbox value={isSelected} onValueChange={() => handleSelectInvoice(inv.id)} /></View>
                        <Text style={[styles.tableColTxt, {width: 100}]}>{inv.date}</Text>
                        <View style={{width: 180}}><Text style={styles.tableColTxt}>{inv.type}</Text><Text style={styles.tableColTxtSub}>{inv.id}</Text></View>
                        <Text style={[styles.tableColTxt, {width: 250}]}>{inv.service}</Text>
                        <TouchableOpacity style={{width: 150}} onPress={() => showCustomAlert('Order Link', `Viewing details for ${inv.order}`)}><Text style={styles.tableLinkTxt}>{inv.order}</Text></TouchableOpacity>
                        <Text style={[styles.tableColTxtBold, {width: 80}]}>{inv.currency}</Text><Text style={[styles.tableColTxtBold, {width: 80}]}>{(parseFloat(inv.total)+48.43).toFixed(2)}</Text>
                        <TouchableOpacity style={{width: 60, alignItems: 'center'}} onPress={() => handleDownloadSinglePDF(inv.id)}><Text style={{fontSize:16, color:'#64748B'}}>↓</Text></TouchableOpacity>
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
            <View style={{maxWidth: 600}}>
              <View style={styles.formRow}><Text style={styles.formLabel}>Full name</Text><TextInput style={styles.formInput} value={billName} onChangeText={setBillName} placeholder="Enter your full name" placeholderTextColor="#94A3B8" /></View>
              <View style={styles.formRow}><Text style={styles.formLabel}>Company name</Text><TextInput style={styles.formInput} value={billCompany} onChangeText={setBillCompany} placeholder="Optional" placeholderTextColor="#94A3B8" /></View>
              <View style={styles.formRow}><Text style={styles.formLabel}>Country</Text><TouchableOpacity style={[styles.formInput, {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}]} onPress={() => setShowCountryDropdown(true)}><Text style={{color: billCountry ? '#1E293B' : '#94A3B8', fontSize: 14}}>{billCountry || 'Select a country'}</Text><Text style={{color: '#94A3B8', fontSize: 12}}>▼</Text></TouchableOpacity></View>
              <View style={styles.formRow}><Text style={styles.formLabel}>State/Region</Text><TextInput style={styles.formInput} value={billState} onChangeText={setBillState} placeholder="Optional" placeholderTextColor="#94A3B8" /></View>
              <View style={styles.formRow}><Text style={styles.formLabel}>Address</Text><TextInput style={styles.formInput} value={billAddress} onChangeText={setBillAddress} placeholder="Street or POB" placeholderTextColor="#94A3B8" /></View>
              <View style={styles.formRow}><Text style={styles.formLabel}>City</Text><TextInput style={styles.formInput} value={billCity} onChangeText={setBillCity} placeholder="Enter city" placeholderTextColor="#94A3B8" /></View>
              <View style={styles.formRow}><Text style={styles.formLabel}>Postal code</Text><TextInput style={styles.formInput} value={billZip} onChangeText={setBillZip} placeholder="Enter postal code" placeholderTextColor="#94A3B8" /></View>
              <View style={styles.formRow}><Text style={styles.formLabel}>Tax ID</Text><TextInput style={styles.formInput} value={billTax} onChangeText={setBillTax} placeholder="Optional" placeholderTextColor="#94A3B8" /></View>
              
              <View style={{marginTop: 20}}><Text style={[styles.formLabel, {fontSize: 15}]}>Invoices</Text><View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 30}}><CustomCheckbox value={billEmailInvoices} onValueChange={setBillEmailInvoices} /><Text style={{fontSize: 13, color: '#334155', marginLeft: 10}}>I want to get invoices via email as well.</Text></View></View>
              <TouchableOpacity style={styles.blackBtnCentered} onPress={() => {setIsSavingBillInfo(true); setTimeout(() => {setIsSavingBillInfo(false); showCustomAlert('Success','Billing info updated',true)}, 800)}} disabled={isSavingBillInfo}>{isSavingBillInfo ? <ActivityIndicator color="#FFF" /> : <Text style={styles.blackBtnTxt}>Save Changes</Text>}</TouchableOpacity>
            </View>
          </View>
        )}

        {billingTab === 'Balances' && (
          <View style={styles.billingContent}>
            <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 25}}>
              <View style={{flex: 1, minWidth: 320}}><Text style={{fontSize: 16, fontWeight: '800', color: '#1E293B', marginBottom: 15}}>5minute Balance</Text><View style={styles.balanceCard}><View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20}}><Text style={styles.balanceLabel}>Earnings ⓘ</Text><TouchableOpacity onPress={() => setActiveView('seller_earnings')}><Text style={styles.balanceLink}>Your Earnings Page</Text></TouchableOpacity></View><Text style={styles.balanceAmt}>MYR {metrics?.available?.toFixed(2) || '0.00'}</Text><Text style={[styles.balanceDesc, {marginBottom: 30}]}>Available for withdrawal or purchases.</Text><View style={[styles.secDivider, {marginVertical: 25}]} /><Text style={[styles.balanceLabel, {marginBottom: 12}]}>From canceled orders ⓘ</Text><Text style={[styles.balanceAmt, {fontSize: 24, marginBottom: 10}]}>MYR 0.00</Text></View></View>
              <View style={{flex: 1, minWidth: 320}}><Text style={{fontSize: 16, fontWeight: '800', color: '#1E293B', marginBottom: 15}}>5minute Credits</Text><View style={styles.balanceCard}><Text style={[styles.balanceLabel, {marginBottom: 20}]}>Credits ⓘ</Text><Text style={styles.balanceAmt}>MYR 0.00</Text><Text style={[styles.balanceDesc, {marginBottom: 30}]}>Use for purchases.</Text><View style={[styles.secDivider, {marginVertical: 25}]} /><Text style={{fontSize: 18, fontWeight: '800', color: '#1E293B', marginBottom: 12}}>Like to earn some credits?</Text><Text style={[styles.balanceDesc, {marginBottom: 20}]}>Refer people you know and everyone benefits!</Text><TouchableOpacity style={styles.blackBtnCentered} onPress={() => showCustomAlert('Referral', 'Refer a friend feature coming soon!')}><Text style={styles.blackBtnTxt}>Earn 5minute Credits</Text></TouchableOpacity></View></View>
            </View>
          </View>
        )}

        {billingTab === 'Payment methods' && (
          <View style={styles.billingContent}>
            {savedPaymentMethods.map((pm: any, idx: number) => (
              <View key={idx} style={styles.savedPaymentRow}><Text style={styles.savedPaymentIcon}>{pm.type === 'card' ? '💳' : '🅿️'}</Text><Text style={styles.savedPaymentTitle}>{pm.type === 'card' ? 'Credit or debit card' : 'PayPal'}</Text><Text style={styles.savedPaymentStatus}>● Connected</Text></View>
            ))}
            <TouchableOpacity style={styles.addPaymentCard} onPress={() => setAddPaymentModalVisible(true)}><Text style={styles.addPaymentPlus}>+</Text><Text style={styles.addPaymentTxt}>Add a payment method</Text></TouchableOpacity>
          </View>
        )}

        {billingTab === 'Ongoing payments' && (
          <View style={styles.billingContent}>
            <View style={styles.ongoingTableWrapper}>
              <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                <View style={{ minWidth: 800 }}>
                  <View style={styles.ongoingTableHeader}><Text style={[styles.tableColHeader, {flex: 2}]}>Service</Text><Text style={[styles.tableColHeader, {flex: 1}]}>Status</Text><Text style={[styles.tableColHeader, {flex: 1}]}>Price</Text><Text style={[styles.tableColHeader, {flex: 1}]}>Start date</Text><Text style={[styles.tableColHeader, {flex: 1}]}>Next payment</Text><Text style={[styles.tableColHeader, {flex: 1.5}]}>Payment method</Text></View>
                  <View style={styles.ongoingEmptyState}><Text style={styles.ongoingEmptyTitle}>You don't have any ongoing payments</Text><Text style={styles.ongoingEmptyIllustration}>🌱🌿</Text></View>
                </View>
              </ScrollView>
            </View>
          </View>
        )}
      </ScrollView>
    );
  };

  // =====================================================================
  // 初始化与全局主渲染
  // =====================================================================
  if (loading && !refreshing) return <SafeAreaView style={styles.safeArea}><ActivityIndicator size="large" color="#10B981" style={{marginTop: 50}} /></SafeAreaView>;
  if (!user) return <SafeAreaView style={styles.safeArea}><View style={styles.center}><Text style={{ fontSize: 40, marginBottom: 15 }}>👋</Text><Text style={styles.guestTitle}>Welcome to 5minute</Text><TouchableOpacity style={styles.authBtn} onPress={() => router.push('/(auth)/login')}><Text style={styles.authBtnText}>Login / Sign Up</Text></TouchableOpacity></View></SafeAreaView>;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        
        <View style={styles.profileHeader}>
          <View style={styles.avatarPlaceholder}>{profile?.avatar_url ? (<Image source={{ uri: profile.avatar_url }} style={{ width: 50, height: 50, borderRadius: 25 }} />) : (<Text style={{ fontSize: 24 }}>🚀</Text>)}</View>
          <View style={{ flex: 1 }}><Text style={styles.userName} numberOfLines={1}>{profile?.display_name || profile?.full_name || user?.email?.split('@')[0]}</Text><Text style={styles.userEmail} numberOfLines={1}>{user?.email}</Text></View>
        </View>

        <View style={{ flex: 1, width: '100%' }}>
          {/* Menu */}
          {activeView === 'menu' && (
            <ScrollView style={styles.flexScroll} contentContainerStyle={styles.scrollSettings} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#10B981" />}>
              <TouchableOpacity style={styles.switchRoleBtn} onPress={handleToggleRole}><Text style={styles.switchRoleBtnTxt}>{role === 'buyer' ? 'Switch to Seller' : 'Switch to Buyer'}</Text></TouchableOpacity>
              {role === 'seller' && (<View style={styles.strengthBox}><View style={styles.strengthHeader}><Text style={styles.strengthTitle}>Profile Strength</Text><Text style={[styles.strengthPct, {color:'#10B981'}]}>{currentStrength}%</Text></View><View style={styles.progressBarBg}><View style={[styles.progressBarFill, { width: `${currentStrength}%`, backgroundColor: '#10B981' }]} /></View></View>)}
              
              {role === 'buyer' && (
                <View style={styles.menuSectionWrapper}>
                  <MenuItem title="My Purchases" onPress={() => setActiveView('buyer_purchases')} />
                  <MenuItem title="Profile" onPress={() => setActiveView('buyer_profile')} />
                  <MenuItem title="Account settings" onPress={() => setActiveView('account_settings')} />
                  <MenuItem title="Billing and payments" onPress={() => setActiveView('billing_payments')} isLast />
                </View>
              )}

              {role === 'seller' && (
                <View style={styles.menuSectionWrapper}>
                  <MenuItem title="Profile" onPress={() => router.push('/become-seller')} />
                  <MenuItem title="Manage Services" onPress={() => setActiveView('seller_services')} />
                  <MenuItem title="Earnings" onPress={() => setActiveView('seller_earnings')} />
                  <MenuItem title="Account settings" onPress={() => setActiveView('account_settings')} />
                  <MenuItem title="Billing and payments" onPress={() => setActiveView('billing_payments')} isLast />
                </View>
              )}
              <View style={[styles.menuSectionWrapper, { borderBottomWidth: 0 }]}><MenuItem icon="🚪" title="Sign out" onPress={async () => {await supabase.auth.signOut(); router.replace('/(auth)/login');}} isLast /></View>
            </ScrollView>
          )}

          {/* 🌟 核心业务：全功能满血渲染区，确保所有组件名称绝对正确匹配 */}
          {activeView === 'buyer_profile' && <BuyerProfileLocal buyerName={buyerName} setBuyerName={setBuyerName} buyerLangs={buyerLangs} setShowBuyerLangDropdown={setShowBuyerLangDropdown} buyerCountry={buyerCountry} setShowBuyerCountryDropdown={setShowBuyerCountryDropdown} isSavingBuyerProfile={isSavingBuyerProfile} handleSaveBuyerProfile={handleSaveBuyerProfile} setActiveView={setActiveView} />}
          {activeView === 'buyer_purchases' && <BuyerPurchasesLocal boughtOrders={boughtOrders} setActiveView={setActiveView} />}
          {activeView === 'seller_services' && <SellerServicesLocal myServices={myServices} serviceStatusTab={serviceStatusTab} setServiceStatusTab={setServiceStatusTab} acceptingOrders={acceptingOrders} togglingCustomOrder={togglingCustomOrder} handleToggleCustomOrders={handleToggleCustomOrders} setServiceToDelete={setServiceToDelete} setDeleteModalVisible={setDeleteModalVisible} setActiveView={setActiveView} />}
          {activeView === 'seller_earnings' && <SellerEarningsLocal metrics={metrics} receivedOrders={receivedOrders} setPayoutModalVisible={setPayoutModalVisible} setActiveView={setActiveView} />}
          
          {activeView === 'billing_payments' && renderBillingPayments()}
          {activeView === 'account_settings' && renderAccountSettingsMenu()}
          {activeView === 'personal_info' && renderPersonalInfo()}
          {activeView === 'account_security' && renderAccountSecurity()}
          {activeView === 'notifications' && renderNotifications()}
        </View>

        {/* 🎯 全局模态框区 */}
        <Modal visible={globalAlert.visible} transparent animationType="fade"><View style={styles.modalOverlay}><View style={[styles.modalContent, {alignItems:'center'}]}><Text style={{fontSize:40,marginBottom:10}}>{globalAlert.isSuccess ? '✅' : '⚠️'}</Text><Text style={[styles.modalTitle,{textAlign:'center',color:globalAlert.isSuccess?'#10B981':'#E11D48'}]}>{globalAlert.title}</Text><Text style={[styles.modalDesc,{textAlign:'center'}]}>{globalAlert.message}</Text><TouchableOpacity style={[styles.modalCancelBtn,{width:'100%',backgroundColor:globalAlert.isSuccess?'#10B981':'#F1F5F9',marginTop:10}]} onPress={()=>setGlobalAlert({...globalAlert,visible:false})}><Text style={{fontWeight:'800',color:globalAlert.isSuccess?'#FFF':'#334155'}}>OK, Got it</Text></TouchableOpacity></View></View></Modal>
        <Modal visible={showBuyerCountryDropdown} transparent animationType="fade"><View style={styles.modalOverlay}><View style={[styles.modalContent, {padding:0, overflow:'hidden', width:350}]}><View style={{backgroundColor:'#F8FAFC', padding:15, borderBottomWidth:1, borderColor:'#E2E8F0'}}><Text style={{fontSize:16, fontWeight:'800', textAlign:'center'}}>Select Country</Text></View><ScrollView style={{maxHeight:350}}>{STANDARD_COUNTRIES.map(opt => (<TouchableOpacity key={opt} style={styles.filterOptionBtn} onPress={() => { setBuyerCountry(opt); setShowBuyerCountryDropdown(false); }}><Text style={styles.filterOptionTxt}>{opt}</Text></TouchableOpacity>))}</ScrollView><TouchableOpacity style={[styles.filterOptionBtn, {backgroundColor: '#F1F5F9'}]} onPress={() => setShowBuyerCountryDropdown(false)}><Text style={[styles.filterOptionTxt, {color: '#64748B', textAlign: 'center'}]}>Cancel</Text></TouchableOpacity></View></View></Modal>
        <Modal visible={showBuyerLangDropdown} transparent animationType="fade"><View style={styles.modalOverlay}><View style={[styles.modalContent, {padding:0, overflow:'hidden', width:350}]}><View style={{backgroundColor:'#F8FAFC', padding:15, borderBottomWidth:1, borderColor:'#E2E8F0'}}><Text style={{fontSize:16, fontWeight:'800', textAlign:'center'}}>Select Language</Text></View><ScrollView style={{maxHeight:350}}>{STANDARD_LANGUAGES.map(opt => (<TouchableOpacity key={opt} style={styles.filterOptionBtn} onPress={() => { setBuyerLanguages(opt); setShowBuyerLangDropdown(false); }}><Text style={styles.filterOptionTxt}>{opt}</Text></TouchableOpacity>))}</ScrollView><TouchableOpacity style={[styles.filterOptionBtn, {backgroundColor: '#F1F5F9'}]} onPress={() => setShowBuyerLangDropdown(false)}><Text style={[styles.filterOptionTxt, {color: '#64748B', textAlign: 'center'}]}>Cancel</Text></TouchableOpacity></View></View></Modal>
        <Modal visible={showCountryDropdown} transparent animationType="fade"><View style={styles.modalOverlay}><View style={[styles.modalContent, {padding:0, overflow:'hidden', width:350}]}><View style={{backgroundColor:'#F8FAFC', padding:15, borderBottomWidth:1, borderColor:'#E2E8F0'}}><Text style={{fontSize:16, fontWeight:'800', textAlign:'center'}}>Select Country</Text></View><ScrollView style={{maxHeight:350}}>{STANDARD_COUNTRIES.map(opt => (<TouchableOpacity key={opt} style={styles.filterOptionBtn} onPress={() => { setBillCountry(opt); setShowCountryDropdown(false); }}><Text style={styles.filterOptionTxt}>{opt}</Text></TouchableOpacity>))}</ScrollView><TouchableOpacity style={[styles.filterOptionBtn, {backgroundColor: '#F1F5F9'}]} onPress={() => setShowCountryDropdown(false)}><Text style={[styles.filterOptionTxt, {color: '#64748B', textAlign: 'center'}]}>Cancel</Text></TouchableOpacity></View></View></Modal>
        
        {/* 日历 Modal: 修复滚动与生成逻辑 */}
        <Modal visible={filterModal.visible && filterModal.type === 'Date range'} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, {padding: 24, overflow: 'visible', width: 350}]}>
              <Text style={{fontSize: 18, fontWeight: '900', color: '#1E293B', marginBottom: 20}}>Date range</Text>
              <TouchableOpacity style={styles.dateMonthSelector} onPress={() => setShowMonthDropdown(!showMonthDropdown)}><Text style={{color: '#1E293B', fontSize: 14}}>{monthNames[calDate.getMonth()]} {calDate.getFullYear()}</Text><Text style={{color: '#94A3B8'}}>{showMonthDropdown ? '▲' : '▼'}</Text></TouchableOpacity>
              {showMonthDropdown && (<View style={styles.dateMonthDropdownList}><ScrollView style={{maxHeight: 180}} nestedScrollEnabled>{['Jun 2026', 'Jul 2026', 'Aug 2026', 'Sep 2026', 'Oct 2026', 'Nov 2026', 'Dec 2026'].map((m, idx) => (<TouchableOpacity key={m} style={styles.dateMonthOptionBtn} onPress={() => { setCalDate(new Date(2026, 5 + idx, 1)); setShowMonthDropdown(false); }}><Text style={styles.dateMonthOptionTxt}>{m}</Text></TouchableOpacity>))}</ScrollView></View>)}
              <View style={styles.calWrapper}>
                <View style={styles.calHeaderRow}><TouchableOpacity onPress={() => changeMonthClick(-1)}><Text style={styles.calArrow}>〈</Text></TouchableOpacity><Text style={styles.calMonthTxt}>{monthNames[calDate.getMonth()]} {calDate.getFullYear()}</Text><TouchableOpacity onPress={() => changeMonthClick(1)}><Text style={styles.calArrow}>〉</Text></TouchableOpacity></View>
                <View style={styles.calDaysHeader}>{['MO','TU','WE','TH','FR','SA','SU'].map(d => <Text key={d} style={styles.calDayLabel}>{d}</Text>)}</View>
                <View style={styles.calGrid}>{generateCalendarGrid(calDate).map((d: any, i: number) => (<TouchableOpacity key={i} style={styles.calCell} disabled={!d.current} onPress={() => { if(d.current) { if (activeDateInput === 'from') setDateRangeFrom(d.dateStr); else if (activeDateInput === 'to') setDateRangeTo(d.dateStr); setActiveDateInput(null); } }}><View style={[styles.calDayCircle, (activeDateInput === 'from' && dateRangeFrom === d.dateStr) || (activeDateInput === 'to' && dateRangeTo === d.dateStr) ? styles.calDayCircleActive : null]}><Text style={[styles.calDayTxt, !d.current && styles.calDayTxtDisabled, ((activeDateInput === 'from' && dateRangeFrom === d.dateStr) || (activeDateInput === 'to' && dateRangeTo === d.dateStr)) && {color: '#FFF'}]}>{d.day}</Text></View></TouchableOpacity>))}</View>
              </View>
              <View style={{flexDirection: 'row', justifyContent: 'space-between', marginTop: 15, marginBottom: 25}}>
                <TouchableOpacity style={{flex: 1, marginRight: 10}} onPress={() => setActiveDateInput('from')}><Text style={{fontSize: 13, fontWeight: '700', color: '#334155', marginBottom: 6}}>From</Text><View style={[styles.dateRangeInput, activeDateInput === 'from' && {borderColor: '#047857'}]}><Text style={{color: dateRangeFrom ? '#111' : '#94A3B8'}}>{dateRangeFrom || 'Date'}</Text></View></TouchableOpacity>
                <TouchableOpacity style={{flex: 1, marginLeft: 10}} onPress={() => setActiveDateInput('to')}><Text style={{fontSize: 13, fontWeight: '700', color: '#334155', marginBottom: 6}}>To</Text><View style={[styles.dateRangeInput, activeDateInput === 'to' && {borderColor: '#047857'}]}><Text style={{color: dateRangeTo ? '#111' : '#94A3B8'}}>{dateRangeTo || 'Date'}</Text></View></TouchableOpacity>
              </View>
              <View style={{flexDirection: 'row', justifyContent: 'flex-end', gap: 10}}><TouchableOpacity style={[styles.dateApplyBtn, {backgroundColor: '#F1F5F9'}]} onPress={() => { setFilterModal({...filterModal, visible: false}); setShowMonthDropdown(false); setDateRangeMonth(''); setDateRangeFrom(''); setDateRangeTo(''); setBillingFilterDate('Date range'); }}><Text style={[styles.dateApplyBtnTxt, {color: '#64748B'}]}>Clear</Text></TouchableOpacity><TouchableOpacity style={[styles.dateApplyBtn, (!dateRangeFrom && !dateRangeTo) && {opacity: 0.5}]} disabled={!dateRangeFrom && !dateRangeTo} onPress={() => { setBillingFilterDate(`${dateRangeFrom} - ${dateRangeTo}`); setFilterModal({...filterModal, visible: false}); setShowMonthDropdown(false); setActiveDateInput(null); }}><Text style={styles.dateApplyBtnTxt}>Apply</Text></TouchableOpacity></View>
            </View>
          </View>
        </Modal>
        <Modal visible={filterModal.visible && filterModal.type !== 'Date range'} transparent animationType="fade"><View style={styles.modalOverlay}><View style={[styles.modalContent, {padding: 0, overflow: 'hidden'}]}><View style={{backgroundColor: '#F8FAFC', padding: 15, borderBottomWidth: 1, borderColor: '#E2E8F0'}}><Text style={{fontSize: 16, fontWeight: '800', color: '#1E293B', textAlign: 'center'}}>Select {filterModal.type}</Text></View>{filterModal.type === 'Document' && ['All Documents', 'Invoice', 'Receipt'].map(opt => (<TouchableOpacity key={opt} style={styles.filterOptionBtn} onPress={() => { setBillingFilterDoc(opt); setFilterModal({visible: false, type: 'Document'}); }}><Text style={styles.filterOptionTxt}>{opt}</Text></TouchableOpacity>))}{filterModal.type === 'Currency' && ['All Currencies', 'MYR', 'USD'].map(opt => (<TouchableOpacity key={opt} style={styles.filterOptionBtn} onPress={() => { setBillingFilterCurrency(opt); setFilterModal({visible: false, type: 'Currency'}); }}><Text style={styles.filterOptionTxt}>{opt}</Text></TouchableOpacity>))}<TouchableOpacity style={[styles.filterOptionBtn, {backgroundColor: '#F1F5F9'}]} onPress={() => setFilterModal({...filterModal, visible: false})}><Text style={[styles.filterOptionTxt, {color: '#64748B', textAlign: 'center'}]}>Cancel</Text></TouchableOpacity></View></View></Modal>
        <Modal visible={addPaymentModalVisible} transparent animationType="fade"><View style={styles.modalOverlay}><View style={styles.paymentMethodModalContent}><View style={styles.paymentModalHeader}><Text style={styles.paymentModalTitle}>Add payment method</Text><TouchableOpacity onPress={() => { setAddPaymentModalVisible(false); setSelectedPaymentType(null); }}><Text style={styles.paymentModalCloseBtn}>✕</Text></TouchableOpacity></View><TouchableOpacity style={[styles.paymentTypeRow, selectedPaymentType === 'card' && styles.paymentTypeRowSelected]} onPress={() => setSelectedPaymentType('card')}><View style={[styles.radioCircle, selectedPaymentType === 'card' && styles.radioCircleChecked]}>{selectedPaymentType === 'card' && <View style={styles.radioInnerCircle} />}</View><Text style={styles.paymentTypeIcon}>💳</Text><Text style={styles.paymentTypeLabel}>Credit or debit card</Text></TouchableOpacity><TouchableOpacity style={[styles.paymentTypeRow, selectedPaymentType === 'paypal' && styles.paymentTypeRowSelected]} onPress={() => setSelectedPaymentType('paypal')}><View style={[styles.radioCircle, selectedPaymentType === 'paypal' && styles.radioCircleChecked]}>{selectedPaymentType === 'paypal' && <View style={styles.radioInnerCircle} />}</View><Text style={styles.paymentTypeIcon}>🅿️</Text><Text style={styles.paymentTypeLabel}>PayPal</Text></TouchableOpacity><View style={styles.paymentModalFooter}><TouchableOpacity style={[styles.paymentSaveBtn, !selectedPaymentType && styles.paymentSaveBtnDisabled]} disabled={!selectedPaymentType} onPress={() => { if (selectedPaymentType) { setSavedPaymentMethods([...savedPaymentMethods, { type: selectedPaymentType }]); setAddPaymentModalVisible(false); setSelectedPaymentType(null); showCustomAlert('Success', 'Payment method added successfully.', true); } }}><Text style={[styles.paymentSaveBtnTxt, !selectedPaymentType && styles.paymentSaveBtnTxtDisabled]}>Save</Text></TouchableOpacity></View></View></View></Modal>
        <Modal visible={editModalVisible} transparent animationType="fade"><View style={styles.modalOverlay}><View style={styles.modalContent}><Text style={styles.modalTitle}>{editField === 'name' ? 'Edit Full Name' : editField === 'email' ? 'Edit Email Address' : 'Edit Visibility'}</Text>{editField === 'visibility' ? (<View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 15}}><Text style={{fontSize: 16, fontWeight: '700', color: '#111'}}>{editValue === 'Online' ? '🟢 Online' : '⚪ Offline'}</Text><Switch value={editValue === 'Online'} onValueChange={(val) => setEditValue(val ? 'Online' : 'Offline')} trackColor={{ false: '#E2E8F0', true: '#10B981' }} thumbColor={'#FFF'} /></View>) : (<TextInput style={[styles.input, {marginBottom: 20, marginTop: 10}]} value={editValue} onChangeText={setEditValue} autoCapitalize={editField === 'email' ? 'none' : 'words'} keyboardType={editField === 'email' ? 'email-address' : 'default'} />)}<View style={{flexDirection: 'row', gap: 12}}><TouchableOpacity style={[styles.modalCancelBtn, {flex: 1, backgroundColor: '#F1F5F9'}]} onPress={() => setEditModalVisible(false)}><Text style={{fontWeight:'700', color: '#64748B'}}>Cancel</Text></TouchableOpacity><TouchableOpacity style={[styles.modalCancelBtn, {flex: 1, backgroundColor: '#10B981'}]} onPress={savePersonalInfo} disabled={isSavingInfo}><Text style={{fontWeight:'700', color: '#FFF'}}>Save</Text></TouchableOpacity></View></View></View></Modal>
        <Modal visible={statusModalVisible} transparent animationType="fade"><View style={styles.modalOverlay}><View style={styles.modalContent}><Text style={[styles.modalTitle, !isDeactivated ? {color: '#E11D48'} : {color: '#10B981'}]}>{isDeactivated ? '🔄 Reactivate Account' : '⚠️ Deactivate Account'}</Text><Text style={styles.modalDesc}>{isDeactivated ? 'Are you sure you want to reactivate your account and make your services public again?' : 'Are you sure you want to deactivate your account? Your profile and services will be hidden.'}</Text><View style={{flexDirection: 'row', gap: 12, marginTop: 10}}><TouchableOpacity style={[styles.modalCancelBtn, {flex: 1, backgroundColor: '#F1F5F9'}]} onPress={() => setStatusModalVisible(false)}><Text style={{fontWeight:'700', color: '#64748B'}}>Cancel</Text></TouchableOpacity><TouchableOpacity style={[styles.modalCancelBtn, {flex: 1, backgroundColor: isDeactivated ? '#10B981' : '#FFE4E6'}]} onPress={confirmStatusChange} disabled={isUpdatingStatus}><Text style={{fontWeight:'700', color: isDeactivated ? '#FFF' : '#E11D48'}}>{isDeactivated ? 'Reactivate' : 'Deactivate'}</Text></TouchableOpacity></View></View></View></Modal>
        <Modal visible={deleteModalVisible} transparent animationType="fade"><View style={styles.modalOverlay}><View style={styles.modalContent}><Text style={[styles.modalTitle, {color: '#E11D48'}]}>⚠️ Delete Service</Text><Text style={styles.modalDesc}>Are you sure you want to permanently delete this service?</Text><View style={{flexDirection: 'row', gap: 12, marginTop: 10}}><TouchableOpacity style={[styles.modalCancelBtn, {flex: 1, backgroundColor: '#F1F5F9'}]} onPress={() => setDeleteModalVisible(false)}><Text style={{fontWeight:'700'}}>Cancel</Text></TouchableOpacity><TouchableOpacity style={[styles.modalCancelBtn, {flex: 1, backgroundColor: '#FFE4E6'}]} onPress={confirmDelete}><Text style={{color: '#E11D48', fontWeight:'700'}}>Delete</Text></TouchableOpacity></View></View></View></Modal>
        <Modal visible={payoutModalVisible} transparent animationType="fade"><View style={styles.modalOverlay}><View style={styles.modalContent}><Text style={styles.modalTitle}>Setup Payout Method</Text><Text style={styles.modalDesc}>Choose where you want to withdraw your earnings.</Text><TouchableOpacity style={styles.modalOptionBtn} onPress={() => { setPayoutModalVisible(false); showCustomAlert("Integration", "Bank setup interface will be integrated here."); }}><Text style={styles.modalOptionEmoji}>🏦</Text><View style={{flex: 1}}><Text style={styles.modalOptionTitle}>Bank Account</Text><Text style={styles.modalOptionSub}>Direct transfer (2-3 business days)</Text></View></TouchableOpacity><TouchableOpacity style={styles.modalOptionBtn} onPress={() => { setPayoutModalVisible(false); showCustomAlert("Integration", "PayPal API integration will be added here."); }}><Text style={styles.modalOptionEmoji}>🅿️</Text><View style={{flex: 1}}><Text style={styles.modalOptionTitle}>PayPal Account</Text><Text style={styles.modalOptionSub}>Instant transfer via PayPal</Text></View></TouchableOpacity><TouchableOpacity style={styles.modalCancelBtn} onPress={() => setPayoutModalVisible(false)}><Text style={styles.modalCancelTxt}>Cancel</Text></TouchableOpacity></View></View></Modal>
      </View>
    </SafeAreaView>
  );
}

// 🎯 防截断极限压缩 CSS (🔥 已彻底修复 ScrollView 高度锁死 Bug，解锁无限滚动)
const styles = StyleSheet.create({
  flexScroll:{flex:1,width:'100%'},safeArea:{flex:1,backgroundColor:'#fff'},container:{flex:1,backgroundColor:'#fff',paddingHorizontal:20},center:{flex:1,justifyContent:'center',alignItems:'center',padding:20},acctMainTitle:{fontSize:28,fontWeight:'900',color:'#1E293B',marginBottom:4},formRow:{marginBottom:20},formLabel:{fontSize:13,fontWeight:'700',color:'#1E293B',marginBottom:8},formInput:{borderWidth:1,borderColor:'#CBD5E1',borderRadius:6,padding:12,fontSize:14,color:'#1E293B',backgroundColor:'#FFF'},blackBtnCentered:{backgroundColor:'#111',paddingVertical:14,paddingHorizontal:24,borderRadius:8,marginTop:10,alignSelf:'flex-start'},blackBtnTxt:{color:'#FFF',fontSize:14,fontWeight:'800'},innerBackBtn:{paddingVertical:15,marginBottom:15,borderBottomWidth:1,borderColor:'#F1F5F9'},innerBackTxt:{fontSize:15,fontWeight:'800',color:'#111'},modalOverlay:{flex:1,backgroundColor:'rgba(0,0,0,0.5)',justifyContent:'center',alignItems:'center',padding:20},modalContent:{width:'100%',backgroundColor:'#FFF',borderRadius:16,padding:24},filterOptionBtn:{padding:16,borderBottomWidth:1,borderColor:'#F1F5F9',backgroundColor:'#FFF'},filterOptionTxt:{fontSize:15,fontWeight:'600',color:'#1E293B'},menuItemBorder:{borderBottomWidth:1,borderBottomColor:'#F1F5F9'},menuIcon:{fontSize:18,marginRight:12,width:24,textAlign:'center'},menuTitle:{flex:1,fontSize:16,fontWeight:'500',color:'#334155'},menuItem:{flexDirection:'row',alignItems:'center',paddingVertical:14},profileHeader:{flexDirection:'row',alignItems:'center',paddingTop:20,paddingBottom:15},avatarPlaceholder:{width:50,height:50,borderRadius:25,backgroundColor:'#F1F5F9',justifyContent:'center',alignItems:'center',marginRight:15},userName:{fontSize:18,fontWeight:'800',color:'#111'},userEmail:{fontSize:13,color:'#64748B',marginTop:2},switchRoleBtn:{borderWidth:1.5,borderColor:'#1E293B',borderRadius:8,paddingVertical:14,alignItems:'center',marginBottom:20},switchRoleBtnTxt:{fontSize:15,fontWeight:'800',color:'#1E293B'},strengthBox:{backgroundColor:'#F8FAFC',padding:12,borderRadius:8,borderWidth:1,borderColor:'#F1F5F9',marginBottom:20},strengthHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:8},strengthTitle:{fontSize:12,fontWeight:'800',color:'#1E293B'},strengthPct:{fontSize:12,fontWeight:'900',color:'#10B981'},progressBarBg:{height:6,backgroundColor:'#E2E8F0',borderRadius:3,overflow:'hidden'},progressBarFill:{height:6,borderRadius:3},scroll:{paddingTop:0},card:{backgroundColor:'#fff',borderRadius:12,padding:16,marginBottom:16,borderWidth:1,borderColor:'#E2E8F0'},cardImage:{width:'100%',height:120,borderRadius:8,marginBottom:12,backgroundColor:'#F1F5F9'},cardHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:10},badgeBuyer:{backgroundColor:'#EFF6FF',color:'#2563EB',paddingHorizontal:8,paddingVertical:4,borderRadius:4,fontSize:10,fontWeight:'900'},statusTxt:{fontSize:12,fontWeight:'800'},cardTitle:{fontSize:15,fontWeight:'700',color:'#111',marginBottom:6},orderMeta:{fontSize:11,color:'#94A3B8',fontWeight:'600',marginBottom:12},cardFoot:{fontSize:12,color:'#64748B',fontWeight:'600'},gigCard:{backgroundColor:'#FFF',padding:16,borderRadius:8,borderWidth:1,borderColor:'#E2E8F0',marginBottom:12},gigCardTop:{flexDirection:'row',marginBottom:12},gigThumb:{width:60,height:45,borderRadius:4,marginRight:12,backgroundColor:'#F1F5F9'},gigThumbPlaceholder:{width:60,height:45,borderRadius:4,marginRight:12,backgroundColor:'#E2E8F0'},gigTitleBox:{flex:1,justifyContent:'center'},gigTitle:{fontSize:13,fontWeight:'700',color:'#1E293B',marginBottom:4},gigPrice:{fontSize:11,fontWeight:'600',color:'#64748B'},gigFooterRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingTop:12,borderTopWidth:1,borderColor:'#F1F5F9'},gigStatsCompact:{flexDirection:'row',alignItems:'center',flex:1},gigStatItemCompact:{alignItems:'center',paddingHorizontal:6,borderRightWidth:1,borderColor:'#E2E8F0'},gigStatValCompact:{fontSize:12,fontWeight:'900',color:'#111'},gigStatLabelCompact:{fontSize:8,fontWeight:'800',color:'#94A3B8',marginTop:2},gigActionCompact:{flexDirection:'row',gap:6},gigEditBtnCompact:{backgroundColor:'#F1F5F9',paddingHorizontal:10,paddingVertical:6,borderRadius:6},gigEditBtnTextCompact:{fontSize:10,fontWeight:'800',color:'#334155'},gigDeleteBtnCompact:{backgroundColor:'#FFF1F2',paddingHorizontal:10,paddingVertical:6,borderRadius:6},gigDeleteBtnTextCompact:{fontSize:10,fontWeight:'800',color:'#E11D48'},transactionRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',backgroundColor:'#FFF',padding:16,borderRadius:8,borderWidth:1,borderColor:'#E2E8F0',marginBottom:8},trxTitle:{fontSize:13,fontWeight:'700',color:'#1E293B',marginBottom:4},trxMeta:{fontSize:11,color:'#94A3B8',fontWeight:'500'},trxAmount:{fontSize:15,fontWeight:'900'},gigsHeaderBox:{marginBottom:16},gigsTopRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-start',marginBottom:10},gigTab:{paddingBottom:10,marginRight:24},gigTabActive:{borderBottomWidth:2,borderBottomColor:'#10B981'},gigTabTxt:{fontSize:11,fontWeight:'700',color:'#94A3B8'},gigTabTxtActive:{color:'#1E293B',fontWeight:'900'},createGigBtnCompact:{backgroundColor:'#10B981',paddingVertical:6,paddingHorizontal:12,borderRadius:16,alignItems:'center',marginTop:4},createGigBtnTxtCompact:{color:'#FFF',fontSize:10,fontWeight:'900'},earningsDashboard:{marginBottom:10},eMainTitle:{fontSize:24,fontWeight:'900',color:'#1E293B',marginBottom:20},eCard:{backgroundColor:'#FFF',padding:20,borderRadius:12,borderWidth:1,borderColor:'#E2E8F0',marginBottom:16},eCardHeader:{fontSize:14,fontWeight:'900',color:'#1E293B',marginBottom:15},eCardSub:{fontSize:12,fontWeight:'600',color:'#64748B',marginBottom:8},eAmount:{fontSize:32,fontWeight:'900',color:'#111',marginBottom:20},eAmountMini:{fontSize:24,fontWeight:'900',color:'#111',marginBottom:5},eHintTxt:{fontSize:11,color:'#94A3B8',marginBottom:15},eDivider:{height:1,backgroundColor:'#F1F5F9',marginVertical:15},eActionBtn:{backgroundColor:'#111',paddingVertical:14,borderRadius:8,alignItems:'center'},eActionBtnTxt:{color:'#FFF',fontSize:14,fontWeight:'800'},secDivider:{height:1,backgroundColor:'#E2E8F0',marginVertical:0},paymentMethodModalContent:{width:'90%',maxWidth:450,backgroundColor:'#FFF',borderRadius:12,padding:24},paymentModalHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:20},paymentModalTitle:{fontSize:20,fontWeight:'800',color:'#1E293B'},paymentModalCloseBtn:{fontSize:20,color:'#64748B'},paymentTypeRow:{flexDirection:'row',alignItems:'center',padding:16,borderWidth:1,borderColor:'#CBD5E1',borderRadius:6,marginBottom:12},paymentTypeRowSelected:{borderColor:'#1E293B'},radioCircle:{width:20,height:20,borderRadius:10,borderWidth:1,borderColor:'#CBD5E1',justifyContent:'center',alignItems:'center',marginRight:15},radioCircleChecked:{borderColor:'#1E293B'},radioInnerCircle:{width:10,height:10,borderRadius:5,backgroundColor:'#1E293B'},paymentTypeIcon:{fontSize:20,marginRight:10},paymentTypeLabel:{fontSize:14,fontWeight:'600',color:'#1E293B'},paymentModalFooter:{alignItems:'flex-end',marginTop:20},paymentSaveBtn:{backgroundColor:'#1E293B',paddingVertical:10,paddingHorizontal:20,borderRadius:6},paymentSaveBtnDisabled:{backgroundColor:'#F1F5F9'},paymentSaveBtnTxt:{color:'#FFF',fontSize:14,fontWeight:'800'},paymentSaveBtnTxtDisabled:{color:'#94A3B8'},savedPaymentRow:{flexDirection:'row',alignItems:'center',padding:16,borderWidth:1,borderColor:'#E2E8F0',borderRadius:8,backgroundColor:'#FFF',marginBottom:12,maxWidth:600},savedPaymentIcon:{fontSize:20,marginRight:15},savedPaymentTitle:{flex:1,fontSize:15,fontWeight:'700',color:'#1E293B'},savedPaymentStatus:{fontSize:12,color:'#10B981',fontWeight:'800'},modalTitle:{fontSize:18,fontWeight:'900',color:'#111',marginBottom:8},modalDesc:{fontSize:13,color:'#64748B',marginBottom:20,lineHeight:20},modalCancelBtn:{paddingVertical:14,alignItems:'center',borderRadius:8},modalOptionBtn:{flexDirection:'row',alignItems:'center',padding:16,borderWidth:1,borderColor:'#E2E8F0',borderRadius:12,marginBottom:12,backgroundColor:'#F8FAFC'},modalOptionEmoji:{fontSize:24,marginRight:15},modalOptionTitle:{fontSize:15,fontWeight:'800',color:'#1E293B',marginBottom:2},modalOptionSub:{fontSize:11,color:'#94A3B8',fontWeight:'500'},modalCancelTxt:{fontSize:14,fontWeight:'700',color:'#64748B'},dateMonthSelector:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',borderWidth:1,borderColor:'#CBD5E1',borderRadius:6,paddingHorizontal:12,paddingVertical:10,backgroundColor:'#FFF'},dateMonthDropdownList:{position:'absolute',top:92,left:24,right:24,zIndex:100,backgroundColor:'#FFF',borderWidth:1,borderColor:'#E2E8F0',borderRadius:6,shadowColor:'#000',shadowOffset:{width:0,height:4},shadowOpacity:0.1,shadowRadius:8,elevation:5},dateMonthOptionBtn:{paddingVertical:12,paddingHorizontal:15,borderBottomWidth:1,borderColor:'#F1F5F9'},dateMonthOptionTxt:{fontSize:14,color:'#1E293B'},dateRangeInput:{borderWidth:1,borderColor:'#CBD5E1',borderRadius:6,padding:10,backgroundColor:'#FFF'},dateApplyBtn:{paddingVertical:10,paddingHorizontal:20,borderRadius:6,backgroundColor:'#A7F3D0'},dateApplyBtnTxt:{color:'#047857',fontWeight:'800',fontSize:14},calWrapper:{marginTop:15,marginBottom:10},calHeaderRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:10},calArrow:{fontSize:18,color:'#64748B',paddingHorizontal:10},calMonthTxt:{fontSize:15,fontWeight:'800',color:'#334155'},calDaysHeader:{flexDirection:'row',justifyContent:'space-between',marginBottom:5},calDayLabel:{flex:1,textAlign:'center',fontSize:11,fontWeight:'800',color:'#94A3B8'},calGrid:{flexDirection:'row',flexWrap:'wrap'},calCell:{width:'14.28%',aspectRatio:1,justifyContent:'center',alignItems:'center'},calDayCircle:{width:32,height:32,borderRadius:16,justifyContent:'center',alignItems:'center'},calDayCircleActive:{backgroundColor:'#047857'},calDayTxt:{fontSize:13,color:'#334155',fontWeight:'500'},calDayTxtDisabled:{color:'#CBD5E1'},acctHeaderBlock:{marginBottom:25,marginTop:10},acctSubtext:{fontSize:13,color:'#64748B',fontWeight:'500'},acctGrid:{flexDirection:'column',gap:15},acctCard:{backgroundColor:'#FFFFFF',padding:20,borderRadius:12,borderWidth:1,borderColor:'#E2E8F0',shadowColor:'#000',shadowOffset:{width:0,height:2},shadowOpacity:0.02,shadowRadius:4,elevation:1},acctCardIcon:{fontSize:24,marginBottom:12},acctCardTitle:{fontSize:16,fontWeight:'800',color:'#1E293B',marginBottom:6},acctCardDesc:{fontSize:13,color:'#64748B',lineHeight:20},piContainer:{flexDirection:'column',marginTop:10},
  piList:{width:'100%'}, // 🔥 修复滚动：去掉高度限制
  piRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',borderBottomWidth:1,borderBottomColor:'#F1F5F9',paddingVertical:18},piLabel:{fontSize:15,fontWeight:'800',color:'#1E293B',marginBottom:4},piValue:{fontSize:13,color:'#64748B'},piActionText:{fontSize:13,fontWeight:'800',color:'#1E293B',textDecorationLine:'underline'},piInfoCard:{backgroundColor:'#FFFFFF',padding:20,borderRadius:12,borderWidth:1,borderColor:'#E2E8F0',marginTop:30},piInfoIconBox:{width:40,height:40,borderRadius:20,backgroundColor:'#ECFCCB',justifyContent:'center',alignItems:'center',marginBottom:15},piInfoIcon:{fontSize:20},piInfoTitle:{fontSize:15,fontWeight:'800',color:'#1E293B',marginBottom:10},piInfoDesc:{fontSize:13,color:'#64748B',lineHeight:20},piInfoLink:{fontSize:13,fontWeight:'800',color:'#1E293B',textDecorationLine:'underline'},secContainer:{marginTop:10},secBlock:{paddingVertical:25},secLabel:{flex:1,fontSize:13,fontWeight:'800',color:'#1E293B'},secInputWrapper:{flex:2,flexDirection:'row',alignItems:'center',borderWidth:1,borderColor:'#CBD5E1',borderRadius:6,backgroundColor:'#FFF'},secInputInner:{flex:1,padding:10,fontSize:14,color:'#1E293B',outlineStyle:'none' as any},eyeBtn:{paddingHorizontal:12,paddingVertical:8},secHint:{fontSize:11,color:'#94A3B8',marginTop:8,lineHeight:16},secGreenBtn:{backgroundColor:'#10B981',paddingVertical:10,paddingHorizontal:16,borderRadius:6},secGreenBtnTxt:{color:'#FFF',fontSize:12,fontWeight:'800'},secRowTextBtn:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},secDescText:{flex:1,fontSize:13,color:'#64748B',lineHeight:20,marginRight:20},secDeviceCard:{flexDirection:'row',alignItems:'center',paddingVertical:15,borderBottomWidth:1,borderBottomColor:'#F1F5F9'},secDeviceIcon:{fontSize:24,marginRight:15},secDeviceName:{fontSize:14,fontWeight:'800',color:'#1E293B',marginBottom:4},secDeviceActiveTag:{fontSize:10,color:'#10B981',fontWeight:'900',letterSpacing:0.5},secDeviceMeta:{fontSize:11,color:'#94A3B8'},secSignOutTxt:{fontSize:12,fontWeight:'800',color:'#64748B'},secSignOutAllTxt:{fontSize:12,fontWeight:'800',color:'#1E293B'},notifSubDesc:{fontSize:13,color:'#64748B',lineHeight:20,marginBottom:20},notifHeaderRow:{flexDirection:'row',alignItems:'center',borderBottomWidth:1,borderColor:'#CBD5E1',paddingBottom:15,marginBottom:5},notifHeaderTxt:{fontSize:14,fontWeight:'800',color:'#1E293B'},notifRow:{flexDirection:'row',alignItems:'center',borderBottomWidth:1,borderColor:'#F1F5F9',paddingVertical:18},notifLabelCol:{flex:3},notifLabelTxt:{fontSize:14,fontWeight:'700',color:'#334155'},notifCheckCol:{flex:1,alignItems:'center'},notifRealtimeRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',borderBottomWidth:1,borderColor:'#F1F5F9',paddingVertical:18},
  customCheckbox:{width:22,height:22,borderRadius:6,borderWidth:2,borderColor:'#94A3B8',alignItems:'center',justifyContent:'center',backgroundColor:'#FFF'}, // 🔥 边框修复：加粗加深，再也不会看不见了
  customCheckboxChecked:{backgroundColor:'#1E293B',borderColor:'#1E293B'},customCheckmark:{color:'#FFF',fontSize:12,fontWeight:'900'},notifUpdateBtn:{backgroundColor:'#1E293B',paddingVertical:14,paddingHorizontal:24,borderRadius:8,marginTop:10,alignSelf:'flex-start'},notifUpdateBtnTxt:{color:'#FFF',fontSize:14,fontWeight:'800'},input:{backgroundColor:'#fff',borderWidth:1,borderColor:'#E2E8F0',borderRadius:8,padding:12,fontSize:14,color:'#111'},authBtnText:{color:'#FFF',fontSize:16,fontWeight:'800'},guestTitle:{fontSize:24,fontWeight:'900',color:'#1E293B',marginBottom:10,textAlign:'center'},emptyState:{backgroundColor:'#FFFFFF',borderRadius:12,padding:30,alignItems:'center',borderWidth:1,borderColor:'#E2E8F0',borderStyle:'dashed',marginTop:10},emptyTitle:{fontSize:15,fontWeight:'800',color:'#1E293B',marginBottom:5},emptyEmoji:{fontSize:32,marginBottom:10},emptySub:{fontSize:12,color:'#64748B',textAlign:'center',lineHeight:18},sectionTitle:{fontSize:18,fontWeight:'900',color:'#1E293B',marginBottom:15,marginTop:10},billingBackBtn:{paddingVertical:15,marginBottom:20},billingBackTxt:{fontSize:14,fontWeight:'900',color:'#111'},billingMainTitle:{fontSize:32,fontWeight:'900',color:'#334155',marginBottom:25},billingTabsWrapper:{borderBottomWidth:1,borderBottomColor:'#E2E8F0',marginBottom:35},billingTabsContainer:{flexDirection:'row'},billingTab:{paddingVertical:15,marginRight:30,borderBottomWidth:2,borderBottomColor:'transparent'},billingTabActive:{borderBottomColor:'#111'},billingTabTxt:{fontSize:15,fontWeight:'700',color:'#94A3B8'},billingTabTxtActive:{color:'#111'},
  billingContent:{width:'100%'}, // 🔥 滚动修复：取消 flex: 1
  billingSubTitle:{fontSize:22,fontWeight:'900',color:'#334155',marginBottom:20},billingFiltersRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:30,flexWrap:'wrap',gap:15},billingDropdownGrp:{flexDirection:'row',gap:12},billingFilterBtn:{borderWidth:1,borderColor:'#E2E8F0',borderRadius:8,paddingVertical:10,paddingHorizontal:16,backgroundColor:'#FFF'},billingFilterBtnTxt:{fontSize:13,fontWeight:'800',color:'#334155'},billingSearchBox:{flexDirection:'row',alignItems:'center',borderWidth:1,borderColor:'#E2E8F0',borderRadius:8,width:300,height:42,backgroundColor:'#FFF'},billingSearchIcon:{marginLeft:12,marginRight:8,color:'#94A3B8',fontSize:14},billingSearchInput:{flex:1,fontSize:13,outlineStyle:'none' as any,color:'#334155'},billingResultsRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:15},billingResultsTxt:{fontSize:13,color:'#64748B',fontWeight:'500'},billingDownloadBtn:{flexDirection:'row',alignItems:'center'},billingDownloadTxt:{fontSize:13,fontWeight:'800',color:'#1E293B'},tableScroll:{backgroundColor:'#FFF'},tableContainer:{minWidth:1000,flexDirection:'column'},tableHeader:{flexDirection:'row',paddingVertical:16,paddingHorizontal:15,backgroundColor:'#FAFAFA',borderTopWidth:1,borderBottomWidth:1,borderColor:'#E2E8F0'},tableColHeader:{fontSize:12,fontWeight:'800',color:'#334155'},tableRow:{flexDirection:'row',paddingVertical:20,paddingHorizontal:15,borderBottomWidth:1,borderBottomColor:'#F1F5F9',alignItems:'center'},tableRowSelected:{backgroundColor:'#F4F7FB'},tableColCheck:{width:50},tableColTxt:{fontSize:13,color:'#475569'},tableColTxtSub:{fontSize:11,color:'#94A3B8',marginTop:4},tableColTxtBold:{fontSize:13,fontWeight:'800',color:'#1E293B'},tableLinkTxt:{fontSize:13,color:'#64748B',textDecorationLine:'underline',fontWeight:'600'},billingPaginationRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:25},balanceCard:{backgroundColor:'#FFF',borderRadius:12,borderWidth:1,borderColor:'#E2E8F0',padding:24,minHeight:200},balanceLabel:{fontSize:13,fontWeight:'700',color:'#64748B',marginBottom:10},balanceAmt:{fontSize:28,fontWeight:'900',color:'#1E293B',marginBottom:5},balanceDesc:{fontSize:13,color:'#64748B'},balanceLink:{fontSize:13,color:'#2563EB',fontWeight:'500'},addPaymentCard:{flexDirection:'row',alignItems:'center',padding:20,borderWidth:1,borderColor:'#E2E8F0',borderRadius:8,backgroundColor:'#FFF',maxWidth:600},addPaymentPlus:{fontSize:20,color:'#047857',fontWeight:'400',marginRight:15,marginTop:-2},addPaymentTxt:{fontSize:15,fontWeight:'800',color:'#1E293B'},ongoingTableWrapper:{borderWidth:1,borderColor:'#E2E8F0',borderRadius:8,backgroundColor:'#FFF',overflow:'hidden'},ongoingTableHeader:{flexDirection:'row',paddingVertical:16,paddingHorizontal:20,backgroundColor:'#FAFAFA',borderBottomWidth:1,borderBottomColor:'#E2E8F0'},ongoingEmptyState:{paddingVertical:80,alignItems:'center',justifyContent:'center'},ongoingEmptyTitle:{fontSize:18,fontWeight:'800',color:'#1E293B',marginBottom:15},ongoingEmptyIllustration:{fontSize:40},authBtnText:{color:'#FFF',fontSize:16,fontWeight:'800'},guestTitle:{fontSize:24,fontWeight:'900',color:'#1E293B',marginBottom:10,textAlign:'center'},secSectionTitle:{fontSize:11,fontWeight:'900',color:'#64748B',marginBottom:15,letterSpacing:0.5},
  scrollSettings:{flexGrow:1,paddingBottom:150,paddingHorizontal:0} // 🔥 滚动核心：打通所有页面的向下滚动
});