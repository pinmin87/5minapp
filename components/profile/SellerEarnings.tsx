import React from 'react';
import { View, Text, TouchableOpacity, FlatList } from 'react-native';
import { router } from 'expo-router';

export default function SellerEarnings(props: any) {
  const { metrics, receivedOrders, setPayoutModalVisible, setActiveView, formatDate, styles } = props;

  const renderEarningsHeader = () => (
    <View style={styles.earningsDashboard}>
      <Text style={styles.eMainTitle}>Earnings Dashboard</Text>
      <View style={styles.eCard}><Text style={styles.eCardHeader}>Available funds</Text><Text style={styles.eCardSub}>Balance available for use</Text><Text style={styles.eAmount}>US${metrics.available.toFixed(2)}</Text><TouchableOpacity style={styles.eActionBtn} onPress={() => setPayoutModalVisible(true)}><Text style={styles.eActionBtnTxt}>Add payout method</Text></TouchableOpacity></View>
      <View style={styles.eCard}><Text style={styles.eCardHeader}>Future payments</Text><Text style={styles.eCardSub}>Payments being cleared</Text><Text style={styles.eAmountMini}>US${metrics.clearing.toFixed(2)}</Text><View style={styles.eDivider} /><Text style={styles.eCardSub}>Payments for active orders</Text><Text style={styles.eAmountMini}>US${metrics.active.toFixed(2)}</Text></View>
      <View style={styles.eCard}><Text style={styles.eCardHeader}>Earnings & expenses</Text><Text style={styles.eCardSub}>Earnings to date</Text><Text style={styles.eAmountMini}>US${metrics.toDate.toFixed(2)}</Text><Text style={styles.eHintTxt}>Your earnings since joining.</Text><View style={styles.eDivider} /><Text style={styles.eCardSub}>Expenses to date</Text><Text style={styles.eAmountMini}>US${metrics.expenses.toFixed(2)}</Text><Text style={styles.eHintTxt}>Earnings spent on purchases since joining.</Text></View>
      <Text style={styles.sectionTitle}>Transaction History</Text>
    </View>
  );

  const renderTransactionItem = ({ item }: { item: any }) => {
    const isCompleted = item.status === 'completed';
    return (
      <TouchableOpacity activeOpacity={0.7} style={styles.transactionRow} onPress={() => router.push({ pathname: '/invoice', params: { id: item.id } })}>
        <View style={{ flex: 1 }}><Text style={styles.trxTitle} numberOfLines={1}>Order: {item.service?.title || 'Custom Service'}</Text><Text style={styles.trxMeta}>{formatDate(item.created_at)}</Text></View>
        <View style={{ alignItems: 'flex-end' }}><Text style={[styles.trxAmount, isCompleted ? { color: '#10B981' } : { color: '#64748B' }]}>{isCompleted ? '+' : ''}US${(item.price_paid || 0).toFixed(2)}</Text></View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.flexScroll}>
      <TouchableOpacity style={styles.innerBackBtn} onPress={() => setActiveView('menu')}><Text style={styles.innerBackTxt}>← Back to Menu</Text></TouchableOpacity>
      <FlatList style={styles.flexScroll} data={receivedOrders} keyExtractor={(item) => item.id} ListHeaderComponent={renderEarningsHeader} renderItem={renderTransactionItem} showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom: 150}} ListEmptyComponent={() => (<View style={styles.emptyState}><Text style={styles.emptyTitle}>No transactions yet.</Text></View>)} />
    </View>
  );
}