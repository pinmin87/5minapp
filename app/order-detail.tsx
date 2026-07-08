// app/order-detail.tsx (逻辑解耦归位版：逆向操作弹窗严格归属 Delivery 选项卡)
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions, Modal, TextInput } from 'react-native';
import { supabase } from '../lib/supabase';

const TABS = ['Activity', 'Details', 'Requirements', 'Delivery'];

const formatDate = (ds: string) => { if (!ds) return ''; const d = new Date(ds); return `${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}, ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`; };
const parseJsonArray = (val: any) => { if (!val) return []; if (Array.isArray(val)) return val; try { return JSON.parse(val); } catch { return []; } };

export default function OrderDetailScreen() {
  const { id, viewRole } = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const isDesktop = width > 850;

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('Delivery'); // 默认可以直接看 Delivery 以方便测试
  const [order, setOrder] = useState<any>(null);
  
  // 核心：角色状态
  const [role, setRole] = useState<'buyer'|'seller'>('buyer');
  
  const [service, setService] = useState<any>(null);
  const [buyerProfile, setBuyerProfile] = useState<any>(null);
  const [sellerProfile, setSellerProfile] = useState<any>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  // 🎯 买家专属：申诉弹窗状态
  const [isDisputeModalVisible, setIsDisputeModalVisible] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [submittingDispute, setSubmittingDispute] = useState(false);

  // 🎯 卖家专属：申请撤回（Reversion）弹窗状态
  const [isSellerRevertModalVisible, setIsSellerRevertModalVisible] = useState(false);
  const [selectedRevertReason, setSelectedRevertReason] = useState<string | null>(null);
  const [revertExtraDetails, setRevertExtraDetails] = useState('');
  const [submittingRevert, setSubmittingRevert] = useState(false);
  const [revertRequested, setRevertRequested] = useState(false);

  const REVERT_REASONS = [
    'I accidentally clicked the "Complete" button.',
    'I forgot to attach the final delivery files.',
    'The buyer requested further modifications outside the system.',
    'Other (Please explain below)'
  ];

  useEffect(() => {
    async function fetchFullInvoiceData() {
      try {
        setLoading(true);
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;
        setCurrentUserId(session.user.id);

        const { data: oData, error: oErr } = await supabase.from('orders').select('*').eq('id', id).single();
        if (oErr || !oData) throw new Error("Order records not found.");
        setOrder(oData);

        const g = global as any;
        const vr = Array.isArray(viewRole) ? viewRole[0] : viewRole;
        let determinedRole = vr || g.CatDoesStore?.role || 'buyer';
        
        if (oData.seller_id !== oData.buyer_id) {
          determinedRole = session.user.id === oData.seller_id ? 'seller' : 'buyer';
        }
        setRole(determinedRole as 'buyer'|'seller');

        const { data: serviceData } = await supabase.from('services').select('*').eq('id', oData.service_id).single();
        if (serviceData) setService(serviceData);

        const { data: buyerData } = await supabase.from('profiles').select('*').eq('id', oData.buyer_id).single();
        if (buyerData) setBuyerProfile(buyerData);

        if (oData.seller_id) {
          const { data: sellerData } = await supabase.from('profiles').select('*').eq('id', oData.seller_id).single();
          if (sellerData) setSellerProfile(sellerData);
        }
      } catch (err: any) {
        alert(err.message);
      } finally {
        setLoading(false);
      }
    }
    if (id) fetchFullInvoiceData();
  }, [id, viewRole]);

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/orders');
  };

  const handleDownloadInvoice = () => { alert(`📄 Invoice-${id?.toString().substring(0, 8).toUpperCase()}.pdf generated!`); };

  const submitDispute = async () => {
    if (!disputeReason.trim()) return alert("Please explain the issue first.");
    setSubmittingDispute(true);
    try {
      const { error } = await supabase.from('orders').update({ status: 'disputed' }).eq('id', order.id);
      if (error) throw error;
      setOrder({ ...order, status: 'disputed' });
      setIsDisputeModalVisible(false);
      setDisputeReason('');
    } catch (err: any) { alert("Dispute error: " + err.message); } finally { setSubmittingDispute(false); }
  };

  const submitSellerRevert = async () => {
    if (!selectedRevertReason) return alert("Please select a reason for the reversion.");
    if (selectedRevertReason.includes('Other') && !revertExtraDetails.trim()) return alert("Please provide additional details.");
    
    setSubmittingRevert(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 800));
      setRevertRequested(true);
      setIsSellerRevertModalVisible(false);
    } catch (err: any) {
      alert("Error submitting request: " + err.message);
    } finally {
      setSubmittingRevert(false);
    }
  };

  if (loading) return <SafeAreaView style={styles.center}><ActivityIndicator size="large" color="#10B981" /></SafeAreaView>;
  if (!order) return <SafeAreaView style={styles.center}><Text>Order data unavailable.</Text></SafeAreaView>;

  const targetUser = role === 'seller' ? buyerProfile : sellerProfile;
  const targetName = targetUser?.display_name || targetUser?.full_name || (role === 'seller' ? 'Buyer' : 'Seller');
  const status = (order.status || 'PENDING').toUpperCase();
  
  const getPackageDescription = () => {
    if (!service) return 'Outsource custom design package.';
    if (order.package_selected === 'lite') return service.desc_lite || 'Standard Entry Package';
    if (order.package_selected === 'plus') return service.desc_plus || 'Most Popular Plus Package';
    return service.desc_pro || 'Premium Pro VIP Package';
  };

  const subtotal = order.price_paid || 0;
  const platformFee = 48.43; 
  const total = subtotal + (role === 'buyer' ? platformFee : 0);
  
  let imgs = [];
  try { imgs = JSON.parse(service?.image_urls || '[]'); } catch(e){}
  if(!Array.isArray(imgs)) imgs = [];

  const isInProgress = ['IN_PROGRESS', 'DELIVERED', 'COMPLETED', 'DISPUTED'].includes(status);
  const isDelivered = ['DELIVERED', 'COMPLETED', 'DISPUTED'].includes(status);
  const isCompleted = ['COMPLETED', 'DISPUTED'].includes(status);

  // =====================================================================
  // 核心改动：视图渲染器 - 警告框已下移至 Delivery 中
  // =====================================================================
  const renderMainContent = () => {
    switch (activeTab) {
      case 'Activity':
        return (
          <View style={styles.tabContentBox}>
            <View style={styles.timelineRow}><View style={styles.timelineLine} /><View style={[styles.timelineIconBox, {backgroundColor: '#F1F5F9'}]}><Text style={styles.timelineIcon}>📄</Text></View><View style={styles.timelineContent}><Text style={styles.timelineTitle}>You placed the order <Text style={styles.timelineDate}>{formatDate(order.created_at)}</Text></Text></View></View>
            <View style={styles.timelineRow}><View style={styles.timelineLine} /><View style={[styles.timelineIconBox, {backgroundColor: '#EFF6FF'}]}><Text style={styles.timelineIcon}>✏️</Text></View><View style={[styles.timelineContent, {flexDirection: 'row', justifyContent: 'space-between'}]}><Text style={styles.timelineTitle}>You submitted the requirements <Text style={styles.timelineDate}>{formatDate(order.created_at)}</Text></Text><TouchableOpacity onPress={() => setActiveTab('Requirements')}><Text style={styles.linkText}>View requirements</Text></TouchableOpacity></View></View>
            <View style={styles.timelineRow}><View style={styles.timelineLine} /><View style={[styles.timelineIconBox, {backgroundColor: '#ECFCCB'}]}><Text style={styles.timelineIcon}>🚀</Text></View><View style={styles.timelineContent}><Text style={styles.timelineTitle}>Your order started <Text style={styles.timelineDate}>{formatDate(order.created_at)}</Text></Text></View></View>
            {(status === 'DELIVERED' || status === 'COMPLETED' || status === 'DISPUTED') && (
              <View style={styles.timelineRow}>
                <View style={styles.timelineLine} />
                <View style={[styles.timelineIconBox, {backgroundColor: '#FCE7F3'}]}><Text style={styles.timelineIcon}>📦</Text></View>
                <View style={styles.timelineContent}>
                  <Text style={styles.timelineTitle}><Text style={{color: '#10B981'}}>{targetName}</Text> delivered your order <Text style={styles.timelineDate}>Just now</Text></Text>
                  <View style={styles.deliveryCardBox}>
                    <Text style={styles.deliveryCardHeader}>DELIVERY #1</Text>
                    <View style={styles.deliveryCardBody}>
                      <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 10}}><View style={styles.miniAvatar}>{targetUser?.avatar_url ? <Image source={{uri: targetUser.avatar_url}} style={styles.miniAvatarImg}/> : <Text style={{fontSize: 10}}>👤</Text>}</View><Text style={styles.deliveryCardName}>{targetName}'s message</Text></View>
                      <Text style={styles.deliveryCardText}>Hi there!{"\n\n"}Thanks again for your order! Your delivery is enclosed. If there are any problems, please let me know. I'll get back to you as soon as I can.{"\n\n"}Have a great day!</Text>
                      <TouchableOpacity style={styles.attachmentBox} onPress={() => setActiveTab('Delivery')}><Text style={styles.attachmentTag}>ARCHIVED</Text><Text style={{fontSize: 24, marginVertical: 10}}>📁</Text><Text style={styles.attachmentName}>delivery_files.zip <Text style={{color:'#94A3B8'}}>(193.22 KB)</Text></Text></TouchableOpacity>
                    </View>
                  </View>
                </View>
              </View>
            )}
            {(status === 'COMPLETED' || status === 'DISPUTED') && (<View style={styles.timelineRow}><View style={[styles.timelineIconBox, {backgroundColor: '#F1F5F9'}]}><Text style={styles.timelineIcon}>⭐</Text></View><View style={styles.timelineContent}><Text style={styles.timelineTitle}>Your order was completed <Text style={styles.timelineDate}>Just now</Text></Text></View></View>)}
          </View>
        );
      case 'Details':
        return (
          <View>
            <View style={[styles.tabContentBox, {marginBottom: 20}]}>
              <View style={styles.detailsHeader}>
                <View style={{flex: 1}}><Text style={styles.detailsMainTitle}>{service?.title || 'Custom Service'}</Text><View style={{flexDirection: 'row', gap: 15, marginTop: 10, flexWrap: 'wrap'}}><Text style={styles.detailsSubText}>Ordered from <Text style={{color: '#111', fontWeight:'700', textDecorationLine:'underline'}}>{targetName}</Text></Text><Text style={styles.detailsSubText}>Delivery date <Text style={{color: '#111', fontWeight:'700'}}>21 Mar 2026</Text></Text></View><Text style={[styles.detailsSubText, {marginTop: 8}]}>Order number <Text style={{color: '#111', fontWeight:'700'}}>#{order.id.substring(0, 8).toUpperCase()}</Text></Text></View>
                <View style={{alignItems: 'flex-end', marginLeft: 20}}><Text style={styles.detailsTotalLabel}>Total price</Text><Text style={styles.detailsTotalValue}>MYR {total.toFixed(2)}</Text><TouchableOpacity onPress={handleDownloadInvoice}><Text style={styles.linkText}>Download PDF</Text></TouchableOpacity></View>
              </View>
            </View>

            <View style={styles.invoicePaper}>
              <View style={styles.invoiceHeaderRow}>
                <View><Text style={styles.brandLogo}>5minute.</Text><Text style={styles.brandSub}>Global Freelance Marketplace</Text></View>
                <View style={{ alignItems: 'flex-end' }}><Text style={styles.invoiceTitleText}>OFFICIAL INVOICE</Text><Text style={styles.invoiceIdTxt}>#{order.id?.substring(0, 12).toUpperCase()}</Text></View>
              </View>
              <View style={styles.divider} />
              <View style={styles.metaBillingRow}>
                <View style={styles.metaCol}><Text style={styles.metaLabel}>BILLED TO (BUYER)</Text><Text style={styles.metaValueName}>{buyerProfile?.full_name || 'Verified Buyer'}</Text><Text style={styles.metaValueSub}>ID: {order.buyer_id?.substring(0, 8).toUpperCase()}</Text></View>
                <View style={[styles.metaCol, { alignItems: 'flex-end' }]}><Text style={styles.metaLabel}>PROVIDER (SELLER)</Text><Text style={styles.metaValueName}>{sellerProfile?.full_name || 'Professional Expert'}</Text><Text style={styles.metaValueSub}>ID: {order.seller_id?.substring(0, 8).toUpperCase()}</Text></View>
              </View>
              <View style={styles.metaBillingRow}>
                <View style={styles.metaCol}><Text style={styles.metaLabel}>DATE PLACED</Text><Text style={styles.metaValueDate}>{new Date(order.created_at).toLocaleDateString()}</Text></View>
                <View style={[styles.metaCol, { alignItems: 'flex-end' }]}><Text style={styles.metaLabel}>PAYMENT STATUS</Text><Text style={[styles.statusBadge, status === 'COMPLETED' ? styles.statusPaid : styles.statusPending]}>{status === 'COMPLETED' ? 'SUCCESS / PAID' : 'ESCROW HOLD'}</Text></View>
              </View>
              <Text style={styles.tableHeaderTitle}>ITEMIZED BILLING</Text>
              <View style={styles.tableBox}>
                <View style={styles.thRow}><Text style={[styles.thText, { flex: 2 }]}>Description / Package</Text><Text style={[styles.thText, { flex: 1, textAlign: 'center' }]}>Qty</Text><Text style={[styles.thText, { flex: 1, textAlign: 'right' }]}>Amount</Text></View>
                <View style={styles.tdRow}>
                  <View style={{ flex: 2 }}><Text style={styles.itemMainTitle}>{service?.title || 'Custom Outsource Request'}</Text><Text style={styles.itemSubDetail}>Tier: <Text style={{fontWeight:'bold'}}>{(order.package_selected||'lite').toUpperCase()}</Text> — {getPackageDescription()}</Text></View>
                  <Text style={[styles.tdText, { flex: 1, textAlign: 'center' }]}>1</Text>
                  <Text style={[styles.tdText, { flex: 1, textAlign: 'right', fontWeight: 'bold' }]}>${subtotal.toFixed(2)}</Text>
                </View>
              </View>
              <View style={styles.summaryContainer}>
                <View style={styles.summaryRow}><Text style={styles.summaryLabelText}>Subtotal:</Text><Text style={styles.summaryValText}>${subtotal.toFixed(2)}</Text></View>
                {role === 'buyer' && <View style={styles.summaryRow}><Text style={styles.summaryLabelText}>Platform Processing Fee:</Text><Text style={styles.summaryValText}>${platformFee.toFixed(2)}</Text></View>}
                <View style={styles.dividerLight} />
                <View style={styles.summaryRow}><Text style={styles.grandTotalLabel}>Grand Total (USD):</Text><Text style={styles.grandTotalVal}>${total.toFixed(2)}</Text></View>
              </View>
              <View style={styles.sealBox}><View style={styles.electronicSeal}><Text style={styles.sealText}>5MINUTE</Text><Text style={styles.sealSubText}>SECURED</Text></View></View>
              <Text style={styles.legalNotice}>This is a system-generated electronic receipt. No physical signature is required under global digital commerce regulations.</Text>
            </View>
            <TouchableOpacity style={styles.actionDownloadBtn} onPress={handleDownloadInvoice}><Text style={styles.actionDownloadBtnTxt}>📥 Download Official Invoice (PDF)</Text></TouchableOpacity>
          </View>
        );
      case 'Requirements':
        return (
          <View style={styles.tabContentBox}>
            <View style={styles.reqBlock}><Text style={styles.reqQuestion}>1. If you're ordering for a business, what's your industry? <Text style={styles.reqOptional}>(Optional)</Text></Text><Text style={styles.reqAnswer}>Not answered</Text></View>
            <View style={styles.reqBlock}><Text style={styles.reqQuestion}>2. Is this order part of a bigger project you're working on? <Text style={styles.reqOptional}>(Optional)</Text></Text><Text style={styles.reqAnswer}>Not answered</Text></View>
            <View style={styles.reqBlock}><Text style={styles.reqQuestion}>3. Kindly provide your LOGIN details OR Add me as a staff to your website.</Text><Text style={styles.reqAnswerFilled}>Already added via secure portal.</Text></View>
            <View style={{flexDirection: 'row', alignItems: 'flex-start', marginTop: 20, paddingTop: 20, borderTopWidth: 1, borderColor: '#F1F5F9'}}><Text style={{color: '#64748B', marginRight: 10, fontSize: 16}}>✅</Text><Text style={{flex: 1, fontSize: 13, color: '#64748B', lineHeight: 20}}>The information I provided is accurate and clear. Any changes at this point require the seller's approval and may cost extra.</Text></View>
          </View>
        );
      case 'Delivery':
        return (
          <View>
            {/* 🔥 所有的逆向操作框现在都只出现在这里 (Delivery Tab) 🔥 */}
            
            {/* 1. 卖家专属防误触报警框 */}
            {status === 'COMPLETED' && role === 'seller' && (
              !revertRequested ? (
                <View style={[styles.supportAlertBox, { backgroundColor: '#FFF7ED', borderColor: '#FFEDD5' }]}>
                  <Text style={[styles.supportAlertTitle, { color: '#EA580C' }]}>💡 Accidentally marked as Completed?</Text>
                  <Text style={[styles.supportAlertDesc, { color: '#9A3412' }]}>According to platform rules, sellers cannot undo a finalized order. If this was a misclick, tap below to notify 5minute support staff to revert it back to In Progress.</Text>
                  <TouchableOpacity style={[styles.supportAlertBtn, { backgroundColor: '#EA580C' }]} onPress={() => setIsSellerRevertModalVisible(true)}>
                    <Text style={styles.supportAlertBtnTxt}>📞 Request 5minute Staff Reversion</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={[styles.supportAlertBox, { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' }]}>
                  <Text style={[styles.supportAlertTitle, { color: '#475569' }]}>⏳ Reversion Request Pending</Text>
                  <Text style={[styles.supportAlertDesc, { color: '#64748B' }]}>Your request to revert this order has been submitted to 5minute support. Please allow up to 5 minutes for our staff to process it and communicate with the buyer.</Text>
                </View>
              )
            )}

            {/* 2. 买家专属售后保障框 */}
            {status === 'COMPLETED' && role === 'buyer' && (
              <View style={[styles.supportAlertBox, { backgroundColor: '#FFFBEB', borderColor: '#FEF3C7' }]}>
                <Text style={[styles.supportAlertTitle, { color: '#B45309' }]}>🛡️ Review Your Delivery (7 Days Left)</Text>
                <Text style={[styles.supportAlertDesc, { color: '#92400E' }]}>If the delivery does not match the requirements, you can open a dispute. This option will disappear in 7 days, after which the funds will be automatically released to the seller.</Text>
                <TouchableOpacity style={[styles.supportAlertBtn, { backgroundColor: '#D97706' }]} onPress={() => setIsDisputeModalVisible(true)}>
                  <Text style={styles.supportAlertBtnTxt}>🚨 Request Revision / Open Dispute</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* 3. 申诉状态 UI（买卖双端共享状态提示） */}
            {status === 'DISPUTED' && (
              <View style={[styles.supportAlertBox, { backgroundColor: '#FEF2F2', borderColor: '#FECDD3' }]}>
                <Text style={[styles.supportAlertTitle, { color: '#E11D48' }]}>🚨 Order Under Dispute / Under Review</Text>
                <Text style={[styles.supportAlertDesc, { color: '#BE123C' }]}>This order is currently under review by our Resolution Center. Funds are safely held in escrow until the issue is resolved by 5minute support staff.</Text>
              </View>
            )}

            {/* 常规的交付内容卡片 */}
            <View style={styles.tabContentBox}>
              {status === 'DELIVERED' || status === 'COMPLETED' || status === 'DISPUTED' ? (
                <View style={styles.deliveryCardBox}><Text style={styles.deliveryCardHeader}>DELIVERY #1</Text><View style={styles.deliveryCardBody}><View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 10}}><View style={styles.miniAvatar}>{targetUser?.avatar_url ? <Image source={{uri: targetUser.avatar_url}} style={styles.miniAvatarImg}/> : <Text style={{fontSize: 10}}>👤</Text>}</View><Text style={styles.deliveryCardName}>{targetName}'s message</Text></View><Text style={styles.deliveryCardText}>Hi there!{"\n\n"}Thanks again for your order! Your delivery is enclosed. If there are any problems, please let me know. I'll get back to you as soon as I can.{"\n\n"}Have a great day!</Text><TouchableOpacity style={styles.attachmentBox}><Text style={styles.attachmentTag}>ARCHIVED</Text><Text style={{fontSize: 24, marginVertical: 10}}>📁</Text><Text style={styles.attachmentName}>delivery_files.zip <Text style={{color:'#94A3B8'}}>(193.22 KB)</Text></Text></TouchableOpacity></View></View>
              ) : (<View style={{alignItems: 'center', padding: 50}}><Text style={{fontSize: 40, marginBottom: 10}}>⏳</Text><Text style={{fontSize: 16, fontWeight: '800', color: '#1E293B'}}>Waiting for delivery</Text><Text style={{fontSize: 13, color: '#64748B', marginTop: 5}}>The seller is currently working on your order.</Text></View>)}
            </View>
          </View>
        );
      default: return null;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topNav}>
        <TouchableOpacity onPress={handleBack} style={styles.backBtn}><Text style={styles.backTxt}>← Back</Text></TouchableOpacity>
        <Text style={styles.headerTitle}>Order #{order.id.substring(0, 8).toUpperCase()}</Text>
        <TouchableOpacity onPress={handleDownloadInvoice} style={styles.downloadHeaderBtn}><Text style={styles.downloadHeaderTxt}>Download PDF</Text></TouchableOpacity>
      </View>

      <View style={styles.tabsContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal: 20}}>
          {TABS.map(tab => (<TouchableOpacity key={tab} style={[styles.tabBtn, activeTab === tab && styles.tabBtnActive]} onPress={() => setActiveTab(tab)}><Text style={[styles.tabTxt, activeTab === tab && styles.tabTxtActive]}>{tab}</Text></TouchableOpacity>))}
        </ScrollView>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scroll}>
        <View style={[styles.mainLayout, isDesktop && {flexDirection: 'row'}]}>
          <View style={[styles.leftCol, isDesktop && {marginRight: 30}]}>
            {renderMainContent()}
          </View>

          <View style={styles.rightCol}>
            <View style={styles.sideCard}>
              <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15}}><Text style={styles.sideCardTitle}>Order details</Text><Text style={{color: '#94A3B8', fontWeight: '900'}}>•••</Text></View>
              <View style={{flexDirection: 'row', marginBottom: 20}}>{imgs.length > 0 ? <Image source={{uri: imgs[0]}} style={styles.sideThumb} /> : <View style={styles.sideThumbPlaceholder} />}<View style={{flex: 1, justifyContent: 'center'}}><Text style={styles.sideServiceTitle} numberOfLines={2}>{service?.title || 'Custom Service'}</Text><View style={{alignSelf: 'flex-start', backgroundColor: status==='COMPLETED'?'#D1FAE5':status==='DISPUTED'?'#FFE4E6':'#FEF3C7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginTop: 4}}><Text style={{fontSize: 9, fontWeight: '900', color: status==='COMPLETED'?'#065F46':status==='DISPUTED'?'#E11D48':'#B45309'}}>{status}</Text></View></View></View>
              <View style={styles.sideRow}><Text style={styles.sideRowLabel}>Ordered from</Text><Text style={styles.sideRowValue}>{targetName}</Text></View>
              <View style={styles.sideRow}><Text style={styles.sideRowLabel}>Delivery date</Text><Text style={styles.sideRowValue}>21 Mar 2026</Text></View>
              <View style={styles.sideRow}><Text style={styles.sideRowLabel}>Total price</Text><Text style={styles.sideRowValue}>MYR {total.toFixed(2)}</Text></View>
              <View style={styles.sideRow}><Text style={styles.sideRowLabel}>Order number</Text><Text style={styles.sideRowValue}>#{order.id.substring(0, 8).toUpperCase()}</Text></View>
              
              <View style={{borderTopWidth: 1, borderColor: '#F1F5F9', marginTop: 15, paddingTop: 15}}>
                <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15}}><Text style={styles.sideCardTitle}>Track Order</Text><Text style={{color: '#94A3B8'}}>▼</Text></View>
                <View style={styles.stepperRow}><View style={styles.stepperDotActive}><Text style={styles.stepperCheck}>✓</Text></View><Text style={styles.stepperTxt}>Order placed</Text></View>
                <View style={styles.stepperLineActive} />
                <View style={styles.stepperRow}><View style={styles.stepperDotActive}><Text style={styles.stepperCheck}>✓</Text></View><Text style={styles.stepperTxt}>Requirements submitted</Text></View>
                <View style={isInProgress ? styles.stepperLineActive : styles.stepperLineInactive} />
                <View style={styles.stepperRow}><View style={isInProgress ? styles.stepperDotActive : styles.stepperDotInactive}>{isInProgress && <Text style={styles.stepperCheck}>✓</Text>}</View><Text style={[styles.stepperTxt, !isInProgress && {color:'#94A3B8'}]}>Order in progress</Text></View>
                <View style={isDelivered ? styles.stepperLineActive : styles.stepperLineInactive} />
                <View style={styles.stepperRow}><View style={isDelivered ? styles.stepperDotActive : styles.stepperDotInactive}>{isDelivered && <Text style={styles.stepperCheck}>✓</Text>}</View><Text style={[styles.stepperTxt, !isDelivered && {color:'#94A3B8'}]}>Delivery reviewed</Text></View>
                <View style={isCompleted ? styles.stepperLineActive : styles.stepperLineInactive} />
                <View style={styles.stepperRow}><View style={isCompleted ? styles.stepperDotActive : styles.stepperDotInactive}>{isCompleted && <Text style={styles.stepperCheck}>✓</Text>}</View><Text style={[styles.stepperTxt, !isCompleted && {color:'#94A3B8'}]}>Order completed</Text></View>
              </View>
            </View>

            <View style={styles.sideCard}>
              <Text style={[styles.sideCardTitle, {marginBottom: 15}]}>Support</Text>
              <TouchableOpacity style={styles.supportBtn}><Text style={styles.supportIcon}>❓</Text><View style={{flex: 1}}><Text style={styles.supportTitle}>FAQs</Text><Text style={styles.supportSub}>Find needed answers.</Text></View><Text style={{color: '#94A3B8', fontWeight: '800'}}>〉</Text></TouchableOpacity>
              <View style={{height: 1, backgroundColor: '#F1F5F9', marginVertical: 10}} />
              <TouchableOpacity style={styles.supportBtn}><Text style={styles.supportIcon}>⚙️</Text><View style={{flex: 1}}><Text style={styles.supportTitle}>Resolution center</Text><Text style={styles.supportSub}>Resolve order issues.</Text></View><Text style={{color: '#94A3B8', fontWeight: '800'}}>〉</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* 🎯 原生弹窗：买家提交申诉/要求重做的系统弹窗 */}
      <Modal visible={isDisputeModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.disputeModalContent}>
            <Text style={styles.disputeModalTitle}>Request Revision / Open Dispute</Text>
            <Text style={styles.disputeModalDesc}>Please explain the issue in detail. This will pause the 7-day auto-payout and notify our resolution team to assist you.</Text>
            <TextInput style={styles.disputeInput} multiline numberOfLines={6} placeholder="E.g., The delivery is missing the source files, or the quality does not match the requirements..." value={disputeReason} onChangeText={setDisputeReason} placeholderTextColor="#94A3B8" />
            <View style={styles.disputeModalActions}>
              <TouchableOpacity style={styles.disputeCancelBtn} onPress={() => setIsDisputeModalVisible(false)} disabled={submittingDispute}><Text style={styles.disputeCancelTxt}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={styles.disputeSubmitBtn} onPress={submitDispute} disabled={submittingDispute}>{submittingDispute ? <ActivityIndicator color="#FFF" /> : <Text style={styles.disputeSubmitTxt}>Submit Dispute</Text>}</TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* 🎯 原生弹窗：卖家申请撤回完成状态（Request Reversion） */}
      <Modal visible={isSellerRevertModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.disputeModalContent}>
            <Text style={styles.disputeModalTitle}>Request Order Reversion</Text>
            <Text style={styles.disputeModalDesc}>Why do you need to revert this order back to 'In Progress'? This will alert our 5minute support staff to verify the request.</Text>
            
            <View style={{marginBottom: 15}}>
              {REVERT_REASONS.map((reason, idx) => (
                <TouchableOpacity key={idx} style={styles.radioRow} onPress={() => setSelectedRevertReason(reason)}>
                  <View style={[styles.radioCircle, selectedRevertReason === reason && styles.radioCircleChecked]}>
                    {selectedRevertReason === reason && <View style={styles.radioInnerCircle} />}
                  </View>
                  <Text style={styles.radioLabel}>{reason}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {selectedRevertReason?.includes('Other') && (
              <TextInput 
                style={[styles.disputeInput, {minHeight: 80, marginBottom: 15}]} 
                multiline numberOfLines={3} 
                placeholder="Please provide details..."
                value={revertExtraDetails}
                onChangeText={setRevertExtraDetails}
                placeholderTextColor="#94A3B8"
              />
            )}

            <View style={styles.disputeModalActions}>
              <TouchableOpacity style={styles.disputeCancelBtn} onPress={() => setIsSellerRevertModalVisible(false)} disabled={submittingRevert}>
                <Text style={styles.disputeCancelTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.disputeSubmitBtn, {backgroundColor: '#EA580C'}]} onPress={submitSellerRevert} disabled={submittingRevert}>
                {submittingRevert ? <ActivityIndicator color="#FFF" /> : <Text style={styles.disputeSubmitTxt}>Submit Request</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

// 🎯 极度完美的混合样式表
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8FAFC' },
  topNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 15, paddingBottom: 10, backgroundColor: '#FFF' },
  backBtn: { paddingVertical: 4 }, backTxt: { fontSize: 15, fontWeight: '800', color: '#1E293B' },
  headerTitle: { fontSize: 16, fontWeight: '900', color: '#1E293B' },
  downloadHeaderBtn: { paddingVertical: 4 }, downloadHeaderTxt: { fontSize: 13, fontWeight: '700', color: '#10B981' },
  tabsContainer: { backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  tabBtn: { paddingVertical: 15, paddingHorizontal: 20, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabBtnActive: { borderBottomColor: '#1E293B' },
  tabTxt: { fontSize: 14, fontWeight: '600', color: '#94A3B8' },
  tabTxtActive: { color: '#1E293B', fontWeight: '800' },
  scroll: { padding: 20, paddingBottom: 100 },
  mainLayout: { flexDirection: 'column' },
  leftCol: { flex: 2, minWidth: 300, marginBottom: 20 },
  rightCol: { flex: 1, minWidth: 280 },
  
  supportAlertBox: { borderWidth: 1, borderRadius: 12, padding: 16, marginBottom: 20 },
  supportAlertTitle: { fontSize: 14, fontWeight: '800', marginBottom: 4 },
  supportAlertDesc: { fontSize: 12, lineHeight: 18, marginBottom: 12 },
  supportAlertBtn: { padding: 12, borderRadius: 8, alignItems: 'center' },
  supportAlertBtnTxt: { color: '#FFF', fontSize: 12, fontWeight: '900' },

  tabContentBox: { backgroundColor: '#FFF', borderRadius: 12, padding: 25, borderWidth: 1, borderColor: '#E2E8F0', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.02, shadowRadius: 4, elevation: 1 },
  timelineRow: { flexDirection: 'row', paddingBottom: 30, position: 'relative' },
  timelineLine: { position: 'absolute', left: 15, top: 35, bottom: -5, width: 2, backgroundColor: '#E2E8F0' },
  timelineIconBox: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginRight: 15, zIndex: 2 },
  timelineIcon: { fontSize: 14 },
  timelineContent: { flex: 1, paddingTop: 6 },
  timelineTitle: { fontSize: 14, fontWeight: '800', color: '#1E293B', lineHeight: 22 },
  timelineDate: { fontSize: 12, color: '#94A3B8', fontWeight: '500', marginLeft: 8 },
  linkText: { fontSize: 13, color: '#2563EB', fontWeight: '600' },
  deliveryCardBox: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, marginTop: 15, overflow: 'hidden' },
  deliveryCardHeader: { backgroundColor: '#F8FAFC', paddingHorizontal: 15, paddingVertical: 10, fontSize: 11, fontWeight: '900', color: '#64748B', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  deliveryCardBody: { padding: 20 },
  miniAvatar: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  miniAvatarImg: { width: 24, height: 24, borderRadius: 12 },
  deliveryCardName: { fontSize: 13, fontWeight: '800', color: '#10B981' },
  deliveryCardText: { fontSize: 13, color: '#475569', lineHeight: 22, marginBottom: 20 },
  attachmentBox: { width: 140, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, padding: 15, alignItems: 'center' },
  attachmentTag: { backgroundColor: '#E2E8F0', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, fontSize: 9, fontWeight: '900', color: '#334155', position: 'absolute', top: 10, left: 10 },
  attachmentName: { fontSize: 11, color: '#1E293B', fontWeight: '600', textAlign: 'center' },
  
  detailsHeader: { borderBottomWidth: 1, borderColor: '#F1F5F9', paddingBottom: 20, flexDirection: 'row', justifyContent: 'space-between' },
  detailsMainTitle: { fontSize: 18, fontWeight: '900', color: '#1E293B', lineHeight: 26 },
  detailsSubText: { fontSize: 13, color: '#64748B' },
  detailsTotalLabel: { fontSize: 12, fontWeight: '800', color: '#1E293B', marginBottom: 4 },
  detailsTotalValue: { fontSize: 20, fontWeight: '900', color: '#111', marginBottom: 10 },
  
  reqBlock: { marginBottom: 25 },
  reqQuestion: { fontSize: 14, fontWeight: '800', color: '#1E293B', marginBottom: 8, lineHeight: 20 },
  reqOptional: { color: '#94A3B8', fontWeight: '400' },
  reqAnswer: { fontSize: 13, color: '#94A3B8', fontStyle: 'italic' },
  reqAnswerFilled: { fontSize: 13, color: '#334155', lineHeight: 20 },

  sideCard: { backgroundColor: '#FFF', borderRadius: 12, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: '#E2E8F0', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.02, shadowRadius: 4, elevation: 1 },
  sideCardTitle: { fontSize: 15, fontWeight: '900', color: '#1E293B' },
  sideThumb: { width: 60, height: 45, borderRadius: 4, marginRight: 12 },
  sideThumbPlaceholder: { width: 60, height: 45, borderRadius: 4, marginRight: 12, backgroundColor: '#E2E8F0' },
  sideServiceTitle: { fontSize: 12, fontWeight: '700', color: '#334155', lineHeight: 16 },
  sideRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  sideRowLabel: { fontSize: 12, color: '#94A3B8', fontWeight: '500' },
  sideRowValue: { fontSize: 12, color: '#1E293B', fontWeight: '800' },
  stepperRow: { flexDirection: 'row', alignItems: 'center', zIndex: 2 },
  stepperDotActive: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#111', justifyContent: 'center', alignItems: 'center' },
  stepperDotInactive: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#E2E8F0', backgroundColor: '#FFF' },
  stepperCheck: { color: '#FFF', fontSize: 10, fontWeight: '900' },
  stepperTxt: { fontSize: 13, fontWeight: '600', color: '#1E293B', marginLeft: 12 },
  stepperLineActive: { width: 2, height: 20, backgroundColor: '#111', marginLeft: 9, marginVertical: 2 },
  stepperLineInactive: { width: 2, height: 20, backgroundColor: '#E2E8F0', marginLeft: 9, marginVertical: 2 },
  supportBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5 },
  supportIcon: { fontSize: 18, marginRight: 12 },
  supportTitle: { fontSize: 13, fontWeight: '800', color: '#1E293B', marginBottom: 2 },
  supportSub: { fontSize: 11, color: '#94A3B8' },

  invoicePaper: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 24, borderWidth: 1, borderColor: '#E2E8F0', position: 'relative', overflow: 'hidden' },
  invoiceHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  brandLogo: { fontSize: 24, fontWeight: '900', color: '#111111', letterSpacing: -0.5 },
  brandSub: { fontSize: 11, color: '#94A3B8', fontWeight: '600', marginTop: 2 },
  invoiceTitleText: { fontSize: 14, fontWeight: '900', color: '#64748B', letterSpacing: 1 },
  invoiceIdTxt: { fontSize: 15, fontWeight: 'bold', color: '#1E293B', marginTop: 4 },
  divider: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 20 },
  dividerLight: { height: 1, backgroundColor: '#F1F5F9', marginVertical: 10 },
  metaBillingRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  metaCol: { flex: 1 },
  metaLabel: { fontSize: 10, fontWeight: '800', color: '#94A3B8', letterSpacing: 0.5, marginBottom: 6 },
  metaValueName: { fontSize: 14, fontWeight: '800', color: '#1E293B' },
  metaValueSub: { fontSize: 12, color: '#64748B', marginTop: 2, fontWeight: '500' },
  metaValueDate: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, fontSize: 11, fontWeight: '800', overflow: 'hidden' },
  statusPaid: { backgroundColor: '#D1FAE5', color: '#065F46' }, statusPending: { backgroundColor: '#FEF3C7', color: '#92400E' },
  tableHeaderTitle: { fontSize: 11, fontWeight: '800', color: '#94A3B8', letterSpacing: 0.5, marginTop: 10, marginBottom: 8 },
  tableBox: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, overflow: 'hidden' },
  thRow: { flexDirection: 'row', backgroundColor: '#F8FAFC', padding: 12, borderBottomWidth: 1, borderColor: '#E2E8F0' },
  thText: { fontSize: 11, fontWeight: '800', color: '#64748B' }, tdRow: { flexDirection: 'row', padding: 12, backgroundColor: '#FFF', alignItems: 'center' },
  tdText: { fontSize: 13, color: '#1E293B' }, itemMainTitle: { fontSize: 13, fontWeight: '800', color: '#1E293B', marginBottom: 4 },
  itemSubDetail: { fontSize: 11, color: '#64748B', lineHeight: 16 },
  summaryContainer: { width: '60%', alignSelf: 'flex-end', marginTop: 20 }, summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  summaryLabelText: { fontSize: 12, color: '#64748B', fontWeight: '500' }, summaryValText: { fontSize: 12, color: '#1E293B', fontWeight: '700' },
  grandTotalLabel: { fontSize: 13, fontWeight: '800', color: '#1E293B' }, grandTotalVal: { fontSize: 18, fontWeight: '900', color: '#10B981' },
  sealBox: { position: 'absolute', right: 24, bottom: 90, opacity: 0.12, transform: [{ rotate: '-15deg' }] },
  electronicSeal: { width: 90, height: 90, borderRadius: 45, borderWidth: 3, borderColor: '#10B981', justifyContent: 'center', alignItems: 'center' },
  sealText: { fontSize: 14, fontWeight: '900', color: '#10B981' }, sealSubText: { fontSize: 9, fontWeight: '800', color: '#10B981', marginTop: 2, letterSpacing: 1 },
  legalNotice: { fontSize: 10, color: '#94A3B8', textAlign: 'center', marginTop: 30, lineHeight: 14, fontWeight: '500' },
  actionDownloadBtn: { backgroundColor: '#111111', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 20 },
  actionDownloadBtnTxt: { color: '#FFF', fontSize: 13, fontWeight: '800' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  disputeModalContent: { width: '100%', maxWidth: 500, backgroundColor: '#FFF', borderRadius: 16, padding: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 15, elevation: 10 },
  disputeModalTitle: { fontSize: 18, fontWeight: '900', color: '#1E293B', marginBottom: 8 },
  disputeModalDesc: { fontSize: 13, color: '#64748B', lineHeight: 20, marginBottom: 20 },
  disputeInput: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, padding: 15, fontSize: 14, color: '#1E293B', minHeight: 120, textAlignVertical: 'top', marginBottom: 20, outlineStyle: 'none' as any },
  disputeModalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12 },
  disputeCancelBtn: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 8, backgroundColor: '#F1F5F9' },
  disputeCancelTxt: { fontSize: 14, fontWeight: '700', color: '#64748B' },
  disputeSubmitBtn: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 8, backgroundColor: '#E11D48', minWidth: 140, alignItems: 'center' },
  disputeSubmitTxt: { fontSize: 14, fontWeight: '800', color: '#FFF' },

  radioRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  radioCircle: { width: 20, height: 20, borderRadius: 10, borderWidth: 1, borderColor: '#CBD5E1', justifyContent: 'center', alignItems: 'center', marginRight: 10, backgroundColor: '#FFF' },
  radioCircleChecked: { borderColor: '#EA580C' },
  radioInnerCircle: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#EA580C' },
  radioLabel: { fontSize: 13, color: '#1E293B', fontWeight: '600' },
});