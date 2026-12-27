// app/(tabs)/two.tsx (Modular AccountHubScreen: Fiverr-Style Profile UI/UX + Unified PillButton System + Desktop 2-Col Sticky Profile + Sign-Out Confirmation + Workspace Split Preserved)
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect, useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  AccountHubRouteMode,
  ADS_CACHE_KEY,
  BILLING_TABS,
  BUYER_WORKSPACE_VIEWS,
  formatMemberSince,
  generateCalendarGrid,
  getCatDoesStore,
  isViewAllowedForDesktop,
  monthNames,
  optimizeAvatarAsset,
  PROFILE_CACHE_KEY,
  PROFILE_VIEWS,
  SELLER_WORKSPACE_VIEWS,
  STANDARD_COUNTRIES,
  STANDARD_LANGUAGES,
  useIsDesktopWebSplit,
  validatePassword,
  WORKSPACE_VIEWS,
} from '../../components/profile/accountHelpers';
import {
  DesktopProfileSidebar,
  PillButton,
  ProfileMenuItem,
  SignOutConfirmModal,
} from '../../components/profile/ProfileUI';
import {
  AccountSecurityView,
  AccountSettingsView,
  BillingPaymentsView,
  BuyerProfileView,
  NotificationsView,
  PersonalInfoView,
  RoleSegmentedToggle,
} from '../../components/profile/ProfileViews';
import {
  AllJobsLocal,
  InviteSellersLocal,
  SellerEarningsLocal,
  SellerServicesLocal,
} from '../../components/profile/WorkspaceViews';
import SellerJobBoard from '../../components/seller/SellerJobBoard';
import {
  fetchSavedPackageIds,
  fetchSavedProviderIds,
  subscribeSavedChanges,
} from '../../lib/savedAndReviews';
import { supabase } from '../../lib/supabase';
import { FONT_SANS, useTheme } from '../../theme';

export type { AccountHubRouteMode };

const store = getCatDoesStore();

export function AccountHubScreen({ routeMode = 'profile' }: { routeMode?: AccountHubRouteMode }) {
  const { colors, isDark, setThemeMode } = useTheme();
  const { width } = useWindowDimensions();
  const isDesktopSplit = useIsDesktopWebSplit();
  const isWorkspaceDesktop = isDesktopSplit && routeMode === 'workspace';
  const isProfileDesktop = isDesktopSplit && routeMode === 'profile';

  const isCompactPhone = width > 0 && width < 390;
  const isWide = width >= 768;
  const toggleTrackHeight = isCompactPhone ? 30 : isWide ? 34 : 32;
  const { openView, t } = useLocalSearchParams<{ openView?: string; t?: string }>();
  const storeViewKey = routeMode === 'workspace' ? 'workspaceActiveView' : 'activeView';

  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savedTotalCount, setSavedTotalCount] = useState(0);
  const [uidCopied, setUidCopied] = useState(false);
  const [signOutModalVisible, setSignOutModalVisible] = useState(false);

  const loadSavedCounts = useCallback(async () => {
    try {
      const [provIds, pkgIds] = await Promise.all([
        fetchSavedProviderIds(),
        fetchSavedPackageIds(),
      ]);
      setSavedTotalCount(provIds.size + pkgIds.size);
    } catch {
      setSavedTotalCount(0);
    }
  }, []);

  const [role, _setRole] = useState<'buyer' | 'seller'>(store.role || 'buyer');
  const setRole = useCallback((val: 'buyer' | 'seller') => {
    store.setRole(val);
    _setRole(val);
  }, []);

  const [activeView, _setActiveView] = useState<string>(store[storeViewKey] || 'menu');
  const setActiveView = useCallback(
    (val: string) => {
      store[storeViewKey] = val;
      _setActiveView(val);
    },
    [storeViewKey]
  );

  const navigateToView = useCallback(
    (targetView: string) => {
      const normalized = targetView === 'billing' ? 'billing_payments' : targetView;
      if (isProfileDesktop && WORKSPACE_VIEWS.has(normalized)) {
        router.push({
          pathname: '/(tabs)/workspace' as any,
          params: { openView: normalized, t: String(Date.now()) },
        });
        return;
      }
      if (isWorkspaceDesktop && PROFILE_VIEWS.has(normalized)) {
        router.push({
          pathname: '/(tabs)/two',
          params: { openView: normalized, t: String(Date.now()) },
        });
        return;
      }
      setActiveView(normalized);
    },
    [isProfileDesktop, isWorkspaceDesktop, setActiveView]
  );

  const lastHandledParamRef = useRef<string>('');

  useEffect(() => {
    const unsubscribeRole = store.subscribe((nextRole: 'buyer' | 'seller') => {
      _setRole(nextRole);
      if (isDesktopSplit) {
        const curView = store[storeViewKey] || 'menu';
        if (!isViewAllowedForDesktop(routeMode, nextRole, curView)) {
          store[storeViewKey] = 'menu';
          _setActiveView('menu');
        }
      }
    });
    return unsubscribeRole;
  }, [isDesktopSplit, routeMode, storeViewKey]);

  useEffect(() => {
    if (!isDesktopSplit || activeView === 'menu') return;
    if (!isViewAllowedForDesktop(routeMode, role, activeView)) {
      setActiveView('menu');
    }
  }, [isDesktopSplit, routeMode, role, activeView, setActiveView]);

  useEffect(() => {
    store.viewListeners = store.viewListeners || [];
    const listener = (v: string) => {
      if (!v) return;
      const normalized = v === 'billing' ? 'billing_payments' : v;
      if (isDesktopSplit) {
        const curRole: 'buyer' | 'seller' = store.role || 'buyer';
        if (!isViewAllowedForDesktop(routeMode, curRole, normalized)) return;
      }
      _setActiveView(normalized);
    };
    store.viewListeners.push(listener);
    return () => {
      store.viewListeners = store.viewListeners.filter((x: any) => x !== listener);
    };
  }, [isDesktopSplit, routeMode]);

  const [serviceStatusTab, _setServiceStatusTab] = useState(store.serviceStatusTab || 'ACTIVE');
  const setServiceStatusTab = (val: string) => {
    store.serviceStatusTab = val;
    _setServiceStatusTab(val);
  };

  const navigation = useNavigation();
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authFeedback, setAuthFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [isAdminStaff, setIsAdminStaff] = useState(false);
  const authEmailRef = useRef<any>(null);
  const authPasswordRef = useRef<any>(null);

  const unlockWebInput = (el: any) => {
    if (Platform.OS === 'web' && typeof el?.removeAttribute === 'function') {
      el.removeAttribute('readonly');
    }
  };

  useEffect(() => {
    if (Platform.OS !== 'web' || loading || user) return;
    const applyAntiAutofill = (el: any, fieldName: string, autoCompleteVal: string) => {
      if (!el || typeof el.setAttribute !== 'function') return;
      el.setAttribute('name', fieldName);
      el.setAttribute('autocomplete', autoCompleteVal);
      el.setAttribute('readonly', 'readonly');
      el.setAttribute('data-lpignore', 'true');
      el.setAttribute('data-1p-ignore', 'true');
      el.setAttribute('data-form-type', 'other');
    };
    const raf = requestAnimationFrame(() => {
      applyAntiAutofill(authEmailRef.current, 'five_min_hub_email_entry', 'off');
      applyAntiAutofill(authPasswordRef.current, 'five_min_hub_pass_entry', 'new-password');
    });
    return () => cancelAnimationFrame(raf);
  }, [loading, user]);

  useFocusEffect(
    useCallback(() => {
      const latestRole: 'buyer' | 'seller' = store.role || 'buyer';
      _setRole(latestRole);
      if (store.serviceStatusTab) _setServiceStatusTab(store.serviceStatusTab);
      loadSavedCounts();

      if (openView) {
        const normalized = openView === 'billing' ? 'billing_payments' : String(openView);
        const sig = `${routeMode}::${isDesktopSplit ? 'd' : 'm'}::${normalized}::${t || ''}`;
        if (isProfileDesktop && WORKSPACE_VIEWS.has(normalized)) {
          if (lastHandledParamRef.current !== sig) {
            lastHandledParamRef.current = sig;
            router.replace({
              pathname: '/(tabs)/workspace' as any,
              params: { openView: normalized, t: t || String(Date.now()) },
            });
          }
          return;
        }
        if (isWorkspaceDesktop && PROFILE_VIEWS.has(normalized)) {
          if (lastHandledParamRef.current !== sig) {
            lastHandledParamRef.current = sig;
            router.replace({
              pathname: '/(tabs)/two',
              params: { openView: normalized, t: t || String(Date.now()) },
            });
          }
          return;
        }
        if (lastHandledParamRef.current !== sig) {
          lastHandledParamRef.current = sig;
          if (SELLER_WORKSPACE_VIEWS.has(normalized)) setRole('seller');
          else if (BUYER_WORKSPACE_VIEWS.has(normalized) || normalized === 'buyer_profile') {
            setRole('buyer');
          }
          setActiveView(normalized);
          return;
        }
      }

      const stored = store[storeViewKey] || 'menu';
      if (!isDesktopSplit || isViewAllowedForDesktop(routeMode, latestRole, stored)) {
        _setActiveView(stored);
      } else {
        store[storeViewKey] = 'menu';
        _setActiveView('menu');
      }
    }, [
      openView,
      t,
      routeMode,
      isDesktopSplit,
      isProfileDesktop,
      isWorkspaceDesktop,
      storeViewKey,
      loadSavedCounts,
      setActiveView,
      setRole,
    ])
  );

  useEffect(() => {
    const unsubscribe = (navigation as any).addListener('tabPress', () => {
      setActiveView('menu');
    });
    return unsubscribe;
  }, [navigation, setActiveView]);

  const [myServices, setMyServices] = useState<any[]>([]);
  const [receivedOrders, setReceivedOrders] = useState<any[]>([]);
  const [, setBoughtOrders] = useState<any[]>([]);
  const [metrics, setMetrics] = useState({ available: 0, clearing: 0, active: 0, toDate: 0, expenses: 0 });
  const [payoutModalVisible, setPayoutModalVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [serviceToDelete, setServiceToDelete] = useState<string | null>(null);
  const [acceptingOrders, setAcceptingOrders] = useState(true);
  const [togglingCustomOrder, setTogglingCustomOrder] = useState(false);
  const [selectedJobToInvite, setSelectedJobToInvite] = useState<any>(null);
  const [buyerName, setBuyerName] = useState('');
  const [buyerLangs, setBuyerLanguages] = useState('English');
  const [buyerCountry, setBuyerCountry] = useState('Malaysia');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [isSavingBuyerProfile, setIsSavingBuyerProfile] = useState(false);
  const [showBuyerCountryDropdown, setShowBuyerCountryDropdown] = useState(false);
  const [showBuyerLangDropdown, setShowBuyerLangDropdown] = useState(false);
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
  const [notifPrefs, setNotifPrefs] = useState({
    inbox_email: true,
    inbox_push: true,
    order_msg_email: true,
    order_msg_push: true,
    order_upd_email: true,
    order_upd_push: true,
    rating_email: true,
    rating_push: true,
    buyer_email: true,
    buyer_push: true,
    account_push: true,
    gig_push: true,
    other_email: true,
    realtime: true,
    sound: true,
  });
  const [billingTab, setBillingTab] = useState(BILLING_TABS[0]);
  const [billingSearch, setBillingSearch] = useState('');
  const [selectedInvoices, setSelectedInvoices] = useState<string[]>([]);
  const [billingFilterDate, setBillingFilterDate] = useState('Date range');
  const [billingFilterDoc, setBillingFilterDoc] = useState('Document');
  const [billingFilterCurrency, setBillingFilterCurrency] = useState('Currency');
  const [filterModal, setFilterModal] = useState<{
    visible: boolean;
    type: 'Date range' | 'Document' | 'Currency';
  }>({ visible: false, type: 'Date range' });
  const [dateRangeFrom, setDateRangeFrom] = useState('');
  const [dateRangeTo, setDateRangeTo] = useState('');
  const [showMonthDropdown, setShowMonthDropdown] = useState(false);
  const [activeDateInput, setActiveDateInput] = useState<'from' | 'to' | null>(null);
  const [calDate, setCalDate] = useState(new Date(2026, 11, 1));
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
  const [subInvoices, setSubInvoices] = useState<any[]>([]);
  const [cancelSubModalVisible, setCancelSubModalVisible] = useState(false);
  const [cancellingSub, setCancellingSub] = useState(false);
  const [globalAlert, setGlobalAlert] = useState<{
    visible: boolean;
    title: string;
    message: string;
    isSuccess: boolean;
  }>({ visible: false, title: '', message: '', isSuccess: false });

  const showCustomAlert = (title: string, message: string, isSuccess = false) => {
    setGlobalAlert({ visible: true, title, message, isSuccess });
  };

  const handleCopyUid = async () => {
    if (!user?.id) return;
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(user.id);
        setUidCopied(true);
        setTimeout(() => setUidCopied(false), 1800);
        return;
      } catch {}
    }
    showCustomAlert('Your UID', `Long-press to select:\n${user.id}`, true);
  };

  const loadSubscriptionReceipts = useCallback(async (uid: string, profData: any) => {
    let localList: any[] = [];
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(`5min_sub_invoices_${uid}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) localList = parsed;
        }
      } catch {}
    }
    if (localList.length === 0 && profData?.is_subscribed) {
      const planType = profData.subscription_plan === 'yearly' ? 'yearly' : 'monthly';
      const amt = planType === 'yearly' ? 468 : 49;
      localList = [
        {
          id: `INV-PRO-${String(uid).slice(0, 6).toUpperCase()}`,
          date: new Date().toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }),
          type: 'Subscription Receipt',
          service:
            planType === 'yearly'
              ? '5minute Pro Plan Subscription (Yearly · 365 Days)'
              : '5minute Pro Plan Subscription (Monthly · 30 Days)',
          order: `SUB-${planType.toUpperCase()}`,
          currency: 'MYR',
          total: amt.toFixed(2),
          isSubscriptionInvoice: true,
        },
      ];
    }
    setSubInvoices(localList);
  }, []);

  const fetchCoreData = async () => {
    setLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        setUser(null);
        setProfile(null);
        setIsAdminStaff(false);
        setSavedTotalCount(0);
        setLoading(false);
        return;
      }
      setUser(session.user);
      const currentUserId = session.user.id;
      const userEmailLower = session.user.email?.toLowerCase() || '';
      if (userEmailLower === 'cosmoseedssg@gmail.com') {
        setIsAdminStaff(true);
      } else {
        const { data: roleData } = await supabase
          .from('admin_roles')
          .select('role')
          .eq('email', userEmailLower)
          .maybeSingle();
        setIsAdminStaff(!!roleData?.role);
      }

      const { data: pData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', currentUserId)
        .maybeSingle();
      if (pData) {
        setProfile(pData);
        setAcceptingOrders(pData.accepting_custom_orders !== false);
        const dName = pData.display_name || pData.full_name || '';
        setBillName(dName);
        setBuyerName(dName);
        if (pData.speak_language) setBuyerLanguages(pData.speak_language);
        if (pData.country) {
          const baseCountry = pData.country.split('·')[0].trim();
          setBillCountry(baseCountry || 'Malaysia');
          setBuyerCountry(baseCountry || 'Malaysia');
        }
        await loadSubscriptionReceipts(currentUserId, pData);
      }

      const { data: rawOrders, error } = await supabase
        .from('orders')
        .select(`*, service:services(title, image_urls, price_lite)`)
        .or(`seller_id.eq.${currentUserId},buyer_id.eq.${currentUserId}`)
        .order('created_at', { ascending: false });

      if (!error && rawOrders) {
        const profileIds = new Set<string>();
        rawOrders.forEach((o: any) => {
          if (o.buyer_id) profileIds.add(o.buyer_id);
          if (o.seller_id) profileIds.add(o.seller_id);
        });
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, full_name, display_name, avatar_url')
          .in('id', Array.from(profileIds));
        const profileMap: Record<string, any> = {};
        if (profilesData) {
          profilesData.forEach((p: any) => {
            profileMap[p.id] = p;
          });
        }

        const enrichedOrders = rawOrders.map((o: any) => ({
          ...o,
          buyer: profileMap[o.buyer_id] || null,
          seller: profileMap[o.seller_id] || null,
        }));
        const bOrders = enrichedOrders.filter((o: any) => o.buyer_id === currentUserId);
        const rOrders = enrichedOrders.filter((o: any) => o.seller_id === currentUserId);
        setBoughtOrders(bOrders);
        setReceivedOrders(rOrders);

        let activeAmt = 0,
          clearingAmt = 0,
          availableAmt = 0,
          totalEarnedAmt = 0,
          expensesAmt = 0;
        const now = new Date().getTime();
        rOrders.forEach((o: any) => {
          const netPrice =
            Number(o.seller_net_payout) ||
            Number(o.base_amount) ||
            Number(o.price_paid) ||
            Number(o.service?.price_lite) ||
            0;
          const orderStatus = (o.status || '').toLowerCase();
          if (orderStatus === 'in_progress' || orderStatus === 'pending' || orderStatus === 'delivered') {
            activeAmt += netPrice;
          } else if (orderStatus === 'completed') {
            totalEarnedAmt += netPrice;
            const daysPassed =
              (now - new Date(o.updated_at || o.created_at).getTime()) / (1000 * 3600 * 24);
            if (daysPassed < 7) clearingAmt += netPrice;
            else availableAmt += netPrice;
          }
        });
        bOrders.forEach((o: any) => {
          const price = Number(o.price_paid) || Number(o.service?.price_lite) || 0;
          if ((o.status || '').toLowerCase() === 'completed') expensesAmt += price;
        });
        setMetrics({
          available: availableAmt,
          clearing: clearingAmt,
          active: activeAmt,
          toDate: totalEarnedAmt,
          expenses: expensesAmt,
        });
      }

      const { data: svcs } = await supabase
        .from('services')
        .select('*')
        .eq('seller_id', currentUserId)
        .order('created_at', { ascending: false });
      setMyServices(svcs || []);
      await loadSavedCounts();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchCoreData();
    const unsubSaved = subscribeSavedChanges(() => loadSavedCounts());
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) fetchCoreData();
      else {
        setUser(null);
        setProfile(null);
        setIsAdminStaff(false);
        setSavedTotalCount(0);
        setAuthEmail('');
        setAuthPassword('');
      }
    });
    return () => {
      unsubSaved();
      subscription.unsubscribe();
    };
  }, [loadSavedCounts]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchCoreData();
  }, []);

  const handleConfirmCancelSubscription = async () => {
    if (!user?.id) return;
    setCancelSubModalVisible(false);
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
        .eq('id', user.id);
      if (error) {
        const { error: fallbackErr } = await supabase
          .from('profiles')
          .update({ is_subscribed: false, license_verified: false })
          .eq('id', user.id);
        if (fallbackErr) throw fallbackErr;
      }
      try {
        await supabase
          .from('active_ads')
          .update({ is_active: false, is_subscribed: false })
          .eq('seller_id', user.id);
      } catch {}
      delete store[PROFILE_CACHE_KEY];
      delete store[ADS_CACHE_KEY];
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        try {
          window.localStorage.removeItem(PROFILE_CACHE_KEY);
          window.localStorage.removeItem(ADS_CACHE_KEY);
        } catch {}
      }
      setProfile((prev: any) => ({
        ...(prev || {}),
        is_subscribed: false,
        license_verified: false,
        subscription_plan: 'free',
        subscription_expires_at: null,
      }));
      showCustomAlert(
        'Subscription Cancelled',
        'Your Pro subscription has been cancelled and your account has reverted to the Free Plan.',
        true
      );
    } catch (err: any) {
      showCustomAlert('Cancel Failed', err.message);
    } finally {
      setCancellingSub(false);
    }
  };

  const handlePickBuyerAvatar = async () => {
    if (!user?.id || uploadingAvatar) return;
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.6,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
        showCustomAlert('File Too Large', 'Profile photo must be under 5 MB.');
        return;
      }
      setUploadingAvatar(true);
      const fileName = `buyer_avatar_${user.id}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`;
      const blob = await optimizeAvatarAsset(asset, 480);
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, blob, { contentType: 'image/jpeg', upsert: true });
      if (uploadError) throw uploadError;
      const { data: pubData } = supabase.storage.from('avatars').getPublicUrl(fileName);
      const publicUrl = pubData?.publicUrl;
      if (!publicUrl) throw new Error('Could not retrieve uploaded photo URL.');
      const { error: dbError } = await supabase
        .from('profiles')
        .upsert({ id: user.id, avatar_url: publicUrl });
      if (dbError) throw dbError;
      setProfile((prev: any) => ({ ...(prev || { id: user.id }), avatar_url: publicUrl }));
      if (store[PROFILE_CACHE_KEY]?.id === user.id) {
        store[PROFILE_CACHE_KEY] = { ...store[PROFILE_CACHE_KEY], avatar_url: publicUrl };
      }
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        try {
          const raw = window.localStorage.getItem(PROFILE_CACHE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.id === user.id) {
              window.localStorage.setItem(
                PROFILE_CACHE_KEY,
                JSON.stringify({ ...parsed, avatar_url: publicUrl })
              );
            }
          }
        } catch {}
      }
      showCustomAlert('Success', 'Profile photo updated!', true);
    } catch (err: any) {
      showCustomAlert('Upload Failed', err?.message || 'Could not upload photo. Please try again.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveBuyerProfile = async () => {
    Keyboard.dismiss();
    setIsSavingBuyerProfile(true);
    try {
      const { error } = await supabase.from('profiles').upsert({
        id: user.id,
        display_name: buyerName,
        full_name: buyerName,
        speak_language: buyerLangs,
        country: buyerCountry,
      });
      if (error) throw error;
      setProfile({
        ...profile,
        display_name: buyerName,
        full_name: buyerName,
        speak_language: buyerLangs,
        country: buyerCountry,
      });
      showCustomAlert('Success', 'Profile updated.', true);
    } catch (e: any) {
      showCustomAlert('Update Failed', e.message);
    } finally {
      setIsSavingBuyerProfile(false);
    }
  };

  const handleSelectRole = (nextRole: 'buyer' | 'seller') => {
    if (nextRole === role) return;
    setRole(nextRole);
    setActiveView('menu');
  };

  const openEditModal = (f: 'name' | 'email' | 'visibility', val: string) => {
    setEditField(f);
    setEditValue(val);
    setEditModalVisible(true);
  };

  const isDeactivated = profile?.account_status === 'deactivated';

  const confirmStatusChange = async () => {
    setIsUpdatingStatus(true);
    const nextStatus = isDeactivated ? 'active' : 'deactivated';
    try {
      await supabase.from('profiles').upsert({ id: user.id, account_status: nextStatus });
      setProfile({ ...profile, account_status: nextStatus });
      setStatusModalVisible(false);
      showCustomAlert('Success', `Account ${nextStatus}.`, true);
    } catch (e: any) {
      showCustomAlert('Error', e.message);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const savePersonalInfo = async () => {
    if (!editField || (!editValue.trim() && editField !== 'visibility')) return;
    setIsSavingInfo(true);
    try {
      if (editField === 'name') {
        await supabase.from('profiles').upsert({ id: user.id, full_name: editValue, display_name: editValue });
        setProfile({ ...profile, full_name: editValue, display_name: editValue });
      } else if (editField === 'email') {
        await supabase.auth.updateUser({ email: editValue });
        showCustomAlert('Verification Sent', 'Please check your new email inbox.', true);
      } else if (editField === 'visibility') {
        await supabase.from('profiles').upsert({ id: user.id, visibility: editValue });
        setProfile({ ...profile, visibility: editValue });
      }
      setEditModalVisible(false);
    } catch (e: any) {
      showCustomAlert('Update Failed', e.message);
    } finally {
      setIsSavingInfo(false);
    }
  };

  const handleChangePassword = async () => {
    Keyboard.dismiss();
    if (!currentPassword || !newPassword || !confirmPassword) {
      return showCustomAlert('Error', 'Please fill in all password fields.');
    }
    if (newPassword !== confirmPassword) {
      return showCustomAlert('Error', 'New passwords do not match.');
    }
    if (!validatePassword(newPassword)) {
      return showCustomAlert('Weak Password', '8+ chars, upper, lower, numbers required.');
    }
    setIsUpdatingPassword(true);
    try {
      await supabase.auth.updateUser({ password: newPassword });
      showCustomAlert('Success', 'Password updated.', true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (e: any) {
      showCustomAlert('Update Failed', e.message);
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleToggleCustomOrders = async (v: boolean) => {
    setAcceptingOrders(v);
    setTogglingCustomOrder(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session) {
        const { error } = await supabase
          .from('profiles')
          .upsert({ id: session.user.id, accepting_custom_orders: v });
        if (error) throw error;
        setProfile((prev: any) => (prev ? { ...prev, accepting_custom_orders: v } : prev));
      }
    } catch {
      setAcceptingOrders(!v);
    } finally {
      setTogglingCustomOrder(false);
    }
  };

  const confirmDelete = async () => {
    if (!serviceToDelete) return;
    setLoading(true);
    setDeleteModalVisible(false);
    try {
      await supabase.from('services').delete().eq('id', serviceToDelete);
      fetchCoreData();
    } catch (err: any) {
      showCustomAlert('Delete Error', err.message);
      setLoading(false);
    } finally {
      setServiceToDelete(null);
    }
  };

  const handleAuth = async () => {
    setAuthFeedback(null);
    const cleanEmail = authEmail.trim();
    if (!cleanEmail || !authPassword) {
      setAuthFeedback({ type: 'error', text: '⚠️ Please enter both email address and password.' });
      return;
    }
    Keyboard.dismiss();
    setAuthLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: authPassword,
      });
      if (error) {
        setAuthFeedback({ type: 'error', text: `❌ ${error.message}` });
        return;
      }
      if (data?.user) {
        let activeUser = data.user;
        try {
          const { data: freshRes } = await supabase.auth.getUser();
          if (freshRes?.user?.id === data.user.id) activeUser = freshRes.user;
        } catch {}
        const meta = activeUser.user_metadata || {};
        const rawRole = String(meta.signup_role || '').toLowerCase();
        const isProvider = rawRole === 'seller' || rawRole === 'provider';
        setRole(isProvider ? 'seller' : 'buyer');
        setAuthEmail('');
        setAuthPassword('');

        if (isProvider) {
          const hasExplicitDone = meta.provider_onboarding_done === true;
          const hasExplicitPending = meta.provider_onboarding_done === false;
          let hasFilledLegacyProfile = false;
          if (!hasExplicitDone && !hasExplicitPending) {
            try {
              const { data: prof } = await supabase
                .from('profiles')
                .select('title, primary_category')
                .eq('id', activeUser.id)
                .maybeSingle();
              hasFilledLegacyProfile = Boolean(
                String(prof?.title || '').trim() && String(prof?.primary_category || '').trim()
              );
            } catch {}
          }
          if (!hasExplicitDone && (hasExplicitPending || !hasFilledLegacyProfile)) {
            router.replace('/become-seller?onboarding=1' as any);
            return;
          }
        }
        if (Platform.OS === 'web') router.replace('/(tabs)/search' as any);
      }
    } catch (err: any) {
      setAuthFeedback({ type: 'error', text: `❌ ${err.message || 'Network error'}` });
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setSignOutModalVisible(false);
    try {
      await supabase.auth.signOut();
    } catch {}
    setUser(null);
    setProfile(null);
    setIsAdminStaff(false);
    setSavedTotalCount(0);
    setAuthFeedback(null);
    setAuthEmail('');
    setAuthPassword('');
    setActiveView('menu');
    store.activeView = 'menu';
    store.workspaceActiveView = 'menu';
    setRole('buyer');
    delete store[PROFILE_CACHE_KEY];
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(PROFILE_CACHE_KEY);
      } catch {}
      router.replace('/' as any);
    }
  };

  const changeMonthClick = (offset: number) => {
    setCalDate(new Date(calDate.getFullYear(), calDate.getMonth() + offset, 1));
  };

  const hairline = isDark ? colors.border : '#E4E5E7';
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#62646A';
  const cardBg = isDark ? colors.surface : '#FFFFFF';
  const displayName = profile?.display_name || profile?.full_name || user?.email?.split('@')[0] || 'User';
  const shortUid = user?.id ? String(user.id).slice(0, 8).toUpperCase() : '';

  const isSubscribed = !!profile?.is_subscribed;
  const planTierLabel = profile?.subscription_plan === 'yearly' ? 'Yearly Pro' : 'Monthly Pro';
  const planPriceText = profile?.subscription_plan === 'yearly' ? 'MYR 468.00 / yr' : 'MYR 49.00 / mo';

  let daysRemaining = 0;
  let expiresDateText = '';
  if (isSubscribed) {
    if (profile?.subscription_expires_at) {
      const expMs = new Date(profile.subscription_expires_at).getTime();
      daysRemaining = Math.max(0, Math.ceil((expMs - Date.now()) / (1000 * 60 * 60 * 24)));
      expiresDateText = new Date(expMs).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } else {
      daysRemaining = 30;
      expiresDateText = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    }
  }

  const adminCompactButton = isAdminStaff ? (
    <TouchableOpacity
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel="Open Admin Control Panel"
      style={[
        styles.adminCompactBtn,
        {
          height: toggleTrackHeight,
          borderRadius: toggleTrackHeight / 2,
          paddingHorizontal: isCompactPhone ? 10 : isWide ? 14 : 11,
          borderColor: isDark ? 'rgba(253, 203, 2, 0.55)' : '#27272A',
        },
        Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
      ]}
      onPress={() => router.push('/admin')}
    >
      <Text
        style={[
          styles.adminCompactBtnTxt,
          { fontSize: isCompactPhone ? 10.5 : isWide ? 12 : 11 },
        ]}
        numberOfLines={1}
      >
        {isWide ? '🛡️ Admin Panel' : '🛡️ Admin'}
      </Text>
    </TouchableOpacity>
  ) : null;

  if (loading && !refreshing) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: isDark ? colors.bg : '#FFFFFF' }]}>
        <ActivityIndicator size="large" color="#FDCB02" style={{ marginTop: 50 }} />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: isDark ? colors.bg : '#FFFFFF' }]}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex1}>
          <ScrollView
            contentContainerStyle={[
              styles.loginContainer,
              { backgroundColor: isDark ? colors.bg : '#FFFFFF' },
            ]}
            keyboardShouldPersistTaps="handled"
          >
            <View
              style={[
                styles.loginCard,
                { backgroundColor: cardBg, borderColor: hairline },
                !isDark && styles.softCardShadow,
              ]}
            >
              <View style={styles.brandBox}>
                <View style={styles.brandBadge}>
                  <Text style={styles.brandEmoji}>⚡️</Text>
                </View>
                <Text style={[styles.brandTitle, { color: primaryText }]}>Welcome to 5minute.</Text>
                <Text style={[styles.brandSub, { color: secondaryText }]}>
                  Sign in to manage your profile, orders, and services.
                </Text>
              </View>

              {authFeedback ? (
                <View
                  style={{
                    backgroundColor: authFeedback.type === 'success' ? '#ECFDF5' : '#FFF1F2',
                    borderColor: authFeedback.type === 'success' ? '#10B981' : '#F43F5E',
                    borderWidth: 1,
                    borderRadius: 10,
                    padding: 14,
                    marginBottom: 20,
                  }}
                >
                  <Text
                    style={{
                      color: authFeedback.type === 'success' ? '#065F46' : '#BE123C',
                      fontSize: 13,
                      fontWeight: '600',
                      lineHeight: 19,
                    }}
                  >
                    {authFeedback.text}
                  </Text>
                </View>
              ) : null}

              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: primaryText }]}>Email Address</Text>
                <TextInput
                  ref={authEmailRef}
                  style={[
                    styles.input,
                    {
                      backgroundColor: isDark ? colors.bg : '#FFFFFF',
                      borderColor: colors.borderStrong,
                      color: primaryText,
                    },
                  ]}
                  placeholder="you@example.com"
                  placeholderTextColor="#95979D"
                  value={authEmail}
                  onChangeText={(val) => {
                    setAuthEmail(val);
                    if (authFeedback) setAuthFeedback(null);
                  }}
                  onFocus={() => unlockWebInput(authEmailRef.current)}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  autoComplete="off"
                  textContentType="none"
                  importantForAutofill="no"
                  {...(Platform.OS === 'web'
                    ? ({ onPointerDown: () => unlockWebInput(authEmailRef.current) } as any)
                    : {})}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: primaryText }]}>Password</Text>
                <TextInput
                  ref={authPasswordRef}
                  style={[
                    styles.input,
                    {
                      backgroundColor: isDark ? colors.bg : '#FFFFFF',
                      borderColor: colors.borderStrong,
                      color: primaryText,
                    },
                  ]}
                  placeholder="••••••••"
                  placeholderTextColor="#95979D"
                  value={authPassword}
                  onChangeText={(val) => {
                    setAuthPassword(val);
                    if (authFeedback) setAuthFeedback(null);
                  }}
                  onFocus={() => unlockWebInput(authPasswordRef.current)}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="new-password"
                  textContentType="none"
                  importantForAutofill="no"
                  returnKeyType="go"
                  onSubmitEditing={handleAuth}
                  {...(Platform.OS === 'web'
                    ? ({ onPointerDown: () => unlockWebInput(authPasswordRef.current) } as any)
                    : {})}
                />
              </View>

              <PillButton
                title="Sign In"
                variant="brand"
                size="lg"
                fullWidth
                loading={authLoading}
                isDark={isDark}
                onPress={handleAuth}
                style={{ marginTop: 8 }}
              />
              <PillButton
                title="Create Account"
                variant="outline"
                size="lg"
                fullWidth
                disabled={authLoading}
                isDark={isDark}
                onPress={() => {
                  setAuthFeedback(null);
                  router.push('/auth?mode=signup' as any);
                }}
                style={{ marginTop: 10 }}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: isDark ? colors.bg : '#FFFFFF' }]}>
      <View
        style={[
          styles.container,
          isDesktopSplit && styles.containerDesktop,
          { backgroundColor: isDark ? colors.bg : '#FFFFFF' },
        ]}
      >
        {/* Header: Workspace Desktop vs Mobile/Tablet (Desktop Profile uses 2-col sidebar directly on menu) */}
        {isWorkspaceDesktop && activeView === 'all_jobs' ? (
          <View style={{ height: 10 }} />
        ) : isWorkspaceDesktop ? (
          <View
            style={[
              styles.workspaceHeaderWrap,
              { backgroundColor: isDark ? colors.bg : '#FFFFFF', borderBottomColor: hairline },
            ]}
          >
            <View style={{ flex: 1, minWidth: 0, paddingRight: 16 }}>
              <Text style={[styles.workspaceTitle, { color: primaryText }]}>
                {role === 'buyer' ? 'Buyer' : 'Provider'}
              </Text>
              <Text style={[styles.workspaceSub, { color: secondaryText }]}>
                {role === 'buyer'
                  ? 'Post jobs, compare providers, and manage your saved listings.'
                  : 'Manage your services, job leads, earnings, and promotions.'}
              </Text>
            </View>
            <RoleSegmentedToggle
              role={role}
              onSelectRole={handleSelectRole}
              isDark={isDark}
              isCompactPhone={false}
              isWide={true}
            />
          </View>
        ) : isProfileDesktop ? null : (
          <View
            style={[
              styles.profileHeaderWrap,
              { backgroundColor: isDark ? colors.bg : '#FFFFFF', borderBottomColor: hairline },
            ]}
          >
            <View style={styles.profileHeaderRow}>
              <TouchableOpacity
                activeOpacity={role === 'buyer' ? 0.78 : 1}
                disabled={role !== 'buyer' || uploadingAvatar}
                accessibilityRole={role === 'buyer' ? 'button' : 'image'}
                accessibilityLabel={role === 'buyer' ? 'Upload profile photo' : 'Profile avatar'}
                onPress={role === 'buyer' ? handlePickBuyerAvatar : undefined}
                style={[
                  styles.avatarWrap,
                  isCompactPhone && { marginRight: 10 },
                  role === 'buyer' && Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
                ]}
              >
                <View
                  style={[
                    styles.avatarPlaceholder,
                    isCompactPhone && { width: 52, height: 52, borderRadius: 26 },
                    { backgroundColor: colors.brandSoft, borderColor: colors.brand },
                  ]}
                >
                  {uploadingAvatar ? (
                    <ActivityIndicator size="small" color="#18181B" />
                  ) : profile?.avatar_url ? (
                    <Image source={{ uri: profile.avatar_url }} style={styles.avatarImg} />
                  ) : (
                    <Text style={{ fontSize: isCompactPhone ? 20 : 24 }}>⚡️</Text>
                  )}
                </View>
                <View
                  style={[styles.onlineStatusDot, { borderColor: isDark ? colors.bg : '#FFFFFF' }]}
                />
              </TouchableOpacity>

              <View style={styles.headerIdentityCol}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text
                    style={[
                      styles.userName,
                      isCompactPhone && { fontSize: 17 },
                      { color: primaryText },
                    ]}
                    numberOfLines={1}
                  >
                    {displayName}
                  </Text>
                  {isSubscribed ? (
                    <View style={[styles.proTagHeader, { paddingHorizontal: 7, paddingVertical: 2 }]}>
                      <Text style={[styles.proTagHeaderTxt, { fontSize: 9.5 }]}>👑 PRO</Text>
                    </View>
                  ) : null}
                </View>
                <Text
                  style={[
                    styles.userEmail,
                    isCompactPhone && { fontSize: 12 },
                    { color: secondaryText },
                  ]}
                  numberOfLines={1}
                >
                  {user?.email}
                </Text>
                {shortUid ? (
                  <TouchableOpacity
                    onPress={handleCopyUid}
                    activeOpacity={0.7}
                    style={{ marginTop: 4, alignSelf: 'flex-start' }}
                  >
                    <Text
                      selectable
                      style={{
                        fontFamily: FONT_SANS,
                        fontSize: 11.5,
                        color: uidCopied ? '#15803D' : secondaryText,
                      }}
                    >
                      UID: {shortUid} · {uidCopied ? '✓ Copied' : 'Copy'}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>

            <View style={styles.mobileHeaderActionRow}>
              {adminCompactButton}
              <RoleSegmentedToggle
                role={role}
                onSelectRole={handleSelectRole}
                isDark={isDark}
                isCompactPhone={isCompactPhone}
                isWide={isWide}
              />
            </View>
          </View>
        )}

        <View style={{ flex: 1, width: '100%' }}>
          {activeView === 'menu' && (
            <ScrollView
              style={styles.flexScroll}
              contentContainerStyle={styles.scrollSettings}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FDCB02" />
              }
            >
              {/* 1. Desktop Role Tab (Buyer / Provider) */}
              {isWorkspaceDesktop &&
                (role === 'buyer' ? (
                  <View
                    style={[
                      styles.menuCard,
                      { backgroundColor: cardBg, borderColor: hairline, marginTop: 18 },
                    ]}
                  >
                    <ProfileMenuItem
                      colors={colors}
                      icon="📝"
                      title="Post a Job"
                      subtitle="Describe your task and get free quotes"
                      onPress={() => router.push('/post-brief')}
                    />
                    <ProfileMenuItem
                      colors={colors}
                      icon="📋"
                      title="All Jobs"
                      subtitle="Track your posted briefs and invitations"
                      onPress={() => setActiveView('all_jobs')}
                    />
                    <ProfileMenuItem
                      colors={colors}
                      icon="❤️"
                      title="Saved"
                      subtitle="Providers and packages you bookmarked"
                      badgeText={savedTotalCount > 0 ? String(savedTotalCount) : ''}
                      onPress={() => router.push('/saved')}
                      isLast
                    />
                  </View>
                ) : (
                  <View
                    style={[
                      styles.menuCard,
                      { backgroundColor: cardBg, borderColor: hairline, marginTop: 18 },
                    ]}
                  >
                    <ProfileMenuItem
                      colors={colors}
                      icon="👑"
                      title="Pro Subscription"
                      subtitle="Unlock WhatsApp Direct & verified badge"
                      badgeText={isSubscribed ? 'ACTIVE' : 'UNLOCK WA'}
                      onPress={() => router.push('/upgrade-pro')}
                    />
                    <ProfileMenuItem
                      colors={colors}
                      icon="📢"
                      title="My Ads Manager"
                      subtitle="Promote your services with banners & boosts"
                      badgeText="BANNERS & BOOST"
                      onPress={() => router.push('/my-ads')}
                    />
                    <ProfileMenuItem
                      colors={colors}
                      icon="📌"
                      title="Job Board (Leads)"
                      subtitle="Browse local buyer requests"
                      onPress={() => setActiveView('seller_job_board')}
                    />
                    <ProfileMenuItem
                      colors={colors}
                      icon="⚡️"
                      title="Manage Services"
                      subtitle="Edit packages, pricing, and status"
                      onPress={() => setActiveView('seller_services')}
                    />
                    <ProfileMenuItem
                      colors={colors}
                      icon="💰"
                      title="Earnings"
                      subtitle="Withdraw funds and view payout history"
                      onPress={() => setActiveView('seller_earnings')}
                      isLast
                    />
                  </View>
                ))}

              {/* 2. Desktop Profile Tab: Classic Fiverr 2-Column Layout (Role toggle stays in Workspace tab per original rule) */}
              {isProfileDesktop && (
                <View style={styles.fiverrDesktopLayout}>
                  <DesktopProfileSidebar
                    role={role}
                    displayName={displayName}
                    email={user?.email || ''}
                    shortUid={shortUid}
                    uidCopied={uidCopied}
                    onCopyUid={handleCopyUid}
                    avatarUrl={profile?.avatar_url}
                    uploadingAvatar={uploadingAvatar}
                    onPickAvatar={role === 'buyer' ? handlePickBuyerAvatar : undefined}
                    isSubscribed={isSubscribed}
                    isDeactivated={isDeactivated}
                    visibility={profile?.visibility || 'Online'}
                    country={buyerCountry}
                    languages={buyerLangs}
                    memberSince={formatMemberSince(user?.created_at)}
                    onEditProfile={() =>
                      role === 'buyer'
                        ? setActiveView('buyer_profile')
                        : router.push('/become-seller')
                    }
                    colors={colors}
                    isDark={isDark}
                  />

                  <View style={styles.fiverrMainCol}>
                    <View style={styles.fiverrMainHeader}>
                      <View>
                        <Text style={[styles.workspaceTitle, { color: primaryText, fontSize: 28 }]}>
                          Account &amp; Profile
                        </Text>
                        <Text style={[styles.workspaceSub, { color: secondaryText }]}>
                          Manage your public identity, preferences, security, and billing.
                        </Text>
                      </View>
                      {adminCompactButton}
                    </View>

                    <Text style={[styles.groupHeading, { color: primaryText, marginTop: 22 }]}>
                      Profile
                    </Text>
                    <View
                      style={[
                        styles.menuCard,
                        { backgroundColor: cardBg, borderColor: hairline },
                        !isDark && styles.softCardShadow,
                      ]}
                    >
                      {role === 'buyer' ? (
                        <ProfileMenuItem
                          colors={colors}
                          icon="👤"
                          title="Buyer Profile"
                          subtitle="Update your display name, photo, languages, and country"
                          onPress={() => setActiveView('buyer_profile')}
                          isLast
                        />
                      ) : (
                        <ProfileMenuItem
                          colors={colors}
                          icon="🪪"
                          title="Provider Profile"
                          subtitle="Manage your public portfolio, title, and service category"
                          onPress={() => router.push('/become-seller')}
                          isLast
                        />
                      )}
                    </View>

                    <Text style={[styles.groupHeading, { color: primaryText }]}>
                      Settings &amp; Billing
                    </Text>
                    <View
                      style={[
                        styles.menuCard,
                        { backgroundColor: cardBg, borderColor: hairline },
                        !isDark && styles.softCardShadow,
                      ]}
                    >
                      <ProfileMenuItem
                        colors={colors}
                        icon="⚙️"
                        title="Account settings"
                        subtitle="Theme appearance, personal info, security, and notifications"
                        badgeText={isDark ? 'DARK' : 'LIGHT'}
                        onPress={() => setActiveView('account_settings')}
                      />
                      <ProfileMenuItem
                        colors={colors}
                        icon="💳"
                        title="Billing and payments"
                        subtitle="Invoices, billing details, balances, and payment methods"
                        onPress={() => setActiveView('billing_payments')}
                        isLast
                      />
                    </View>

                    <View style={[styles.fiverrSignOutRow, { borderTopColor: hairline }]}>
                      <View>
                        <Text style={[styles.sessionTitle, { color: primaryText }]}>Session</Text>
                        <Text style={[styles.sessionSub, { color: secondaryText }]}>
                          Signed in as {user?.email}
                        </Text>
                      </View>
                      <PillButton
                        title="Sign out"
                        icon="🚪"
                        variant="danger"
                        isDark={isDark}
                        onPress={() => setSignOutModalVisible(true)}
                      />
                    </View>
                  </View>
                </View>
              )}

              {/* 3. Mobile / Tablet / Native: Unified Grouped Card Menu */}
              {!isDesktopSplit && (
                <>
                  {role === 'buyer' ? (
                    <>
                      <Text style={[styles.groupHeading, { color: primaryText }]}>Buyer</Text>
                      <View style={[styles.menuCard, { backgroundColor: cardBg, borderColor: hairline }]}>
                        <ProfileMenuItem
                          colors={colors}
                          icon="📝"
                          title="Post a Job"
                          onPress={() => router.push('/post-brief')}
                        />
                        <ProfileMenuItem
                          colors={colors}
                          icon="📋"
                          title="All Jobs"
                          onPress={() => setActiveView('all_jobs')}
                        />
                        <ProfileMenuItem
                          colors={colors}
                          icon="❤️"
                          title="Saved"
                          badgeText={savedTotalCount > 0 ? String(savedTotalCount) : ''}
                          onPress={() => router.push('/saved')}
                        />
                        <ProfileMenuItem
                          colors={colors}
                          icon="👤"
                          title="Profile"
                          onPress={() => setActiveView('buyer_profile')}
                          isLast
                        />
                      </View>
                    </>
                  ) : (
                    <>
                      <Text style={[styles.groupHeading, { color: primaryText }]}>Provider</Text>
                      <View style={[styles.menuCard, { backgroundColor: cardBg, borderColor: hairline }]}>
                        <ProfileMenuItem
                          colors={colors}
                          icon="👑"
                          title="Pro Subscription"
                          badgeText={isSubscribed ? 'ACTIVE' : 'UNLOCK WA'}
                          onPress={() => router.push('/upgrade-pro')}
                        />
                        <ProfileMenuItem
                          colors={colors}
                          icon="📢"
                          title="My Ads Manager"
                          badgeText="BANNERS & BOOST"
                          onPress={() => router.push('/my-ads')}
                        />
                        <ProfileMenuItem
                          colors={colors}
                          icon="📌"
                          title="Job Board (Leads)"
                          onPress={() => setActiveView('seller_job_board')}
                        />
                        <ProfileMenuItem
                          colors={colors}
                          icon="🪪"
                          title="Provider Profile"
                          onPress={() => router.push('/become-seller')}
                        />
                        <ProfileMenuItem
                          colors={colors}
                          icon="⚡️"
                          title="Manage Services"
                          onPress={() => setActiveView('seller_services')}
                        />
                        <ProfileMenuItem
                          colors={colors}
                          icon="💰"
                          title="Earnings"
                          onPress={() => setActiveView('seller_earnings')}
                          isLast
                        />
                      </View>
                    </>
                  )}

                  <Text style={[styles.groupHeading, { color: primaryText }]}>Settings</Text>
                  <View style={[styles.menuCard, { backgroundColor: cardBg, borderColor: hairline }]}>
                    <ProfileMenuItem
                      colors={colors}
                      icon="⚙️"
                      title="Account settings"
                      badgeText={isDark ? 'DARK' : 'LIGHT'}
                      onPress={() => setActiveView('account_settings')}
                    />
                    <ProfileMenuItem
                      colors={colors}
                      icon="💳"
                      title="Billing and payments"
                      onPress={() => setActiveView('billing_payments')}
                      isLast
                    />
                  </View>

                  <View style={{ marginTop: 24 }}>
                    <PillButton
                      title="Sign out"
                      icon="🚪"
                      variant="danger"
                      fullWidth
                      isDark={isDark}
                      onPress={() => setSignOutModalVisible(true)}
                    />
                  </View>
                </>
              )}
            </ScrollView>
          )}

          {activeView === 'seller_job_board' && (
            <SellerJobBoard
              myServices={myServices}
              setActiveView={setActiveView}
              showCustomAlert={showCustomAlert}
            />
          )}
          {activeView === 'all_jobs' && (
            <AllJobsLocal
              setActiveView={setActiveView}
              showCustomAlert={showCustomAlert}
              colors={colors}
              isDark={isDark}
              onNavigateToInvite={(job: any) => {
                setSelectedJobToInvite(job);
                setActiveView('invite_sellers');
              }}
            />
          )}
          {activeView === 'invite_sellers' && (
            <InviteSellersLocal
              jobData={selectedJobToInvite}
              setActiveView={setActiveView}
              showCustomAlert={showCustomAlert}
              colors={colors}
              isDark={isDark}
            />
          )}
          {activeView === 'buyer_profile' && (
            <BuyerProfileView
              avatarUrl={profile?.avatar_url || ''}
              uploadingAvatar={uploadingAvatar}
              handlePickBuyerAvatar={handlePickBuyerAvatar}
              buyerName={buyerName}
              setBuyerName={setBuyerName}
              buyerLangs={buyerLangs}
              setShowBuyerLangDropdown={setShowBuyerLangDropdown}
              buyerCountry={buyerCountry}
              setShowBuyerCountryDropdown={setShowBuyerCountryDropdown}
              isSavingBuyerProfile={isSavingBuyerProfile}
              handleSaveBuyerProfile={handleSaveBuyerProfile}
              setActiveView={setActiveView}
              colors={colors}
              isDark={isDark}
            />
          )}
          {activeView === 'seller_services' && (
            <SellerServicesLocal
              myServices={myServices}
              serviceStatusTab={serviceStatusTab}
              setServiceStatusTab={setServiceStatusTab}
              acceptingOrders={acceptingOrders}
              togglingCustomOrder={togglingCustomOrder}
              handleToggleCustomOrders={handleToggleCustomOrders}
              setServiceToDelete={setServiceToDelete}
              setDeleteModalVisible={setDeleteModalVisible}
              setActiveView={setActiveView}
            />
          )}
          {activeView === 'seller_earnings' && (
            <SellerEarningsLocal
              metrics={metrics}
              receivedOrders={receivedOrders}
              setPayoutModalVisible={setPayoutModalVisible}
              setActiveView={setActiveView}
            />
          )}
          {activeView === 'billing_payments' && (
            <BillingPaymentsView
              subInvoices={subInvoices}
              displayName={displayName}
              showCustomAlert={showCustomAlert}
              setActiveView={setActiveView}
              navigateToView={navigateToView}
              billingTab={billingTab}
              setBillingTab={setBillingTab}
              billingSearch={billingSearch}
              setBillingSearch={setBillingSearch}
              selectedInvoices={selectedInvoices}
              setSelectedInvoices={setSelectedInvoices}
              billingFilterDate={billingFilterDate}
              billingFilterDoc={billingFilterDoc}
              billingFilterCurrency={billingFilterCurrency}
              setFilterModal={setFilterModal}
              billName={billName}
              setBillName={setBillName}
              billCompany={billCompany}
              setBillCompany={setBillCompany}
              billCountry={billCountry}
              setShowCountryDropdown={setShowCountryDropdown}
              billState={billState}
              setBillState={setBillState}
              billAddress={billAddress}
              setBillAddress={setBillAddress}
              billCity={billCity}
              setBillCity={setBillCity}
              billZip={billZip}
              setBillZip={setBillZip}
              billTax={billTax}
              setBillTax={setBillTax}
              billEmailInvoices={billEmailInvoices}
              setBillEmailInvoices={setBillEmailInvoices}
              isSavingBillInfo={isSavingBillInfo}
              setIsSavingBillInfo={setIsSavingBillInfo}
              metrics={metrics}
              savedPaymentMethods={savedPaymentMethods}
              setAddPaymentModalVisible={setAddPaymentModalVisible}
              isSubscribed={isSubscribed}
              planTierLabel={planTierLabel}
              planPriceText={planPriceText}
              daysRemaining={daysRemaining}
              expiresDateText={expiresDateText}
              cancellingSub={cancellingSub}
              setCancelSubModalVisible={setCancelSubModalVisible}
              colors={colors}
              isDark={isDark}
            />
          )}
          {activeView === 'account_settings' && (
            <AccountSettingsView
              setActiveView={setActiveView}
              colors={colors}
              isDark={isDark}
              setThemeMode={setThemeMode}
            />
          )}
          {activeView === 'personal_info' && (
            <PersonalInfoView
              setActiveView={setActiveView}
              profile={profile}
              user={user}
              openEditModal={openEditModal}
              colors={colors}
              isDark={isDark}
            />
          )}
          {activeView === 'account_security' && (
            <AccountSecurityView
              setActiveView={setActiveView}
              currentPassword={currentPassword}
              setCurrentPassword={setCurrentPassword}
              newPassword={newPassword}
              setNewPassword={setNewPassword}
              confirmPassword={confirmPassword}
              setConfirmPassword={setConfirmPassword}
              showCurrentPassword={showCurrentPassword}
              setShowCurrentPassword={setShowCurrentPassword}
              showNewPassword={showNewPassword}
              setShowNewPassword={setShowNewPassword}
              showConfirmPassword={showConfirmPassword}
              setShowConfirmPassword={setShowConfirmPassword}
              isUpdatingPassword={isUpdatingPassword}
              handleChangePassword={handleChangePassword}
              tfaEnabled={tfaEnabled}
              setTfaEnabled={setTfaEnabled}
              isDeactivated={isDeactivated}
              setStatusModalVisible={setStatusModalVisible}
              colors={colors}
              isDark={isDark}
            />
          )}
          {activeView === 'notifications' && (
            <NotificationsView
              setActiveView={setActiveView}
              notifPrefs={notifPrefs}
              setNotifPrefs={setNotifPrefs}
              isSavingNotifs={isSavingNotifs}
              setIsSavingNotifs={setIsSavingNotifs}
              showCustomAlert={showCustomAlert}
              colors={colors}
              isDark={isDark}
            />
          )}
        </View>

        {/* SIGN OUT CONFIRMATION MODAL */}
        <SignOutConfirmModal
          visible={signOutModalVisible}
          onCancel={() => setSignOutModalVisible(false)}
          onConfirm={handleSignOut}
        />

        {/* CANCEL SUBSCRIPTION CONFIRMATION MODAL */}
        <Modal
          visible={cancelSubModalVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setCancelSubModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { maxWidth: 420 }]}>
              <Text style={[styles.modalTitle, { color: '#E11D48' }]}>Cancel Pro Subscription?</Text>
              <Text style={styles.modalDesc}>
                You still have {daysRemaining} days remaining. Confirming will immediately revert your account to the Free Plan:
              </Text>
              <View style={styles.cancelImpactBox}>
                <Text style={styles.cancelImpactTxt}>• WhatsApp Direct &amp; phone number will be hidden</Text>
                <Text style={styles.cancelImpactTxt}>• Past Work Photos &amp; Social/Video links will be hidden</Text>
                <Text style={styles.cancelImpactTxt}>• License Verification badge will be removed</Text>
                <Text style={[styles.cancelImpactTxt, { fontWeight: '600', color: '#222325' }]}>
                  • Your basic profile, Service Packages &amp; In-App Chat stay active
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <PillButton title="Keep Pro" variant="outline" onPress={() => setCancelSubModalVisible(false)} style={styles.flex1} />
                <PillButton title="Confirm Cancel" variant="danger" onPress={handleConfirmCancelSubscription} style={styles.flex1} />
              </View>
            </View>
          </View>
        </Modal>

        {/* GLOBAL ALERT MODAL */}
        <Modal
          visible={globalAlert.visible}
          transparent
          animationType="fade"
          onRequestClose={() => setGlobalAlert({ ...globalAlert, visible: false })}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { alignItems: 'center', maxWidth: 400 }]}>
              <Text style={{ fontSize: 40, marginBottom: 10 }}>
                {globalAlert.isSuccess ? '✅' : '⚠️'}
              </Text>
              <Text
                style={[
                  styles.modalTitle,
                  { textAlign: 'center', color: globalAlert.isSuccess ? '#18181B' : '#E11D48' },
                ]}
              >
                {globalAlert.title}
              </Text>
              <Text selectable style={[styles.modalDesc, { textAlign: 'center' }]}>
                {globalAlert.message}
              </Text>
              <PillButton
                title="OK, Got it"
                variant={globalAlert.isSuccess ? 'brand' : 'outline'}
                fullWidth
                onPress={() => setGlobalAlert({ ...globalAlert, visible: false })}
              />
            </View>
          </View>
        </Modal>

        {/* BUYER COUNTRY DROPDOWN */}
        <Modal
          visible={showBuyerCountryDropdown}
          transparent
          animationType="fade"
          onRequestClose={() => setShowBuyerCountryDropdown(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { padding: 0, overflow: 'hidden', width: 350 }]}>
              <View style={styles.dropdownHeader}>
                <Text style={styles.dropdownHeaderTxt}>Select Country</Text>
              </View>
              <ScrollView style={{ maxHeight: 350 }}>
                {STANDARD_COUNTRIES.map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={styles.filterOptionBtn}
                    onPress={() => {
                      setBuyerCountry(opt);
                      setShowBuyerCountryDropdown(false);
                    }}
                  >
                    <Text style={styles.filterOptionTxt}>{opt}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity
                style={[styles.filterOptionBtn, { backgroundColor: '#F1F5F9' }]}
                onPress={() => setShowBuyerCountryDropdown(false)}
              >
                <Text style={[styles.filterOptionTxt, { color: '#64748B', textAlign: 'center' }]}>
                  Cancel
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* BUYER LANGUAGE DROPDOWN */}
        <Modal
          visible={showBuyerLangDropdown}
          transparent
          animationType="fade"
          onRequestClose={() => setShowBuyerLangDropdown(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { padding: 0, overflow: 'hidden', width: 350 }]}>
              <View style={styles.dropdownHeader}>
                <Text style={styles.dropdownHeaderTxt}>Select Language</Text>
              </View>
              <ScrollView style={{ maxHeight: 350 }}>
                {STANDARD_LANGUAGES.map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={styles.filterOptionBtn}
                    onPress={() => {
                      setBuyerLanguages(opt);
                      setShowBuyerLangDropdown(false);
                    }}
                  >
                    <Text style={styles.filterOptionTxt}>{opt}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity
                style={[styles.filterOptionBtn, { backgroundColor: '#F1F5F9' }]}
                onPress={() => setShowBuyerLangDropdown(false)}
              >
                <Text style={[styles.filterOptionTxt, { color: '#64748B', textAlign: 'center' }]}>
                  Cancel
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* BILLING COUNTRY DROPDOWN */}
        <Modal
          visible={showCountryDropdown}
          transparent
          animationType="fade"
          onRequestClose={() => setShowCountryDropdown(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { padding: 0, overflow: 'hidden', width: 350 }]}>
              <View style={styles.dropdownHeader}>
                <Text style={styles.dropdownHeaderTxt}>Select Country</Text>
              </View>
              <ScrollView style={{ maxHeight: 350 }}>
                {STANDARD_COUNTRIES.map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={styles.filterOptionBtn}
                    onPress={() => {
                      setBillCountry(opt);
                      setShowCountryDropdown(false);
                    }}
                  >
                    <Text style={styles.filterOptionTxt}>{opt}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity
                style={[styles.filterOptionBtn, { backgroundColor: '#F1F5F9' }]}
                onPress={() => setShowCountryDropdown(false)}
              >
                <Text style={[styles.filterOptionTxt, { color: '#64748B', textAlign: 'center' }]}>
                  Cancel
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* BILLING DATE RANGE MODAL */}
        <Modal
          visible={filterModal.visible && filterModal.type === 'Date range'}
          transparent
          animationType="fade"
          onRequestClose={() => setFilterModal({ ...filterModal, visible: false })}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { padding: 24, overflow: 'visible', width: 350 }]}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: '#222325', marginBottom: 20 }}>
                Date range
              </Text>
              <TouchableOpacity
                style={styles.dateMonthSelector}
                onPress={() => setShowMonthDropdown(!showMonthDropdown)}
              >
                <Text style={{ color: '#222325', fontSize: 14 }}>
                  {monthNames[calDate.getMonth()]} {calDate.getFullYear()}
                </Text>
                <Text style={{ color: '#94A3B8' }}>{showMonthDropdown ? '▲' : '▼'}</Text>
              </TouchableOpacity>

              {showMonthDropdown ? (
                <View style={styles.dateMonthDropdownList}>
                  <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled>
                    {['Jun 2026', 'Jul 2026', 'Aug 2026', 'Sep 2026', 'Oct 2026', 'Nov 2026', 'Dec 2026'].map(
                      (m, idx) => (
                        <TouchableOpacity
                          key={m}
                          style={styles.dateMonthOptionBtn}
                          onPress={() => {
                            setCalDate(new Date(2026, 5 + idx, 1));
                            setShowMonthDropdown(false);
                          }}
                        >
                          <Text style={styles.dateMonthOptionTxt}>{m}</Text>
                        </TouchableOpacity>
                      )
                    )}
                  </ScrollView>
                </View>
              ) : null}

              <View style={styles.calWrapper}>
                <View style={styles.calHeaderRow}>
                  <TouchableOpacity onPress={() => changeMonthClick(-1)}>
                    <Text style={styles.calArrow}>〈</Text>
                  </TouchableOpacity>
                  <Text style={styles.calMonthTxt}>
                    {monthNames[calDate.getMonth()]} {calDate.getFullYear()}
                  </Text>
                  <TouchableOpacity onPress={() => changeMonthClick(1)}>
                    <Text style={styles.calArrow}>〉</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.calDaysHeader}>
                  {['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'].map((d) => (
                    <Text key={d} style={styles.calDayLabel}>
                      {d}
                    </Text>
                  ))}
                </View>
                <View style={styles.calGrid}>
                  {generateCalendarGrid(calDate).map((d: any, i: number) => (
                    <TouchableOpacity
                      key={i}
                      style={styles.calCell}
                      disabled={!d.current}
                      onPress={() => {
                        if (d.current) {
                          if (activeDateInput === 'from') setDateRangeFrom(d.dateStr);
                          else if (activeDateInput === 'to') setDateRangeTo(d.dateStr);
                          setActiveDateInput(null);
                        }
                      }}
                    >
                      <View
                        style={[
                          styles.calDayCircle,
                          (activeDateInput === 'from' && dateRangeFrom === d.dateStr) ||
                          (activeDateInput === 'to' && dateRangeTo === d.dateStr)
                            ? styles.calDayCircleActive
                            : null,
                        ]}
                      >
                        <Text
                          style={[
                            styles.calDayTxt,
                            !d.current && styles.calDayTxtDisabled,
                            ((activeDateInput === 'from' && dateRangeFrom === d.dateStr) ||
                              (activeDateInput === 'to' && dateRangeTo === d.dateStr)) && {
                              color: '#18181B',
                            },
                          ]}
                        >
                          {d.day}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 15, marginBottom: 25 }}>
                <TouchableOpacity style={{ flex: 1, marginRight: 10 }} onPress={() => setActiveDateInput('from')}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: '#334155', marginBottom: 6 }}>From</Text>
                  <View style={[styles.dateRangeInput, activeDateInput === 'from' && { borderColor: '#FDCB02' }]}>
                    <Text style={{ color: dateRangeFrom ? '#111' : '#94A3B8' }}>
                      {dateRangeFrom || 'Date'}
                    </Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity style={{ flex: 1, marginLeft: 10 }} onPress={() => setActiveDateInput('to')}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: '#334155', marginBottom: 6 }}>To</Text>
                  <View style={[styles.dateRangeInput, activeDateInput === 'to' && { borderColor: '#FDCB02' }]}>
                    <Text style={{ color: dateRangeTo ? '#111' : '#94A3B8' }}>
                      {dateRangeTo || 'Date'}
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>

              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
                <PillButton
                  title="Clear"
                  variant="ghost"
                  size="sm"
                  onPress={() => {
                    setFilterModal({ ...filterModal, visible: false });
                    setShowMonthDropdown(false);
                    setDateRangeFrom('');
                    setDateRangeTo('');
                    setBillingFilterDate('Date range');
                  }}
                />
                <PillButton
                  title="Apply"
                  variant="brand"
                  size="sm"
                  disabled={!dateRangeFrom && !dateRangeTo}
                  onPress={() => {
                    setBillingFilterDate(`${dateRangeFrom} - ${dateRangeTo}`);
                    setFilterModal({ ...filterModal, visible: false });
                    setShowMonthDropdown(false);
                    setActiveDateInput(null);
                  }}
                />
              </View>
            </View>
          </View>
        </Modal>

        {/* BILLING DOCUMENT / CURRENCY FILTER MODAL */}
        <Modal
          visible={filterModal.visible && filterModal.type !== 'Date range'}
          transparent
          animationType="fade"
          onRequestClose={() => setFilterModal({ visible: false, type: 'Date range' })}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { padding: 0, overflow: 'hidden' }]}>
              <View style={styles.dropdownHeader}>
                <Text style={styles.dropdownHeaderTxt}>Select {filterModal.type}</Text>
              </View>
              {filterModal.type === 'Document' &&
                ['All Documents', 'Invoice', 'Subscription Receipt', 'Ads Boost Receipt'].map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={styles.filterOptionBtn}
                    onPress={() => {
                      setBillingFilterDoc(opt);
                      setFilterModal({ visible: false, type: 'Document' });
                    }}
                  >
                    <Text style={styles.filterOptionTxt}>{opt}</Text>
                  </TouchableOpacity>
                ))}
              {filterModal.type === 'Currency' &&
                ['All Currencies', 'MYR', 'SGD'].map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={styles.filterOptionBtn}
                    onPress={() => {
                      setBillingFilterCurrency(opt);
                      setFilterModal({ visible: false, type: 'Currency' });
                    }}
                  >
                    <Text style={styles.filterOptionTxt}>{opt}</Text>
                  </TouchableOpacity>
                ))}
              <TouchableOpacity
                style={[styles.filterOptionBtn, { backgroundColor: '#F1F5F9' }]}
                onPress={() => setFilterModal({ visible: false, type: 'Date range' })}
              >
                <Text style={[styles.filterOptionTxt, { color: '#64748B', textAlign: 'center' }]}>
                  Cancel
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* ADD PAYMENT METHOD MODAL */}
        <Modal
          visible={addPaymentModalVisible}
          transparent
          animationType="fade"
          onRequestClose={() => {
            setAddPaymentModalVisible(false);
            setSelectedPaymentType(null);
          }}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.paymentMethodModalContent}>
              <View style={styles.paymentModalHeader}>
                <Text style={styles.paymentModalTitle}>Add payment method</Text>
                <TouchableOpacity
                  onPress={() => {
                    setAddPaymentModalVisible(false);
                    setSelectedPaymentType(null);
                  }}
                >
                  <Text style={styles.paymentModalCloseBtn}>✕</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                style={[styles.paymentTypeRow, selectedPaymentType === 'card' && styles.paymentTypeRowSelected]}
                onPress={() => setSelectedPaymentType('card')}
              >
                <View style={[styles.radioCircle, selectedPaymentType === 'card' && styles.radioCircleChecked]}>
                  {selectedPaymentType === 'card' ? <View style={styles.radioInnerCircle} /> : null}
                </View>
                <Text style={styles.paymentTypeIcon}>💳</Text>
                <Text style={styles.paymentTypeLabel}>Credit or debit card</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.paymentTypeRow, selectedPaymentType === 'paypal' && styles.paymentTypeRowSelected]}
                onPress={() => setSelectedPaymentType('paypal')}
              >
                <View style={[styles.radioCircle, selectedPaymentType === 'paypal' && styles.radioCircleChecked]}>
                  {selectedPaymentType === 'paypal' ? <View style={styles.radioInnerCircle} /> : null}
                </View>
                <Text style={styles.paymentTypeIcon}>🅿️</Text>
                <Text style={styles.paymentTypeLabel}>PayPal</Text>
              </TouchableOpacity>
              <View style={styles.paymentModalFooter}>
                <PillButton
                  title="Save"
                  variant="brand"
                  fullWidth
                  disabled={!selectedPaymentType}
                  onPress={() => {
                    if (selectedPaymentType) {
                      setSavedPaymentMethods([...savedPaymentMethods, { type: selectedPaymentType }]);
                      setAddPaymentModalVisible(false);
                      setSelectedPaymentType(null);
                      showCustomAlert('Success', 'Payment method added successfully.', true);
                    }
                  }}
                />
              </View>
            </View>
          </View>
        </Modal>

        {/* EDIT PERSONAL INFO MODAL */}
        <Modal
          visible={editModalVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setEditModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>
                {editField === 'name'
                  ? 'Edit Full Name'
                  : editField === 'email'
                  ? 'Edit Email Address'
                  : 'Edit Visibility'}
              </Text>
              {editField === 'visibility' ? (
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 15 }}>
                  <Text style={{ fontSize: 16, fontWeight: '600', color: '#111' }}>
                    {editValue === 'Online' ? '🟢 Online' : '⚪ Offline'}
                  </Text>
                  <Switch
                    value={editValue === 'Online'}
                    onValueChange={(val) => setEditValue(val ? 'Online' : 'Offline')}
                    trackColor={{ false: '#E4E5E7', true: '#FDCB02' }}
                    thumbColor={'#18181B'}
                  />
                </View>
              ) : (
                <TextInput
                  style={[styles.input, { marginBottom: 20, marginTop: 10 }]}
                  value={editValue}
                  onChangeText={setEditValue}
                  autoCapitalize={editField === 'email' ? 'none' : 'words'}
                  keyboardType={editField === 'email' ? 'email-address' : 'default'}
                />
              )}
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <PillButton title="Cancel" variant="outline" onPress={() => setEditModalVisible(false)} style={styles.flex1} />
                <PillButton title="Save" variant="brand" loading={isSavingInfo} onPress={savePersonalInfo} style={styles.flex1} />
              </View>
            </View>
          </View>
        </Modal>

        {/* ACCOUNT STATUS MODAL */}
        <Modal
          visible={statusModalVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setStatusModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={[styles.modalTitle, !isDeactivated ? { color: '#E11D48' } : { color: '#18181B' }]}>
                {isDeactivated ? '🔄 Reactivate Account' : '⚠️ Deactivate Account'}
              </Text>
              <Text style={styles.modalDesc}>
                {isDeactivated
                  ? 'Are you sure you want to reactivate your account and make your services public again?'
                  : 'Are you sure you want to deactivate your account? Your profile and services will be hidden.'}
              </Text>
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 10 }}>
                <PillButton title="Cancel" variant="outline" onPress={() => setStatusModalVisible(false)} style={styles.flex1} />
                <PillButton
                  title={isDeactivated ? 'Reactivate' : 'Deactivate'}
                  variant={isDeactivated ? 'brand' : 'danger'}
                  loading={isUpdatingStatus}
                  onPress={confirmStatusChange}
                  style={styles.flex1}
                />
              </View>
            </View>
          </View>
        </Modal>

        {/* DELETE SERVICE MODAL */}
        <Modal
          visible={deleteModalVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setDeleteModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={[styles.modalTitle, { color: '#E11D48' }]}>⚠️ Delete Service</Text>
              <Text style={styles.modalDesc}>
                Are you sure you want to permanently delete this service?
              </Text>
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 10 }}>
                <PillButton title="Cancel" variant="outline" onPress={() => setDeleteModalVisible(false)} style={styles.flex1} />
                <PillButton title="Delete" variant="danger" onPress={confirmDelete} style={styles.flex1} />
              </View>
            </View>
          </View>
        </Modal>

        {/* PAYOUT METHOD MODAL */}
        <Modal
          visible={payoutModalVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setPayoutModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Setup Payout Method</Text>
              <Text style={styles.modalDesc}>Choose where you want to withdraw your earnings.</Text>
              <TouchableOpacity
                style={styles.modalOptionBtn}
                onPress={() => {
                  setPayoutModalVisible(false);
                  showCustomAlert(
                    'Integration',
                    'Local Bank Transfer (DuitNow / GIRO) setup will be integrated here.'
                  );
                }}
              >
                <Text style={styles.modalOptionEmoji}>🏦</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalOptionTitle}>Bank Account</Text>
                  <Text style={styles.modalOptionSub}>Direct transfer (2-3 business days)</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalOptionBtn}
                onPress={() => {
                  setPayoutModalVisible(false);
                  showCustomAlert('Integration', 'PayPal API integration will be added here.');
                }}
              >
                <Text style={styles.modalOptionEmoji}>🅿️</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalOptionTitle}>PayPal Account</Text>
                  <Text style={styles.modalOptionSub}>Instant transfer via PayPal</Text>
                </View>
              </TouchableOpacity>
              <PillButton
                title="Cancel"
                variant="ghost"
                fullWidth
                onPress={() => setPayoutModalVisible(false)}
                style={{ marginTop: 6 }}
              />
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

export default function ProfileScreen() {
  return <AccountHubScreen routeMode="profile" />;
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  flexScroll: { flex: 1, width: '100%' },
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  container: { flex: 1, backgroundColor: '#FFFFFF', paddingHorizontal: 20 },
  containerDesktop: { paddingHorizontal: 36, width: '100%', maxWidth: 1200, alignSelf: 'center' },
  scrollSettings: { flexGrow: 1, paddingBottom: 130 },

  softCardShadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#18181B',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 10,
      },
      android: { elevation: 2 },
      web: { boxShadow: '0 2px 10px rgba(24,24,27,0.04)' },
      default: {},
    }),
  },

  fiverrDesktopLayout: { flexDirection: 'row', alignItems: 'flex-start', gap: 32, paddingTop: 28 },
  fiverrMainCol: { flex: 1, minWidth: 0 },
  fiverrMainHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16,
  },
  fiverrSignOutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 28,
    paddingTop: 20,
    borderTopWidth: 1,
  },
  sessionTitle: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '600' },
  sessionSub: { fontFamily: FONT_SANS, fontSize: 12.5, marginTop: 2 },

  menuCard: { borderWidth: 1, borderRadius: 14, overflow: 'hidden', marginBottom: 8 },
  groupHeading: {
    fontFamily: FONT_SANS,
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.3,
    marginTop: 22,
    marginBottom: 10,
  },

  workspaceHeaderWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 28,
    paddingBottom: 20,
    borderBottomWidth: 1,
    gap: 16,
  },
  workspaceTitle: {
    fontFamily: FONT_SANS,
    fontSize: 32,
    fontWeight: '600',
    letterSpacing: -0.8,
    lineHeight: 38,
  },
  workspaceSub: { fontFamily: FONT_SANS, fontSize: 14.5, lineHeight: 21, marginTop: 4 },

  profileHeaderWrap: { paddingTop: 18, paddingBottom: 16, borderBottomWidth: 1 },
  profileHeaderRow: { flexDirection: 'row', alignItems: 'center' },
  avatarWrap: { position: 'relative', marginRight: 14, flexShrink: 0 },
  avatarPlaceholder: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
  onlineStatusDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 13,
    height: 13,
    borderRadius: 6.5,
    backgroundColor: '#22C55E',
    borderWidth: 2,
  },
  headerIdentityCol: { flex: 1, minWidth: 0 },
  userName: { fontFamily: FONT_SANS, fontSize: 19, fontWeight: '600', letterSpacing: -0.3 },
  userEmail: { fontFamily: FONT_SANS, fontSize: 13, marginTop: 2 },
  mobileHeaderActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 14,
  },
  proTagHeader: {
    backgroundColor: '#18181B',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#FDCB02',
  },
  proTagHeaderTxt: {
    fontFamily: FONT_SANS,
    fontSize: 10.5,
    fontWeight: '700',
    color: '#FDCB02',
    letterSpacing: 0.3,
  },
  adminCompactBtn: {
    backgroundColor: '#18181B',
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  adminCompactBtnTxt: {
    fontFamily: FONT_SANS,
    fontWeight: '600',
    color: '#FDCB02',
    letterSpacing: 0.1,
  },

  loginContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  loginCard: { width: '100%', maxWidth: 440, borderRadius: 18, borderWidth: 1, padding: 28 },
  brandBox: { alignItems: 'center', marginBottom: 28 },
  brandBadge: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: '#FDCB02',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  brandEmoji: { fontSize: 28 },
  brandTitle: {
    fontFamily: FONT_SANS,
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 6,
    letterSpacing: -0.6,
    textAlign: 'center',
  },
  brandSub: { fontFamily: FONT_SANS, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  inputGroup: { marginBottom: 16 },
  inputLabel: { fontFamily: FONT_SANS, fontSize: 13.5, fontWeight: '600', marginBottom: 6 },
  input: {
    fontFamily: FONT_SANS,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#DADBDD',
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: '#18181B',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: { width: '100%', maxWidth: 440, backgroundColor: '#FFF', borderRadius: 16, padding: 24 },
  modalTitle: { fontFamily: FONT_SANS, fontSize: 18, fontWeight: '600', color: '#18181B', marginBottom: 8 },
  modalDesc: { fontFamily: FONT_SANS, fontSize: 14, color: '#62646A', marginBottom: 20, lineHeight: 20 },
  dropdownHeader: {
    backgroundColor: '#F8FAFC',
    padding: 15,
    borderBottomWidth: 1,
    borderColor: '#E2E8F0',
  },
  dropdownHeaderTxt: { fontSize: 16, fontWeight: '700', color: '#222325', textAlign: 'center' },
  filterOptionBtn: { padding: 16, borderBottomWidth: 1, borderColor: '#EFEFEF', backgroundColor: '#FFF' },
  filterOptionTxt: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '500', color: '#18181B' },
  cancelImpactBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    gap: 6,
    marginBottom: 16,
  },
  cancelImpactTxt: { fontFamily: FONT_SANS, fontSize: 12, color: '#475569', lineHeight: 18 },
  modalOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderWidth: 1,
    borderColor: '#E4E5E7',
    borderRadius: 12,
    marginBottom: 10,
  },
  modalOptionEmoji: { fontSize: 24, marginRight: 12 },
  modalOptionTitle: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600', color: '#18181B' },
  modalOptionSub: { fontFamily: FONT_SANS, fontSize: 12, color: '#62646A', marginTop: 2 },

  dateMonthSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DADBDD',
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
  },
  dateMonthDropdownList: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#DADBDD',
    borderRadius: 8,
    marginBottom: 10,
  },
  dateMonthOptionBtn: { padding: 12, borderBottomWidth: 1, borderBottomColor: '#EFEFEF' },
  dateMonthOptionTxt: { fontFamily: FONT_SANS, fontSize: 14, color: '#18181B' },
  calWrapper: { borderWidth: 1, borderColor: '#E4E5E7', borderRadius: 8, padding: 12 },
  calHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  calArrow: { fontSize: 16, fontWeight: '600', color: '#18181B', paddingHorizontal: 8 },
  calMonthTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600', color: '#18181B' },
  calDaysHeader: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 8 },
  calDayLabel: {
    fontFamily: FONT_SANS,
    fontSize: 11,
    fontWeight: '600',
    color: '#95979D',
    width: 32,
    textAlign: 'center',
  },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calCell: { width: '14.28%', alignItems: 'center', paddingVertical: 4 },
  calDayCircle: { width: 30, height: 30, borderRadius: 15, justifyContent: 'center', alignItems: 'center' },
  calDayCircleActive: { backgroundColor: '#FDCB02' },
  calDayTxt: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '500', color: '#18181B' },
  calDayTxtDisabled: { color: '#CBD5E1' },
  dateRangeInput: { borderWidth: 1, borderColor: '#DADBDD', borderRadius: 8, padding: 10 },

  paymentMethodModalContent: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 24,
  },
  paymentModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  paymentModalTitle: { fontFamily: FONT_SANS, fontSize: 18, fontWeight: '600', color: '#18181B' },
  paymentModalCloseBtn: { fontSize: 18, color: '#62646A', padding: 4 },
  paymentTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderWidth: 1,
    borderColor: '#E4E5E7',
    borderRadius: 12,
    marginBottom: 12,
  },
  paymentTypeRowSelected: { borderColor: '#FDCB02', backgroundColor: '#FEFCE8' },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#DADBDD',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  radioCircleChecked: { borderColor: '#18181B' },
  radioInnerCircle: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#FDCB02' },
  paymentTypeIcon: { fontSize: 20, marginRight: 10 },
  paymentTypeLabel: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500', color: '#18181B' },
  paymentModalFooter: { marginTop: 10 },
});