// app/invoice.tsx (双轨解耦查询，彻底免疫 PGRST200 外键报错)
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase';

export default function InvoiceScreen() {
  const { id } = useLocalSearchParams();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) fetchInvoiceData();
  }, [id]);

  // 🎯 核心升级：双轨解耦查询，绕过底层 Strict Foreign Key 校验
  const fetchInvoiceData = async () => {
    try {
      // 第一步：只拉取订单本身和关联的 Service 名称
      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .select(`*, services (title)`)
        .eq('id', id)
        .single();
      
      if (orderError) throw orderError;

      // 第二步：利用拿到的 seller_id，单独去 profile 表抓取卖家信息
      let sellerInfo = null;
      if (orderData?.seller_id) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('display_name, full_name, email')
          .eq('id', orderData.seller_id)
          .single();
        
        sellerInfo = profileData;
      }

      // 将两股数据在本地内存中完美缝合
      setOrder({ ...orderData, seller: sellerInfo });

    } catch (err: any) {
      console.error("Invoice Fetch Error:", err.message);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#FFD100" /></View>;
  if (!order) return <View style={styles.center}><Text style={{color:'#64748B'}}>Invoice not found.</Text></View>;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backTxt}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Tax Invoice</Text>
        <View style={{width: 60}} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.invoiceCard}>
          {/* 发票头部：平台与单号 */}
          <View style={styles.topRow}>
            <Text style={styles.brandTitle}>5minute.</Text>
            <View style={{alignItems: 'flex-end'}}>
              <Text style={styles.invoiceLabel}>INVOICE #</Text>
              <Text style={styles.invoiceNumber}>{order.id.split('-')[0].toUpperCase()}</Text>
            </View>
          </View>
          
          <View style={styles.divider} />

          {/* 开票日期及状态 */}
          <View style={styles.infoRow}>
            <View>
              <Text style={styles.infoLabel}>Date Issued</Text>
              <Text style={styles.infoValue}>{formatDate(order.created_at)}</Text>
            </View>
            <View style={{alignItems: 'flex-end'}}>
              <Text style={styles.infoLabel}>Status</Text>
              <Text style={[styles.statusBadge, order.status === 'completed' ? {backgroundColor:'#ECFDF5', color:'#10B981'} : {}]}>
                {order.status === 'completed' ? 'PAID / COMPLETED' : 'PENDING'}
              </Text>
            </View>
          </View>

          {/* 供应商(Seller)与客户(Buyer)明细 */}
          <View style={styles.partiesRow}>
            <View style={styles.partyBox}>
              <Text style={styles.partyLabel}>From (Seller)</Text>
              <Text style={styles.partyName}>{order.seller?.display_name || order.seller?.full_name || 'Verified Seller'}</Text>
              <Text style={styles.partyContact}>{order.seller?.email || 'Platform User'}</Text>
            </View>
            <View style={styles.partyBox}>
              <Text style={styles.partyLabel}>Bill To (Buyer)</Text>
              <Text style={styles.partyName}>Client ID: {order.buyer_id.substring(0,8)}</Text>
            </View>
          </View>

          {/* 交易清单明细表 */}
          <Text style={styles.tableTitle}>Description</Text>
          <View style={styles.tableHeader}>
            <Text style={[styles.thText, {flex: 2}]}>Item / Service</Text>
            <Text style={[styles.thText, {flex: 1, textAlign: 'center'}]}>Package</Text>
            <Text style={[styles.thText, {flex: 1, textAlign: 'right'}]}>Amount</Text>
          </View>
          <View style={styles.tableRow}>
            <Text style={[styles.tdText, {flex: 2, fontWeight: '700'}]} numberOfLines={2}>{order.services?.title || 'Custom Gig'}</Text>
            <Text style={[styles.tdText, {flex: 1, textAlign: 'center', textTransform: 'uppercase'}]}>{order.package_selected || 'Lite'}</Text>
            <Text style={[styles.tdText, {flex: 1, textAlign: 'right'}]}>${order.price_paid?.toFixed(2)}</Text>
          </View>

          <View style={styles.divider} />

          {/* 结算行 */}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Subtotal:</Text>
            <Text style={styles.totalValue}>${order.price_paid?.toFixed(2)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Platform Fee (0%):</Text>
            <Text style={styles.totalValue}>$0.00</Text>
          </View>
          <View style={[styles.totalRow, {marginTop: 10}]}>
            <Text style={styles.grandTotalLabel}>Grand Total:</Text>
            <Text style={styles.grandTotalValue}>${order.price_paid?.toFixed(2)}</Text>
          </View>
          
          <Text style={styles.footerNote}>This is a system generated invoice. For inquiries, please contact support@5minute.app.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F1F5F9' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 15, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#E2E8F0' },
  backBtn: { paddingVertical: 4 }, backTxt: { fontSize: 15, fontWeight: '700', color: '#64748B' },
  headerTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
  
  scroll: { padding: 16, paddingBottom: 40 },
  invoiceCard: { backgroundColor: '#FFF', padding: 24, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', shadowColor: '#000', shadowOffset: {width:0, height:4}, shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
  
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  brandTitle: { fontSize: 28, fontWeight: '900', color: '#111', letterSpacing: -1 },
  invoiceLabel: { fontSize: 10, fontWeight: '800', color: '#94A3B8', letterSpacing: 1 },
  invoiceNumber: { fontSize: 14, fontWeight: '900', color: '#1E293B', marginTop: 2 },
  
  divider: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 20 },
  
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  infoLabel: { fontSize: 11, fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase', marginBottom: 4 },
  infoValue: { fontSize: 13, fontWeight: '800', color: '#1E293B' },
  statusBadge: { backgroundColor: '#F1F5F9', color: '#64748B', fontSize: 11, fontWeight: '900', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, overflow: 'hidden' },

  partiesRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 30, backgroundColor: '#F8FAFC', padding: 16, borderRadius: 8 },
  partyBox: { flex: 1 },
  partyLabel: { fontSize: 10, fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase', marginBottom: 6 },
  partyName: { fontSize: 14, fontWeight: '800', color: '#1E293B', marginBottom: 2 },
  partyContact: { fontSize: 12, color: '#64748B' },

  tableTitle: { fontSize: 14, fontWeight: '900', color: '#111', marginBottom: 12 },
  tableHeader: { flexDirection: 'row', borderBottomWidth: 2, borderBottomColor: '#F1F5F9', paddingBottom: 8, marginBottom: 12 },
  thText: { fontSize: 11, fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase' },
  tableRow: { flexDirection: 'row', paddingBottom: 12 },
  tdText: { fontSize: 13, color: '#334155' },

  totalRow: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', marginBottom: 6 },
  totalLabel: { fontSize: 13, fontWeight: '600', color: '#64748B', marginRight: 16 },
  totalValue: { fontSize: 14, fontWeight: '800', color: '#1E293B', width: 80, textAlign: 'right' },
  grandTotalLabel: { fontSize: 15, fontWeight: '900', color: '#111', marginRight: 16 },
  grandTotalValue: { fontSize: 18, fontWeight: '900', color: '#10B981', width: 80, textAlign: 'right' },
  
  footerNote: { fontSize: 10, color: '#94A3B8', textAlign: 'center', marginTop: 40, fontStyle: 'italic' }
});