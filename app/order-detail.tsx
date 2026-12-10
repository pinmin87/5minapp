// app/order-detail.tsx (Fiverr UI/UX + Light/Dark Theme Sync + 完整订单生命周期与电子发票 + MYR)
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../lib/supabase';
import { useResponsiveUI, useTheme } from '../theme';

const TABS = ['Activity', 'Details', 'Requirements', 'Delivery'];

const formatDate = (ds: string) => {
  if (!ds) return '';
  const d = new Date(ds);
  return `${d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })}, ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
};

const parseJsonArray = (val: any) => {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  try {
    return JSON.parse(val);
  } catch {
    return [];
  }
};

export default function OrderDetailScreen() {
  const { id, viewRole } = useLocalSearchParams();
  const { colors, isDark } = useTheme();
  const { isDesktop, containerMaxWidth } = useResponsiveUI();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('Activity');
  const [order, setOrder] = useState<any>(null);

  const [role, setRole] = useState<'buyer' | 'seller'>('buyer');

  const [service, setService] = useState<any>(null);
  const [buyerProfile, setBuyerProfile] = useState<any>(null);
  const [sellerProfile, setSellerProfile] = useState<any>(null);

  const [reqAnswers, setReqAnswers] = useState<Record<number, string>>({});
  const [submittingReqs, setSubmittingReqs] = useState(false);
  const [isEditingReqs, setIsEditingReqs] = useState(false);

  const [isDisputeModalVisible, setIsDisputeModalVisible] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [submittingDispute, setSubmittingDispute] = useState(false);

  const [isSellerRevertModalVisible, setIsSellerRevertModalVisible] = useState(false);
  const [selectedRevertReason, setSelectedRevertReason] = useState<string | null>(null);
  const [revertExtraDetails, setRevertExtraDetails] = useState('');
  const [submittingRevert, setSubmittingRevert] = useState(false);
  const [revertRequested, setRevertRequested] = useState(false);

  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const REVERT_REASONS = [
    'I accidentally clicked the "Complete" button.',
    'I forgot to attach the final delivery files.',
    'The buyer requested further changes outside the system.',
    'Other (Please explain below)',
  ];

  const fetchFullInvoiceData = async () => {
    try {
      if (!refreshing && !order) setLoading(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data: oData, error: oErr } = await supabase
        .from('orders')
        .select('*')
        .eq('id', id)
        .single();
      if (oErr || !oData) throw new Error('Order records not found.');
      setOrder(oData);

      const g = global as any;
      const vr = Array.isArray(viewRole) ? viewRole[0] : viewRole;
      let determinedRole = vr || g.CatDoesStore?.role || 'buyer';

      if (oData.seller_id !== oData.buyer_id) {
        determinedRole = session.user.id === oData.seller_id ? 'seller' : 'buyer';
      }
      setRole(determinedRole as 'buyer' | 'seller');

      const [serviceRes, buyerRes, sellerRes] = await Promise.all([
        supabase.from('services').select('*').eq('id', oData.service_id).maybeSingle(),
        supabase.from('profiles').select('*').eq('id', oData.buyer_id).maybeSingle(),
        oData.seller_id
          ? supabase.from('profiles').select('*').eq('id', oData.seller_id).maybeSingle()
          : Promise.resolve({ data: null }),
      ]);

      if (serviceRes.data) setService(serviceRes.data);
      if (buyerRes.data) setBuyerProfile(buyerRes.data);
      if (sellerRes.data) setSellerProfile(sellerRes.data);
    } catch (err: any) {
      showToast('error', err.message || 'Failed to load order.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (id) fetchFullInvoiceData();
  }, [id, viewRole]);

  useEffect(() => {
    if (!id) return;
    const channel = supabase
      .channel(`realtime_order_${id}_${Date.now()}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${id}` },
        (payload) => {
          setOrder(payload.new);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchFullInvoiceData();
  }, [id, viewRole]);

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/orders');
  };

  const handleDownloadInvoice = () => {
    showToast(
      'success',
      `Invoice-${id?.toString().substring(0, 8).toUpperCase()}.pdf is ready!`
    );
  };

  const handleSubmitRequirements = async () => {
    setSubmittingReqs(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .update({
          status: 'in_progress',
          requirements: reqAnswers,
          updated_at: new Date().toISOString(),
        })
        .eq('id', order.id)
        .select()
        .single();

      if (error) throw error;
      if (!data) throw new Error('Update blocked by database permissions.');

      const { data: existingConvo } = await supabase
        .from('conversations')
        .select('id')
        .eq('buyer_id', order.buyer_id)
        .eq('seller_id', order.seller_id)
        .limit(1)
        .maybeSingle();

      let convoId = existingConvo?.id;
      if (!convoId) {
        const { data: newConvo } = await supabase
          .from('conversations')
          .insert([
            {
              job_title: service?.title || 'Custom Order',
              buyer_id: order.buyer_id,
              seller_id: order.seller_id,
              last_message: 'Requirements submitted.',
            },
          ])
          .select()
          .single();
        convoId = newConvo?.id;
      }

      if (convoId) {
        const orderNum = order.id.substring(0, 8).toUpperCase();
        const noticeMsg = `📦 I just submitted the requirements for Order #${orderNum}. You can start working now!`;

        await supabase
          .from('messages')
          .insert([{ conversation_id: convoId, sender_id: order.buyer_id, text: noticeMsg }]);
        await supabase
          .from('conversations')
          .update({ last_message: noticeMsg, updated_at: new Date().toISOString() })
          .eq('id', convoId);
      }

      setOrder({ ...order, status: 'in_progress', requirements: reqAnswers });
      setActiveTab('Activity');
      showToast(
        'success',
        'Requirements submitted! The provider has been notified and your order has started.'
      );
    } catch (err: any) {
      showToast('error', `Submit failed: ${err.message}`);
    } finally {
      setSubmittingReqs(false);
    }
  };

  const handleUpdateRequirements = async () => {
    setSubmittingReqs(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .update({
          requirements: reqAnswers,
          updated_at: new Date().toISOString(),
        })
        .eq('id', order.id)
        .select()
        .single();

      if (error) throw error;
      if (!data) throw new Error('Update blocked by database permissions.');

      setOrder({ ...order, requirements: reqAnswers });
      setIsEditingReqs(false);
      showToast('success', 'Requirements updated! Your provider can now see your latest answers.');
    } catch (err: any) {
      showToast('error', `Update failed: ${err.message}`);
    } finally {
      setSubmittingReqs(false);
    }
  };

  const handleDeliverWork = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .update({ status: 'delivered', updated_at: new Date().toISOString() })
        .eq('id', order.id)
        .select()
        .single();
      if (error) throw error;
      if (!data) throw new Error('Update blocked by database permissions.');
      setOrder({ ...order, status: 'delivered' });
      showToast('success', 'Work delivered! Waiting for buyer to review and approve.');
    } catch (err: any) {
      showToast('error', `Delivery failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveOrder = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .update({ status: 'completed', updated_at: new Date().toISOString() })
        .eq('id', order.id)
        .select()
        .single();
      if (error) throw error;
      if (!data) throw new Error('Update blocked by database permissions.');

      setOrder({ ...order, status: 'completed' });
      showToast('success', 'Order completed! Payment has been released to the provider.');
    } catch (err: any) {
      showToast('error', `Approval failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const submitDispute = async () => {
    if (!disputeReason.trim()) {
      showToast('error', 'Please explain the issue first.');
      return;
    }
    setSubmittingDispute(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .update({ status: 'disputed', updated_at: new Date().toISOString() })
        .eq('id', order.id)
        .select()
        .single();
      if (error) throw error;
      if (!data) throw new Error('Update blocked by database permissions.');
      setOrder({ ...order, status: 'disputed' });
      setIsDisputeModalVisible(false);
      setDisputeReason('');
      showToast('success', 'Dispute submitted. Our support team will review and assist you.');
    } catch (err: any) {
      showToast('error', `Error: ${err.message}`);
    } finally {
      setSubmittingDispute(false);
    }
  };

  const submitSellerRevert = async () => {
    if (!selectedRevertReason) {
      showToast('error', 'Please select a reason first.');
      return;
    }
    if (selectedRevertReason.includes('Other') && !revertExtraDetails.trim()) {
      showToast('error', 'Please provide additional details.');
      return;
    }

    setSubmittingRevert(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 600));
      setRevertRequested(true);
      setIsSellerRevertModalVisible(false);
      showToast('success', 'Reversion request sent to 5minute support.');
    } catch (err: any) {
      showToast('error', `Error submitting request: ${err.message}`);
    } finally {
      setSubmittingRevert(false);
    }
  };

  if (loading && !refreshing) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.bg }]}>
        <ActivityIndicator size="large" color={colors.brand} />
      </SafeAreaView>
    );
  }

  if (!order) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.bg }]}>
        <Text style={{ color: colors.textSecondary, fontWeight: '700' }}>
          Order data unavailable.
        </Text>
      </SafeAreaView>
    );
  }

  const targetUser = role === 'seller' ? buyerProfile : sellerProfile;
  const targetName =
    targetUser?.display_name ||
    targetUser?.full_name ||
    (role === 'seller' ? 'Buyer' : 'Provider');
  const status = (order.status || 'PENDING').toUpperCase();

  const getPackageDescription = () => {
    if (order.package_name) return order.package_name;
    if (!service) return 'Custom local service package.';
    if (order.package_selected === 'lite') return service.desc_lite || 'Basic service package.';
    if (order.package_selected === 'plus') return service.desc_plus || 'Standard service package.';
    return service.desc_pro || 'Premium service package.';
  };

  // Accurate MYR breakdown supporting both new split fields and legacy orders
  const hasSplitFields =
    order.base_amount !== undefined &&
    order.base_amount !== null &&
    Number(order.base_amount) > 0;
  const subtotal = hasSplitFields
    ? Number(order.base_amount)
    : Number(order.price_paid) || Number(service?.price_lite) || 0;
  const buyerFee = hasSplitFields
    ? order.buyer_fee !== undefined && order.buyer_fee !== null
      ? Number(order.buyer_fee)
      : Math.max(0, Number((Number(order.price_paid) - subtotal).toFixed(2)))
    : subtotal > 0
    ? Number(Math.min(30, Math.max(3, subtotal * 0.05)).toFixed(2))
    : 0;
  const total =
    role === 'buyer'
      ? hasSplitFields
        ? Number(order.price_paid) || subtotal + buyerFee
        : subtotal + buyerFee
      : Number(order.seller_net_payout) || subtotal;

  let imgs: string[] = [];
  try {
    imgs = JSON.parse(service?.image_urls || '[]');
  } catch {}
  if (!Array.isArray(imgs)) imgs = [];

  const extras = parseJsonArray(service?.custom_extras);
  const purchasedExtras = parseJsonArray(order?.extras_selected);
  const savedReqs =
    typeof order.requirements === 'string'
      ? JSON.parse(order.requirements || '{}')
      : order.requirements || {};

  const isReqSubmitted = status !== 'PENDING';
  const isStarted = status !== 'PENDING';
  const isDelivered = ['DELIVERED', 'COMPLETED', 'DISPUTED'].includes(status);
  const isCompleted = ['COMPLETED', 'DISPUTED'].includes(status);

  const renderDeliveryPreviewCard = () => (
    <View
      style={[
        styles.deliveryCardBox,
        { borderColor: colors.border, backgroundColor: colors.surface },
      ]}
    >
      <Text
        style={[
          styles.deliveryCardHeader,
          {
            backgroundColor: colors.surfaceMuted,
            color: colors.textSecondary,
            borderBottomColor: colors.border,
          },
        ]}
      >
        DELIVERY #1
      </Text>
      <View style={styles.deliveryCardBody}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
          <View style={[styles.miniAvatar, { backgroundColor: colors.surfaceMuted }]}>
            {targetUser?.avatar_url ? (
              <Image source={{ uri: targetUser.avatar_url }} style={styles.miniAvatarImg} />
            ) : (
              <Text style={{ fontSize: 10 }}>👤</Text>
            )}
          </View>
          <Text style={[styles.deliveryCardName, { color: colors.success }]}>
            {role === 'seller' ? 'Your delivery message' : `${targetName}'s message`}
          </Text>
        </View>
        <Text style={[styles.deliveryCardText, { color: colors.textSecondary }]}>
          Hi there!{'\n\n'}Thanks again for your order! Your completed service details and proof of
          work are enclosed below. Please let me know if you need anything else.
        </Text>
        <TouchableOpacity
          style={[
            styles.attachmentBox,
            { backgroundColor: colors.bg, borderColor: colors.borderStrong },
          ]}
          onPress={() => setActiveTab('Delivery')}
        >
          <Text
            style={[
              styles.attachmentTag,
              { backgroundColor: colors.surfaceMuted, color: colors.textSecondary },
            ]}
          >
            COMPLETED WORK
          </Text>
          <Text style={{ fontSize: 24, marginVertical: 10 }}>📁</Text>
          <Text style={[styles.attachmentName, { color: colors.text }]}>
            service_completion_proof.zip
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderMainContent = () => {
    switch (activeTab) {
      case 'Activity':
        return (
          <View
            style={[
              styles.tabContentBox,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {/* Step 1: Order Placed */}
            <View style={styles.timelineRow}>
              <View
                style={[
                  styles.timelineLine,
                  { backgroundColor: isReqSubmitted ? colors.brand : colors.border },
                ]}
              />
              <View style={[styles.timelineIconBox, { backgroundColor: colors.surfaceMuted }]}>
                <Text style={styles.timelineIcon}>📄</Text>
              </View>
              <View style={styles.timelineContent}>
                <Text style={[styles.timelineTitle, { color: colors.text }]}>
                  {role === 'buyer' ? 'You placed the order' : `${targetName} placed the order`}{' '}
                  <Text style={[styles.timelineDate, { color: colors.textMuted }]}>
                    {formatDate(order.created_at)}
                  </Text>
                </Text>
              </View>
            </View>

            {/* Step 2: Requirements */}
            <View style={styles.timelineRow}>
              <View
                style={[
                  styles.timelineLine,
                  { backgroundColor: isStarted ? colors.brand : colors.border },
                ]}
              />
              <View
                style={[
                  styles.timelineIconBox,
                  { backgroundColor: isReqSubmitted ? colors.brandSoft : colors.surfaceMuted },
                ]}
              >
                <Text style={styles.timelineIcon}>✏️</Text>
              </View>
              <View
                style={[
                  styles.timelineContent,
                  { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
                ]}
              >
                <Text
                  style={[
                    styles.timelineTitle,
                    { color: isReqSubmitted ? colors.text : colors.textMuted, flex: 1 },
                  ]}
                >
                  {isReqSubmitted
                    ? role === 'buyer'
                      ? 'You submitted the requirements'
                      : 'Buyer submitted the requirements'
                    : 'Waiting for requirements'}{' '}
                  {isReqSubmitted && (
                    <Text style={[styles.timelineDate, { color: colors.textMuted }]}>
                      {formatDate(order.updated_at || order.created_at)}
                    </Text>
                  )}
                </Text>
                <TouchableOpacity onPress={() => setActiveTab('Requirements')}>
                  <Text style={[styles.linkText, { color: isDark ? colors.brand : '#2563EB' }]}>
                    {isReqSubmitted ? 'View' : role === 'buyer' ? 'Submit now' : 'Pending'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Step 3: Order Started */}
            <View style={styles.timelineRow}>
              <View
                style={[
                  styles.timelineLine,
                  { backgroundColor: isDelivered ? colors.brand : colors.border },
                ]}
              />
              <View
                style={[
                  styles.timelineIconBox,
                  { backgroundColor: isStarted ? colors.successSoft : colors.surfaceMuted },
                ]}
              >
                <Text style={styles.timelineIcon}>🚀</Text>
              </View>
              <View style={styles.timelineContent}>
                <Text
                  style={[
                    styles.timelineTitle,
                    { color: isStarted ? colors.text : colors.textMuted },
                  ]}
                >
                  {isStarted ? 'Your order started' : 'Order not started yet'}{' '}
                  {isStarted && (
                    <Text style={[styles.timelineDate, { color: colors.textMuted }]}>
                      {formatDate(order.updated_at || order.created_at)}
                    </Text>
                  )}
                </Text>

                {role === 'seller' && status === 'IN_PROGRESS' && (
                  <TouchableOpacity
                    style={[styles.inlinePrimaryBtn, { backgroundColor: colors.brand }]}
                    onPress={handleDeliverWork}
                  >
                    <Text style={[styles.inlinePrimaryBtnTxt, { color: colors.brandText }]}>
                      📤 Deliver Completed Work
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Step 4: Delivery */}
            <View style={styles.timelineRow}>
              <View
                style={[
                  styles.timelineLine,
                  { backgroundColor: isCompleted ? colors.brand : colors.border },
                ]}
              />
              <View
                style={[
                  styles.timelineIconBox,
                  { backgroundColor: isDelivered ? colors.brandSoft : colors.surfaceMuted },
                ]}
              >
                <Text style={styles.timelineIcon}>📦</Text>
              </View>
              <View style={styles.timelineContent}>
                <Text
                  style={[
                    styles.timelineTitle,
                    { color: isDelivered ? colors.text : colors.textMuted },
                  ]}
                >
                  {isDelivered ? (
                    <>
                      <Text style={{ color: colors.success }}>
                        {role === 'seller' ? 'You' : targetName}
                      </Text>{' '}
                      delivered the order
                    </>
                  ) : (
                    'Waiting for delivery'
                  )}
                </Text>

                {isDelivered && renderDeliveryPreviewCard()}

                {status === 'DELIVERED' && role === 'buyer' && (
                  <TouchableOpacity
                    style={[styles.inlinePrimaryBtn, { backgroundColor: colors.brand }]}
                    onPress={handleApproveOrder}
                  >
                    <Text style={[styles.inlinePrimaryBtnTxt, { color: colors.brandText }]}>
                      ✅ Approve & Release Payment
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Step 5: Completed */}
            <View style={[styles.timelineRow, { paddingBottom: 0 }]}>
              <View
                style={[
                  styles.timelineIconBox,
                  { backgroundColor: isCompleted ? colors.successSoft : colors.surfaceMuted },
                ]}
              >
                <Text style={styles.timelineIcon}>⭐</Text>
              </View>
              <View style={styles.timelineContent}>
                <Text
                  style={[
                    styles.timelineTitle,
                    { color: isCompleted ? colors.text : colors.textMuted },
                  ]}
                >
                  {status === 'DISPUTED' ? 'Order under review' : 'Your order was completed'}
                </Text>
              </View>
            </View>
          </View>
        );

      case 'Details':
        return (
          <View>
            <View
              style={[
                styles.tabContentBox,
                { marginBottom: 20, backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={[styles.detailsHeader, { borderColor: colors.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.detailsMainTitle, { color: colors.text }]}>
                    {service?.title || 'Custom Service'}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 15, marginTop: 10, flexWrap: 'wrap' }}>
                    <Text style={[styles.detailsSubText, { color: colors.textSecondary }]}>
                      {role === 'buyer' ? 'Ordered from ' : 'Ordered by '}
                      <Text
                        style={{
                          color: colors.text,
                          fontWeight: '700',
                          textDecorationLine: 'underline',
                        }}
                      >
                        {targetName}
                      </Text>
                    </Text>
                    <Text style={[styles.detailsSubText, { color: colors.textSecondary }]}>
                      Delivery{' '}
                      <Text style={{ color: colors.text, fontWeight: '700' }}>
                        {service?.delivery_days || 3} Days
                      </Text>
                    </Text>
                  </View>
                  <Text
                    style={[styles.detailsSubText, { marginTop: 8, color: colors.textSecondary }]}
                  >
                    Order number{' '}
                    <Text style={{ color: colors.text, fontWeight: '700' }}>
                      #{order.id.substring(0, 8).toUpperCase()}
                    </Text>
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', marginLeft: 16 }}>
                  <Text style={[styles.detailsTotalLabel, { color: colors.textSecondary }]}>
                    {role === 'buyer' ? 'Total price' : 'Net payout'}
                  </Text>
                  <Text style={[styles.detailsTotalValue, { color: colors.accentPrice }]}>
                    MYR {total.toFixed(2)}
                  </Text>
                  <TouchableOpacity onPress={handleDownloadInvoice}>
                    <Text style={[styles.linkText, { color: isDark ? colors.brand : '#2563EB' }]}>
                      Download PDF
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Official Electronic Invoice Card */}
            <View
              style={[
                styles.invoicePaper,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.invoiceHeaderRow}>
                <View>
                  <Text style={[styles.brandLogo, { color: isDark ? colors.brand : '#18181B' }]}>
                    5minute.
                  </Text>
                  <Text style={[styles.brandSub, { color: colors.textMuted }]}>
                    Local Service Marketplace
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.invoiceTitleText, { color: colors.textSecondary }]}>
                    OFFICIAL INVOICE
                  </Text>
                  <Text style={[styles.invoiceIdTxt, { color: colors.text }]}>
                    #{order.id?.substring(0, 12).toUpperCase()}
                  </Text>
                </View>
              </View>

              <View style={[styles.divider, { backgroundColor: colors.border }]} />

              <View style={styles.metaBillingRow}>
                <View style={styles.metaCol}>
                  <Text style={[styles.metaLabel, { color: colors.textMuted }]}>
                    BILLED TO (BUYER)
                  </Text>
                  <Text style={[styles.metaValueName, { color: colors.text }]}>
                    {buyerProfile?.display_name || buyerProfile?.full_name || 'Verified Buyer'}
                  </Text>
                  <Text style={[styles.metaValueSub, { color: colors.textSecondary }]}>
                    ID: {order.buyer_id?.substring(0, 8).toUpperCase()}
                  </Text>
                </View>
                <View style={[styles.metaCol, { alignItems: 'flex-end' }]}>
                  <Text style={[styles.metaLabel, { color: colors.textMuted }]}>
                    PROVIDER (SELLER)
                  </Text>
                  <Text style={[styles.metaValueName, { color: colors.text }]}>
                    {sellerProfile?.display_name ||
                      sellerProfile?.full_name ||
                      'Service Provider'}
                  </Text>
                  <Text style={[styles.metaValueSub, { color: colors.textSecondary }]}>
                    ID: {order.seller_id?.substring(0, 8).toUpperCase()}
                  </Text>
                </View>
              </View>

              <View style={styles.metaBillingRow}>
                <View style={styles.metaCol}>
                  <Text style={[styles.metaLabel, { color: colors.textMuted }]}>DATE PLACED</Text>
                  <Text style={[styles.metaValueDate, { color: colors.text }]}>
                    {new Date(order.created_at).toLocaleDateString('en-GB')}
                  </Text>
                </View>
                <View style={[styles.metaCol, { alignItems: 'flex-end' }]}>
                  <Text style={[styles.metaLabel, { color: colors.textMuted }]}>
                    PAYMENT STATUS
                  </Text>
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor:
                          status === 'COMPLETED' ? colors.successSoft : colors.brandSoft,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '800',
                        color:
                          status === 'COMPLETED'
                            ? colors.success
                            : isDark
                            ? colors.brand
                            : '#92400E',
                      }}
                    >
                      {status === 'COMPLETED' ? 'SUCCESS / PAID' : 'ESCROW HOLD'}
                    </Text>
                  </View>
                </View>
              </View>

              <Text style={[styles.tableHeaderTitle, { color: colors.textMuted }]}>
                ITEMIZED BILLING
              </Text>
              <View style={[styles.tableBox, { borderColor: colors.border }]}>
                <View
                  style={[
                    styles.thRow,
                    { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                  ]}
                >
                  <Text style={[styles.thText, { flex: 2, color: colors.textSecondary }]}>
                    Description / Package
                  </Text>
                  <Text
                    style={[
                      styles.thText,
                      { flex: 1, textAlign: 'center', color: colors.textSecondary },
                    ]}
                  >
                    Qty
                  </Text>
                  <Text
                    style={[
                      styles.thText,
                      { flex: 1, textAlign: 'right', color: colors.textSecondary },
                    ]}
                  >
                    Amount
                  </Text>
                </View>

                <View style={[styles.tdRow, { backgroundColor: colors.surface }]}>
                  <View style={{ flex: 2 }}>
                    <Text style={[styles.itemMainTitle, { color: colors.text }]}>
                      {service?.title || 'Custom Service Request'}
                    </Text>
                    <Text style={[styles.itemSubDetail, { color: colors.textSecondary }]}>
                      Package: {getPackageDescription()}
                    </Text>
                  </View>
                  <Text style={[styles.tdText, { flex: 1, textAlign: 'center', color: colors.text }]}>
                    1
                  </Text>
                  <Text
                    style={[
                      styles.tdText,
                      { flex: 1, textAlign: 'right', fontWeight: '800', color: colors.text },
                    ]}
                  >
                    MYR {subtotal.toFixed(2)}
                  </Text>
                </View>

                {purchasedExtras.length > 0 &&
                  purchasedExtras.map((ext: any, idx: number) => (
                    <View
                      key={idx}
                      style={[
                        styles.tdRow,
                        {
                          borderTopWidth: 1,
                          borderTopColor: colors.border,
                          backgroundColor: colors.bg,
                        },
                      ]}
                    >
                      <View style={{ flex: 2 }}>
                        <Text style={[styles.itemMainTitle, { color: colors.text }]}>
                          + Add-on: {ext.title}
                        </Text>
                        <Text style={[styles.itemSubDetail, { color: colors.textSecondary }]}>
                          {ext.description}
                        </Text>
                      </View>
                      <Text
                        style={[styles.tdText, { flex: 1, textAlign: 'center', color: colors.text }]}
                      >
                        1
                      </Text>
                      <Text
                        style={[
                          styles.tdText,
                          { flex: 1, textAlign: 'right', fontWeight: '700', color: colors.text },
                        ]}
                      >
                        Included
                      </Text>
                    </View>
                  ))}
              </View>

              <View style={styles.summaryContainer}>
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabelText, { color: colors.textSecondary }]}>
                    Subtotal:
                  </Text>
                  <Text style={[styles.summaryValText, { color: colors.text }]}>
                    MYR {subtotal.toFixed(2)}
                  </Text>
                </View>
                {role === 'buyer' && (
                  <View style={styles.summaryRow}>
                    <Text style={[styles.summaryLabelText, { color: colors.textSecondary }]}>
                      Buyer Protection Fee:
                    </Text>
                    <Text style={[styles.summaryValText, { color: colors.text }]}>
                      MYR {buyerFee.toFixed(2)}
                    </Text>
                  </View>
                )}
                <View style={[styles.dividerLight, { backgroundColor: colors.border }]} />
                <View style={styles.summaryRow}>
                  <Text style={[styles.grandTotalLabel, { color: colors.text }]}>
                    {role === 'buyer' ? 'Grand Total (MYR):' : 'Net Payout (MYR):'}
                  </Text>
                  <Text style={[styles.grandTotalVal, { color: colors.accentPrice }]}>
                    MYR {total.toFixed(2)}
                  </Text>
                </View>
              </View>

              <View style={styles.sealBox}>
                <View style={[styles.electronicSeal, { borderColor: colors.success }]}>
                  <Text style={[styles.sealText, { color: colors.success }]}>5MINUTE</Text>
                  <Text style={[styles.sealSubText, { color: colors.success }]}>SECURED</Text>
                </View>
              </View>

              <Text style={[styles.legalNotice, { color: colors.textMuted }]}>
                This is a system-generated electronic receipt. No physical signature is required.
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.actionDownloadBtn, { backgroundColor: colors.brand }]}
              onPress={handleDownloadInvoice}
            >
              <Text style={[styles.actionDownloadBtnTxt, { color: colors.brandText }]}>
                📥 Download Official Invoice (PDF)
              </Text>
            </TouchableOpacity>
          </View>
        );

      case 'Requirements': {
        const showForm = (status === 'PENDING' && role === 'buyer') || isEditingReqs;
        const canEdit = role === 'buyer' && status === 'IN_PROGRESS';

        if (showForm) {
          return (
            <View
              style={[
                styles.tabContentBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={{ fontSize: 20, fontWeight: '900', color: colors.text, marginBottom: 8 }}>
                {isEditingReqs ? 'Edit Requirements' : 'Submit Requirements'}
              </Text>
              <Text style={{ color: colors.textSecondary, marginBottom: 22, lineHeight: 22 }}>
                {isEditingReqs
                  ? 'Update your details below. Changes will be saved to your order.'
                  : 'Please provide the details below so your provider can start working right away.'}
              </Text>

              {extras.length > 0 ? (
                extras.map((ex: any, i: number) => (
                  <View key={i} style={{ marginBottom: 20 }}>
                    <Text style={[styles.reqQuestion, { color: colors.text }]}>
                      {i + 1}. {ex.label}
                    </Text>
                    <TextInput
                      style={[
                        styles.reqInput,
                        {
                          backgroundColor: colors.bg,
                          borderColor: colors.borderStrong,
                          color: colors.text,
                        },
                      ]}
                      multiline
                      numberOfLines={4}
                      placeholderTextColor={colors.textMuted}
                      placeholder={ex.detail || 'Type your answer here...'}
                      value={reqAnswers[i] !== undefined ? reqAnswers[i] : savedReqs[i] || ''}
                      onChangeText={(val) => setReqAnswers({ ...reqAnswers, [i]: val })}
                    />
                  </View>
                ))
              ) : (
                <View style={{ marginBottom: 20 }}>
                  <Text style={[styles.reqQuestion, { color: colors.text }]}>
                    Job Address & Notes (Optional)
                  </Text>
                  <TextInput
                    style={[
                      styles.reqInput,
                      {
                        backgroundColor: colors.bg,
                        borderColor: colors.borderStrong,
                        color: colors.text,
                      },
                    ]}
                    multiline
                    numberOfLines={4}
                    placeholderTextColor={colors.textMuted}
                    placeholder="Share your address, preferred date/time, or any special notes..."
                    value={reqAnswers[0] !== undefined ? reqAnswers[0] : savedReqs[0] || ''}
                    onChangeText={(val) => setReqAnswers({ ...reqAnswers, 0: val })}
                  />
                </View>
              )}

              <TouchableOpacity
                style={[
                  styles.primaryBrandBtn,
                  { backgroundColor: colors.brand, paddingVertical: 16, marginTop: 8 },
                ]}
                onPress={isEditingReqs ? handleUpdateRequirements : handleSubmitRequirements}
                disabled={submittingReqs}
              >
                {submittingReqs ? (
                  <ActivityIndicator color={colors.brandText} />
                ) : (
                  <Text style={{ color: colors.brandText, fontWeight: '900', fontSize: 15 }}>
                    {isEditingReqs ? '💾 Save Changes' : '🚀 Submit & Start Order'}
                  </Text>
                )}
              </TouchableOpacity>

              {isEditingReqs && (
                <TouchableOpacity
                  onPress={() => setIsEditingReqs(false)}
                  style={{ paddingVertical: 15, alignItems: 'center', marginTop: 5 }}
                >
                  <Text style={{ color: colors.textSecondary, fontWeight: '800' }}>Cancel</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        }

        return (
          <View
            style={[
              styles.tabContentBox,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {extras.length > 0 ? (
              extras.map((ex: any, i: number) => (
                <View key={i} style={styles.reqBlock}>
                  <Text style={[styles.reqQuestion, { color: colors.text }]}>
                    {i + 1}. {ex.label}
                  </Text>
                  <Text style={[styles.reqAnswerFilled, { color: colors.textSecondary }]}>
                    {savedReqs[i] || 'No answer provided.'}
                  </Text>
                </View>
              ))
            ) : savedReqs[0] || order.buyer_notes ? (
              <View style={styles.reqBlock}>
                <Text style={[styles.reqQuestion, { color: colors.text }]}>
                  Job Address & Notes
                </Text>
                <Text style={[styles.reqAnswerFilled, { color: colors.textSecondary }]}>
                  {savedReqs[0] || order.buyer_notes}
                </Text>
              </View>
            ) : (
              <View style={{ padding: 20, alignItems: 'center' }}>
                <Text style={{ fontSize: 30, marginBottom: 10 }}>📋</Text>
                <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>
                  No specific requirements provided.
                </Text>
              </View>
            )}

            {canEdit && (
              <TouchableOpacity
                onPress={() => setIsEditingReqs(true)}
                style={{
                  alignSelf: 'flex-start',
                  backgroundColor: colors.surfaceMuted,
                  borderWidth: 1,
                  borderColor: colors.borderStrong,
                  paddingVertical: 10,
                  paddingHorizontal: 16,
                  borderRadius: 8,
                  marginTop: 10,
                }}
              >
                <Text style={{ fontWeight: '800', color: colors.text, fontSize: 13 }}>
                  ✏️ Edit Answers
                </Text>
              </TouchableOpacity>
            )}
          </View>
        );
      }

      case 'Delivery':
        return (
          <View>
            {status === 'COMPLETED' &&
              role === 'seller' &&
              (!revertRequested ? (
                <View
                  style={[
                    styles.supportAlertBox,
                    {
                      backgroundColor: isDark ? 'rgba(234, 88, 12, 0.14)' : '#FFF7ED',
                      borderColor: isDark ? 'rgba(234, 88, 12, 0.4)' : '#FFEDD5',
                    },
                  ]}
                >
                  <Text style={[styles.supportAlertTitle, { color: '#EA580C' }]}>
                    💡 Accidentally marked as Completed?
                  </Text>
                  <Text style={[styles.supportAlertDesc, { color: colors.textSecondary }]}>
                    Sellers cannot undo a completed order directly. If this was a mistake, tap below
                    to ask 5minute support to revert it back to In Progress.
                  </Text>
                  <TouchableOpacity
                    style={[styles.supportAlertBtn, { backgroundColor: '#EA580C' }]}
                    onPress={() => setIsSellerRevertModalVisible(true)}
                  >
                    <Text style={styles.supportAlertBtnTxt}>
                      📞 Request 5minute Staff Reversion
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View
                  style={[
                    styles.supportAlertBox,
                    { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                  ]}
                >
                  <Text style={[styles.supportAlertTitle, { color: colors.text }]}>
                    ⏳ Reversion Request Pending
                  </Text>
                  <Text style={[styles.supportAlertDesc, { color: colors.textSecondary }]}>
                    Your request to revert this order has been submitted to 5minute support. Our
                    team will review it shortly.
                  </Text>
                </View>
              ))}

            {status === 'COMPLETED' && role === 'buyer' && (
              <View
                style={[
                  styles.supportAlertBox,
                  { backgroundColor: colors.brandSoft, borderColor: colors.brandBorder },
                ]}
              >
                <Text
                  style={[
                    styles.supportAlertTitle,
                    { color: isDark ? colors.brand : '#B45309' },
                  ]}
                >
                  🛡️ Review Your Delivery (7-Day Protection Window)
                </Text>
                <Text style={[styles.supportAlertDesc, { color: colors.textSecondary }]}>
                  If the completed work does not match what you ordered, you can open a dispute
                  within 7 days before funds are released to the provider.
                </Text>
                <TouchableOpacity
                  style={[styles.supportAlertBtn, { backgroundColor: '#D97706' }]}
                  onPress={() => setIsDisputeModalVisible(true)}
                >
                  <Text style={styles.supportAlertBtnTxt}>
                    🚨 Request Revision / Open Dispute
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {status === 'DISPUTED' && (
              <View
                style={[
                  styles.supportAlertBox,
                  { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                ]}
              >
                <Text style={[styles.supportAlertTitle, { color: colors.danger }]}>
                  🚨 Order Under Review
                </Text>
                <Text style={[styles.supportAlertDesc, { color: colors.textSecondary }]}>
                  This order is currently under review by 5minute Support. Funds remain safely in
                  escrow until the issue is resolved.
                </Text>
              </View>
            )}

            <View
              style={[
                styles.tabContentBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              {status === 'DELIVERED' || status === 'COMPLETED' || status === 'DISPUTED' ? (
                <View>
                  {renderDeliveryPreviewCard()}

                  {status === 'DELIVERED' && role === 'buyer' && (
                    <View
                      style={{
                        marginTop: 20,
                        paddingTop: 20,
                        borderTopWidth: 1,
                        borderColor: colors.border,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: '800',
                          color: colors.text,
                          marginBottom: 10,
                          textAlign: 'center',
                        }}
                      >
                        Ready to complete the order?
                      </Text>
                      <TouchableOpacity
                        style={[
                          styles.primaryBrandBtn,
                          { backgroundColor: colors.brand, paddingVertical: 16 },
                        ]}
                        onPress={handleApproveOrder}
                      >
                        <Text
                          style={{
                            color: colors.brandText,
                            fontSize: 16,
                            fontWeight: '900',
                            textAlign: 'center',
                          }}
                        >
                          ✅ Approve & Release Funds
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              ) : (
                <View style={{ alignItems: 'center', padding: 34 }}>
                  <Text style={{ fontSize: 40, marginBottom: 10 }}>⏳</Text>
                  <Text
                    style={{
                      fontSize: 18,
                      fontWeight: '900',
                      color: colors.text,
                      textAlign: 'center',
                    }}
                  >
                    {role === 'seller'
                      ? status === 'PENDING'
                        ? 'Waiting for Requirements'
                        : 'Ready to deliver your work?'
                      : 'Waiting for delivery'}
                  </Text>
                  <Text
                    style={{
                      fontSize: 14,
                      color: colors.textSecondary,
                      marginTop: 8,
                      textAlign: 'center',
                      lineHeight: 22,
                    }}
                  >
                    {role === 'seller'
                      ? status === 'PENDING'
                        ? 'The buyer has not submitted requirements yet. Once submitted, you can begin.'
                        : 'Submit your completed work here so the buyer can review and approve payment.'
                      : 'The provider is currently working on your order and will submit the completed work here.'}
                  </Text>

                  {role === 'seller' && status === 'IN_PROGRESS' && (
                    <TouchableOpacity
                      style={[
                        styles.primaryBrandBtn,
                        {
                          backgroundColor: colors.brand,
                          marginTop: 24,
                          paddingHorizontal: 28,
                          paddingVertical: 14,
                        },
                      ]}
                      onPress={handleDeliverWork}
                    >
                      <Text style={{ color: colors.brandText, fontWeight: '900', fontSize: 15 }}>
                        📤 Deliver Final Work
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          </View>
        );
      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <View style={[styles.topNav, { backgroundColor: colors.surface }]}>
        <View style={[styles.topNavInner, { maxWidth: containerMaxWidth }]}>
          <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
            <Text style={[styles.backTxt, { color: colors.text }]}>← Back</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Order #{order.id.substring(0, 8).toUpperCase()}
          </Text>
          <TouchableOpacity onPress={handleDownloadInvoice} style={styles.downloadHeaderBtn}>
            <Text
              style={[
                styles.downloadHeaderTxt,
                { color: isDark ? colors.brand : '#15803D' },
              ]}
            >
              Download PDF
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View
        style={[
          styles.tabsContainer,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 20,
            maxWidth: containerMaxWidth,
            alignSelf: 'center',
          }}
        >
          {TABS.map((tab) => {
            const active = activeTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.tabBtn,
                  active && { borderBottomColor: colors.brand, borderBottomWidth: 3 },
                ]}
                onPress={() => setActiveTab(tab)}
              >
                <Text
                  style={[
                    styles.tabTxt,
                    { color: active ? colors.text : colors.textMuted },
                    active && { fontWeight: '900' },
                  ]}
                >
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {toast && (
        <View
          style={[
            styles.toastBanner,
            { backgroundColor: toast.type === 'success' ? colors.successSoft : colors.dangerSoft },
          ]}
        >
          <Text
            style={[
              styles.toastBannerTxt,
              { color: toast.type === 'success' ? colors.success : colors.danger },
            ]}
          >
            {toast.text}
          </Text>
        </View>
      )}

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.brand}
            colors={[colors.brand]}
          />
        }
      >
        <View
          style={[
            styles.mainLayout,
            { maxWidth: containerMaxWidth, width: '100%', alignSelf: 'center' },
            isDesktop && { flexDirection: 'row' },
          ]}
        >
          <View style={[styles.leftCol, isDesktop && { marginRight: 28 }]}>
            {renderMainContent()}
          </View>

          <View style={styles.rightCol}>
            {/* Order Details & Track Order Sidebar Card */}
            <View
              style={[
                styles.sideCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 15,
                }}
              >
                <Text style={[styles.sideCardTitle, { color: colors.text }]}>Order details</Text>
                <Text style={{ color: colors.textMuted, fontWeight: '900' }}>•••</Text>
              </View>

              <View style={{ flexDirection: 'row', marginBottom: 20 }}>
                {imgs.length > 0 ? (
                  <Image source={{ uri: imgs[0] }} style={styles.sideThumb} />
                ) : (
                  <View
                    style={[styles.sideThumbPlaceholder, { backgroundColor: colors.brandSoft }]}
                  >
                    <Text style={{ fontSize: 16 }}>⚡️</Text>
                  </View>
                )}
                <View style={{ flex: 1, justifyContent: 'center' }}>
                  <Text
                    style={[styles.sideServiceTitle, { color: colors.text }]}
                    numberOfLines={2}
                  >
                    {service?.title || 'Custom Service'}
                  </Text>
                  <View
                    style={{
                      alignSelf: 'flex-start',
                      backgroundColor:
                        status === 'COMPLETED'
                          ? colors.successSoft
                          : status === 'DISPUTED'
                          ? colors.dangerSoft
                          : colors.brandSoft,
                      paddingHorizontal: 7,
                      paddingVertical: 2,
                      borderRadius: 4,
                      marginTop: 5,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 9,
                        fontWeight: '900',
                        color:
                          status === 'COMPLETED'
                            ? colors.success
                            : status === 'DISPUTED'
                            ? colors.danger
                            : isDark
                            ? colors.brand
                            : '#B45309',
                      }}
                    >
                      {status}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.sideRow}>
                <Text style={[styles.sideRowLabel, { color: colors.textMuted }]}>
                  {role === 'buyer' ? 'Ordered from' : 'Buyer'}
                </Text>
                <Text style={[styles.sideRowValue, { color: colors.text }]}>{targetName}</Text>
              </View>
              <View style={styles.sideRow}>
                <Text style={[styles.sideRowLabel, { color: colors.textMuted }]}>
                  {role === 'buyer' ? 'Total price' : 'Net payout'}
                </Text>
                <Text style={[styles.sideRowValue, { color: colors.accentPrice }]}>
                  MYR {total.toFixed(2)}
                </Text>
              </View>
              <View style={styles.sideRow}>
                <Text style={[styles.sideRowLabel, { color: colors.textMuted }]}>Order number</Text>
                <Text style={[styles.sideRowValue, { color: colors.text }]}>
                  #{order.id.substring(0, 8).toUpperCase()}
                </Text>
              </View>

              {/* 5-Step Vertical Milestone Tracker */}
              <View
                style={{
                  borderTopWidth: 1,
                  borderColor: colors.border,
                  marginTop: 15,
                  paddingTop: 15,
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 15,
                  }}
                >
                  <Text style={[styles.sideCardTitle, { color: colors.text }]}>Track Order</Text>
                  <Text style={{ color: colors.textMuted }}>▼</Text>
                </View>

                <View style={styles.stepperRow}>
                  <View
                    style={[
                      styles.stepperDotActive,
                      { backgroundColor: colors.brand, borderColor: colors.brand },
                    ]}
                  >
                    <Text style={styles.stepperCheck}>✓</Text>
                  </View>
                  <Text style={[styles.stepperTxt, { color: colors.text }]}>Order placed</Text>
                </View>

                <View
                  style={[
                    styles.stepperLine,
                    { backgroundColor: isReqSubmitted ? colors.brand : colors.border },
                  ]}
                />

                <View style={styles.stepperRow}>
                  <View
                    style={
                      isReqSubmitted
                        ? [
                            styles.stepperDotActive,
                            { backgroundColor: colors.brand, borderColor: colors.brand },
                          ]
                        : [
                            styles.stepperDotInactive,
                            { borderColor: colors.borderStrong, backgroundColor: colors.surface },
                          ]
                    }
                  >
                    {isReqSubmitted && <Text style={styles.stepperCheck}>✓</Text>}
                  </View>
                  <Text
                    style={[
                      styles.stepperTxt,
                      { color: isReqSubmitted ? colors.text : colors.textMuted },
                    ]}
                  >
                    Requirements submitted
                  </Text>
                </View>

                <View
                  style={[
                    styles.stepperLine,
                    { backgroundColor: isStarted ? colors.brand : colors.border },
                  ]}
                />

                <View style={styles.stepperRow}>
                  <View
                    style={
                      isStarted
                        ? [
                            styles.stepperDotActive,
                            { backgroundColor: colors.brand, borderColor: colors.brand },
                          ]
                        : [
                            styles.stepperDotInactive,
                            { borderColor: colors.borderStrong, backgroundColor: colors.surface },
                          ]
                    }
                  >
                    {isStarted && <Text style={styles.stepperCheck}>✓</Text>}
                  </View>
                  <Text
                    style={[
                      styles.stepperTxt,
                      { color: isStarted ? colors.text : colors.textMuted },
                    ]}
                  >
                    Order in progress
                  </Text>
                </View>

                <View
                  style={[
                    styles.stepperLine,
                    { backgroundColor: isDelivered ? colors.brand : colors.border },
                  ]}
                />

                <View style={styles.stepperRow}>
                  <View
                    style={
                      isDelivered
                        ? [
                            styles.stepperDotActive,
                            { backgroundColor: colors.brand, borderColor: colors.brand },
                          ]
                        : [
                            styles.stepperDotInactive,
                            { borderColor: colors.borderStrong, backgroundColor: colors.surface },
                          ]
                    }
                  >
                    {isDelivered && <Text style={styles.stepperCheck}>✓</Text>}
                  </View>
                  <Text
                    style={[
                      styles.stepperTxt,
                      { color: isDelivered ? colors.text : colors.textMuted },
                    ]}
                  >
                    Delivery reviewed
                  </Text>
                </View>

                <View
                  style={[
                    styles.stepperLine,
                    { backgroundColor: isCompleted ? colors.brand : colors.border },
                  ]}
                />

                <View style={styles.stepperRow}>
                  <View
                    style={
                      isCompleted
                        ? [
                            styles.stepperDotActive,
                            { backgroundColor: colors.brand, borderColor: colors.brand },
                          ]
                        : [
                            styles.stepperDotInactive,
                            { borderColor: colors.borderStrong, backgroundColor: colors.surface },
                          ]
                    }
                  >
                    {isCompleted && <Text style={styles.stepperCheck}>✓</Text>}
                  </View>
                  <Text
                    style={[
                      styles.stepperTxt,
                      { color: isCompleted ? colors.text : colors.textMuted },
                    ]}
                  >
                    Order completed
                  </Text>
                </View>
              </View>
            </View>

            {/* Support Card */}
            <View
              style={[
                styles.sideCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.sideCardTitle, { marginBottom: 15, color: colors.text }]}>
                Support
              </Text>
              <TouchableOpacity
                style={styles.supportBtn}
                onPress={() =>
                  showToast(
                    'success',
                    'Payment is protected in escrow for 7 days after delivery approval.'
                  )
                }
              >
                <Text style={styles.supportIcon}>❓</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.supportTitle, { color: colors.text }]}>FAQs</Text>
                  <Text style={[styles.supportSub, { color: colors.textMuted }]}>
                    Find needed answers.
                  </Text>
                </View>
                <Text style={{ color: colors.textMuted, fontWeight: '800' }}>〉</Text>
              </TouchableOpacity>
              <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 10 }} />
              <TouchableOpacity
                style={styles.supportBtn}
                onPress={() => {
                  if (role === 'buyer') setIsDisputeModalVisible(true);
                  else setIsSellerRevertModalVisible(true);
                }}
              >
                <Text style={styles.supportIcon}>⚙️</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.supportTitle, { color: colors.text }]}>
                    Resolution center
                  </Text>
                  <Text style={[styles.supportSub, { color: colors.textMuted }]}>
                    Resolve order issues.
                  </Text>
                </View>
                <Text style={{ color: colors.textMuted, fontWeight: '800' }}>〉</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Buyer Dispute Modal */}
      <Modal visible={isDisputeModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.disputeModalContent,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.disputeModalTitle, { color: colors.text }]}>
              Request Revision / Open Dispute
            </Text>
            <Text style={[styles.disputeModalDesc, { color: colors.textSecondary }]}>
              Please explain the issue in detail. This will pause the 7-day payout and notify our
              support team to assist you.
            </Text>
            <TextInput
              style={[
                styles.disputeInput,
                {
                  backgroundColor: colors.bg,
                  borderColor: colors.borderStrong,
                  color: colors.text,
                },
              ]}
              multiline
              numberOfLines={6}
              placeholder="E.g., The service was incomplete, or does not match what we agreed..."
              value={disputeReason}
              onChangeText={setDisputeReason}
              placeholderTextColor={colors.textMuted}
            />
            <View style={styles.disputeModalActions}>
              <TouchableOpacity
                style={[styles.disputeCancelBtn, { backgroundColor: colors.surfaceMuted }]}
                onPress={() => setIsDisputeModalVisible(false)}
                disabled={submittingDispute}
              >
                <Text style={[styles.disputeCancelTxt, { color: colors.textSecondary }]}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.disputeSubmitBtn}
                onPress={submitDispute}
                disabled={submittingDispute}
              >
                {submittingDispute ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.disputeSubmitTxt}>Submit Dispute</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Seller Reversion Request Modal */}
      <Modal visible={isSellerRevertModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.disputeModalContent,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.disputeModalTitle, { color: colors.text }]}>
              Request Order Reversion
            </Text>
            <Text style={[styles.disputeModalDesc, { color: colors.textSecondary }]}>
              Why do you need to revert this order back to In Progress? Our support staff will
              review and assist you.
            </Text>
            <View style={{ marginBottom: 15 }}>
              {REVERT_REASONS.map((reason, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.radioRow}
                  onPress={() => setSelectedRevertReason(reason)}
                >
                  <View
                    style={[
                      styles.radioCircle,
                      { borderColor: colors.borderStrong, backgroundColor: colors.bg },
                      selectedRevertReason === reason && styles.radioCircleChecked,
                    ]}
                  >
                    {selectedRevertReason === reason && <View style={styles.radioInnerCircle} />}
                  </View>
                  <Text style={[styles.radioLabel, { color: colors.text }]}>{reason}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {selectedRevertReason?.includes('Other') && (
              <TextInput
                style={[
                  styles.disputeInput,
                  {
                    minHeight: 80,
                    marginBottom: 15,
                    backgroundColor: colors.bg,
                    borderColor: colors.borderStrong,
                    color: colors.text,
                  },
                ]}
                multiline
                numberOfLines={3}
                placeholder="Please provide details..."
                value={revertExtraDetails}
                onChangeText={setRevertExtraDetails}
                placeholderTextColor={colors.textMuted}
              />
            )}
            <View style={styles.disputeModalActions}>
              <TouchableOpacity
                style={[styles.disputeCancelBtn, { backgroundColor: colors.surfaceMuted }]}
                onPress={() => setIsSellerRevertModalVisible(false)}
                disabled={submittingRevert}
              >
                <Text style={[styles.disputeCancelTxt, { color: colors.textSecondary }]}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.disputeSubmitBtn, { backgroundColor: '#EA580C' }]}
                onPress={submitSellerRevert}
                disabled={submittingRevert}
              >
                {submittingRevert ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.disputeSubmitTxt}>Submit Request</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const webNoOutline = Platform.select({
  web: { outlineStyle: 'none' as any },
  default: {},
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  topNav: {
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 10,
  },
  topNavInner: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: { paddingVertical: 4 },
  backTxt: { fontSize: 15, fontWeight: '800' },
  headerTitle: { fontSize: 16, fontWeight: '900' },
  downloadHeaderBtn: { paddingVertical: 4 },
  downloadHeaderTxt: { fontSize: 13, fontWeight: '800' },

  tabsContainer: { borderBottomWidth: 1 },
  tabBtn: {
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  tabTxt: { fontSize: 14, fontWeight: '700' },

  toastBanner: { padding: 12, alignItems: 'center' },
  toastBannerTxt: { fontSize: 13, fontWeight: '800', textAlign: 'center' },

  scroll: { padding: 18, paddingBottom: 100 },
  mainLayout: { flexDirection: 'column' },
  leftCol: { flex: 2, minWidth: 300, marginBottom: 20 },
  rightCol: { flex: 1, minWidth: 280 },

  supportAlertBox: { borderWidth: 1, borderRadius: 12, padding: 16, marginBottom: 20 },
  supportAlertTitle: { fontSize: 14, fontWeight: '800', marginBottom: 4 },
  supportAlertDesc: { fontSize: 12, lineHeight: 18, marginBottom: 12 },
  supportAlertBtn: { padding: 12, borderRadius: 8, alignItems: 'center' },
  supportAlertBtnTxt: { color: '#FFF', fontSize: 12, fontWeight: '900' },

  tabContentBox: {
    borderRadius: 14,
    padding: 22,
    borderWidth: 1,
  },
  timelineRow: { flexDirection: 'row', paddingBottom: 28, position: 'relative' },
  timelineLine: {
    position: 'absolute',
    left: 15,
    top: 35,
    bottom: -5,
    width: 2,
  },
  timelineIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    zIndex: 2,
  },
  timelineIcon: { fontSize: 14 },
  timelineContent: { flex: 1, paddingTop: 5 },
  timelineTitle: { fontSize: 14, fontWeight: '800', lineHeight: 21 },
  timelineDate: { fontSize: 12, fontWeight: '500', marginLeft: 8 },
  linkText: { fontSize: 13, fontWeight: '700' },

  inlinePrimaryBtn: {
    marginTop: 12,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 9,
    alignSelf: 'flex-start',
  },
  inlinePrimaryBtnTxt: { fontSize: 13, fontWeight: '900' },

  deliveryCardBox: {
    borderWidth: 1,
    borderRadius: 10,
    marginTop: 14,
    overflow: 'hidden',
  },
  deliveryCardHeader: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    fontSize: 11,
    fontWeight: '900',
    borderBottomWidth: 1,
  },
  deliveryCardBody: { padding: 18 },
  miniAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    overflow: 'hidden',
  },
  miniAvatarImg: { width: 24, height: 24, borderRadius: 12 },
  deliveryCardName: { fontSize: 13, fontWeight: '800' },
  deliveryCardText: { fontSize: 13, lineHeight: 21, marginBottom: 16 },
  attachmentBox: {
    width: 170,
    borderWidth: 1,
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
  },
  attachmentTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    fontSize: 8,
    fontWeight: '900',
    position: 'absolute',
    top: 8,
    left: 8,
  },
  attachmentName: { fontSize: 11, fontWeight: '700', textAlign: 'center', marginTop: 4 },

  detailsHeader: {
    borderBottomWidth: 1,
    paddingBottom: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  detailsMainTitle: { fontSize: 18, fontWeight: '900', lineHeight: 25 },
  detailsSubText: { fontSize: 13 },
  detailsTotalLabel: { fontSize: 12, fontWeight: '800', marginBottom: 4 },
  detailsTotalValue: { fontSize: 20, fontWeight: '900', marginBottom: 8 },

  reqBlock: { marginBottom: 22 },
  reqQuestion: { fontSize: 14, fontWeight: '800', marginBottom: 8, lineHeight: 20 },
  reqAnswerFilled: { fontSize: 13, lineHeight: 20 },
  reqInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    fontSize: 14,
    minHeight: 100,
    textAlignVertical: 'top',
    marginTop: 8,
    ...webNoOutline,
  },

  sideCard: {
    borderRadius: 14,
    padding: 20,
    marginBottom: 18,
    borderWidth: 1,
  },
  sideCardTitle: { fontSize: 15, fontWeight: '900' },
  sideThumb: { width: 60, height: 46, borderRadius: 6, marginRight: 12 },
  sideThumbPlaceholder: {
    width: 60,
    height: 46,
    borderRadius: 6,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sideServiceTitle: { fontSize: 13, fontWeight: '800', lineHeight: 17 },
  sideRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  sideRowLabel: { fontSize: 12, fontWeight: '600' },
  sideRowValue: { fontSize: 12, fontWeight: '800' },

  stepperRow: { flexDirection: 'row', alignItems: 'center', zIndex: 2 },
  stepperDotActive: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepperDotInactive: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
  },
  stepperCheck: { color: '#18181B', fontSize: 11, fontWeight: '900' },
  stepperTxt: { fontSize: 13, fontWeight: '700', marginLeft: 12 },
  stepperLine: { width: 2, height: 20, marginLeft: 9, marginVertical: 2 },

  supportBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5 },
  supportIcon: { fontSize: 18, marginRight: 12 },
  supportTitle: { fontSize: 13, fontWeight: '800', marginBottom: 2 },
  supportSub: { fontSize: 11 },

  invoicePaper: {
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  invoiceHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  brandLogo: { fontSize: 24, fontWeight: '900', letterSpacing: -0.5 },
  brandSub: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  invoiceTitleText: { fontSize: 13, fontWeight: '900', letterSpacing: 1 },
  invoiceIdTxt: { fontSize: 15, fontWeight: '800', marginTop: 4 },
  divider: { height: 1, marginVertical: 18 },
  dividerLight: { height: 1, marginVertical: 10 },
  metaBillingRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  metaCol: { flex: 1 },
  metaLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5, marginBottom: 6 },
  metaValueName: { fontSize: 14, fontWeight: '800' },
  metaValueSub: { fontSize: 12, marginTop: 2, fontWeight: '500' },
  metaValueDate: { fontSize: 14, fontWeight: '700' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  tableHeaderTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginTop: 10,
    marginBottom: 8,
  },
  tableBox: { borderWidth: 1, borderRadius: 8, overflow: 'hidden' },
  thRow: { flexDirection: 'row', padding: 12, borderBottomWidth: 1 },
  thText: { fontSize: 11, fontWeight: '800' },
  tdRow: { flexDirection: 'row', padding: 12, alignItems: 'center' },
  tdText: { fontSize: 13 },
  itemMainTitle: { fontSize: 13, fontWeight: '800', marginBottom: 4 },
  itemSubDetail: { fontSize: 11, lineHeight: 16 },
  summaryContainer: { width: '65%', alignSelf: 'flex-end', marginTop: 20 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  summaryLabelText: { fontSize: 12, fontWeight: '500' },
  summaryValText: { fontSize: 12, fontWeight: '700' },
  grandTotalLabel: { fontSize: 13, fontWeight: '800' },
  grandTotalVal: { fontSize: 18, fontWeight: '900' },
  sealBox: {
    position: 'absolute',
    right: 24,
    bottom: 85,
    opacity: 0.14,
    transform: [{ rotate: '-15deg' }],
  },
  electronicSeal: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 3,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sealText: { fontSize: 14, fontWeight: '900' },
  sealSubText: { fontSize: 9, fontWeight: '800', marginTop: 2, letterSpacing: 1 },
  legalNotice: {
    fontSize: 10,
    textAlign: 'center',
    marginTop: 28,
    lineHeight: 14,
    fontWeight: '500',
  },
  actionDownloadBtn: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 18,
  },
  actionDownloadBtnTxt: { fontSize: 14, fontWeight: '900' },

  primaryBrandBtn: {
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  disputeModalContent: {
    width: '100%',
    maxWidth: 500,
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
  },
  disputeModalTitle: { fontSize: 18, fontWeight: '900', marginBottom: 8 },
  disputeModalDesc: { fontSize: 13, lineHeight: 20, marginBottom: 18 },
  disputeInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    fontSize: 14,
    minHeight: 110,
    textAlignVertical: 'top',
    marginBottom: 18,
    ...webNoOutline,
  },
  disputeModalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12 },
  disputeCancelBtn: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 8 },
  disputeCancelTxt: { fontSize: 14, fontWeight: '700' },
  disputeSubmitBtn: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: '#E11D48',
    minWidth: 140,
    alignItems: 'center',
  },
  disputeSubmitTxt: { fontSize: 14, fontWeight: '800', color: '#FFF' },

  radioRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  radioCircleChecked: { borderColor: '#EA580C' },
  radioInnerCircle: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#EA580C' },
  radioLabel: { fontSize: 13, fontWeight: '600', flex: 1 },
});