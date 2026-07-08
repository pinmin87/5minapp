// components/seller/SellerServices.tsx
import React from 'react';
import { View, Text, TouchableOpacity, Image, Switch, ScrollView, FlatList } from 'react-native';
import { router } from 'expo-router';

const SERVICE_STATUS_TABS = ['ACTIVE', 'PENDING APPROVAL', 'REQUIRES MODIFICATION', 'DRAFT', 'DENIED', 'PAUSED'];

const parseJsonArray = (val: any) => { 
  if (!val) return []; 
  if (Array.isArray(val)) return val; 
  try { return JSON.parse(val); } catch { return []; } 
};

export default function SellerServices(props: any) {
  const {
    myServices, serviceStatusTab, setServiceStatusTab,
    acceptingOrders, togglingCustomOrder, handleToggleCustomOrders,
    setServiceToDelete, setDeleteModalVisible, setActiveView, styles
  } = props;

  const filteredServices = myServices.filter((item: any) => 
    (item.status ? item.status.replace(/_/g, ' ') : 'ACTIVE').toUpperCase() === serviceStatusTab
  );

  const renderServicesHeader = () => (
    <View style={styles.gigsHeaderBox}>
      <View style={styles.gigsTopRow}>
        <Text style={styles.eMainTitle}>My Services</Text>
        <View style={{ alignItems: 'flex-end' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <Text style={{ fontSize: 12, marginRight: 6, fontWeight: '800', color: '#1E293B' }}>Accept Custom Orders</Text>
            <Switch 
              disabled={togglingCustomOrder} 
              value={acceptingOrders} 
              onValueChange={handleToggleCustomOrders} 
              trackColor={{ false: '#E2E8F0', true: '#10B981' }} 
              thumbColor={'#FFF'} 
              style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
            />
          </View>
          <TouchableOpacity style={styles.createGigBtnCompact} onPress={() => router.push('/(tabs)/explore')}>
            <Text style={styles.createGigBtnTxtCompact}>+ CREATE NEW SERVICE</Text>
          </TouchableOpacity>
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom: 10, borderBottomWidth: 1, borderColor: '#E2E8F0'}}>
        {SERVICE_STATUS_TABS.map(tab => (
          <TouchableOpacity key={tab} style={[styles.gigTab, serviceStatusTab === tab && styles.gigTabActive]} onPress={() => setServiceStatusTab(tab)}>
            <Text style={[styles.gigTabTxt, serviceStatusTab === tab && styles.gigTabTxtActive]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderSellerServiceItem = ({ item }: { item: any }) => {
    const imgs = parseJsonArray(item.image_urls); 
    const isActive = serviceStatusTab === 'ACTIVE';
    return (
      <View style={styles.gigCard}>
        <View style={styles.gigCardTop}>
          {imgs.length > 0 ? (
            <Image source={{ uri: imgs[0] }} style={styles.gigThumb} />
          ) : (
            <View style={styles.gigThumbPlaceholder} />
          )}
          <View style={styles.gigTitleBox}>
            <Text style={styles.gigTitle} numberOfLines={2}>{item.title}</Text>
            <Text style={styles.gigPrice}>Starting at ${item.price_lite}</Text>
          </View>
        </View>
        <View style={styles.gigFooterRow}>
          {isActive ? (
            <View style={styles.gigStatsCompact}>
              <View style={[styles.gigStatItemCompact, { paddingLeft: 0 }]}><Text style={styles.gigStatValCompact}>{item.impressions || 0}</Text><Text style={styles.gigStatLabelCompact}>IMPRESSIONS</Text></View>
              <View style={styles.gigStatItemCompact}><Text style={styles.gigStatValCompact}>{item.clicks || 0}</Text><Text style={styles.gigStatLabelCompact}>CLICKS</Text></View>
              <View style={styles.gigStatItemCompact}><Text style={styles.gigStatValCompact}>{item.orders_count || 0}</Text><Text style={styles.gigStatLabelCompact}>ORDERS</Text></View>
              <View style={[styles.gigStatItemCompact, { borderRightWidth: 0, paddingRight: 0 }]}><Text style={styles.gigStatValCompact}>{item.cancellations || 0}</Text><Text style={styles.gigStatLabelCompact}>CANCELLATIONS</Text></View>
            </View>
          ) : (<View style={{ flex: 1 }} />)}
          <View style={styles.gigActionCompact}>
            <TouchableOpacity style={styles.gigDeleteBtnCompact} onPress={() => { setServiceToDelete(item.id); setDeleteModalVisible(true); }}>
              <Text style={styles.gigDeleteBtnTextCompact}>🗑 Delete</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.gigEditBtnCompact} onPress={() => router.push({ pathname: '/edit-service', params: { id: item.id } })}>
              <Text style={styles.gigEditBtnTextCompact}>✏️ Edit</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.flexScroll}>
      <TouchableOpacity style={styles.innerBackBtn} onPress={() => setActiveView('menu')}>
        <Text style={styles.innerBackTxt}>← Back to Menu</Text>
      </TouchableOpacity>
      
      <FlatList 
        style={styles.flexScroll} 
        data={filteredServices} 
        keyExtractor={(item) => item.id} 
        ListHeaderComponent={renderServicesHeader} 
        renderItem={renderSellerServiceItem} 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={{paddingBottom: 150}} 
        ListEmptyComponent={() => (
          <View style={styles.emptyState}>
            <Text style={{fontSize: 32, marginBottom: 10}}>🚀</Text>
            <Text style={styles.emptyTitle}>Ready to start selling?</Text>
            <Text style={styles.emptySub}>Create your first service and offer your skills to the world.</Text>
          </View>
        )} 
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flexScroll: { flex: 1, width: '100%' }, innerBackBtn: { paddingVertical: 15, marginBottom: 15, borderBottomWidth: 1, borderColor: '#F1F5F9' }, innerBackTxt: { fontSize: 15, fontWeight: '800', color: '#111' }, gigsHeaderBox: { marginBottom: 16 }, gigsTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }, eMainTitle: { fontSize: 24, fontWeight: '900', color: '#1E293B', marginBottom: 20 }, createGigBtnCompact: { backgroundColor: '#10B981', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16, alignItems: 'center', marginTop: 4 }, createGigBtnTxtCompact: { color: '#FFF', fontSize: 10, fontWeight: '900' }, gigTab: { paddingBottom: 10, marginRight: 24 }, gigTabActive: { borderBottomWidth: 2, borderBottomColor: '#10B981' }, gigTabTxt: { fontSize: 11, fontWeight: '700', color: '#94A3B8' }, gigTabTxtActive: { color: '#1E293B', fontWeight: '900' }, gigCard: { backgroundColor: '#FFF', padding: 16, borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 12 }, gigCardTop: { flexDirection: 'row', marginBottom: 12 }, gigThumb: { width: 60, height: 45, borderRadius: 4, marginRight: 12, backgroundColor: '#F1F5F9' }, gigThumbPlaceholder: { width: 60, height: 45, borderRadius: 4, marginRight: 12, backgroundColor: '#E2E8F0' }, gigTitleBox: { flex: 1, justifyContent: 'center' }, gigTitle: { fontSize: 13, fontWeight: '700', color: '#1E293B', marginBottom: 4 }, gigPrice: { fontSize: 11, fontWeight: '600', color: '#64748B' }, gigFooterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTopWidth: 1, borderColor: '#F1F5F9' }, gigStatsCompact: { flexDirection: 'row', alignItems: 'center', flex: 1 }, gigStatItemCompact: { alignItems: 'center', paddingHorizontal: 6, borderRightWidth: 1, borderColor: '#E2E8F0' }, gigStatValCompact: { fontSize: 12, fontWeight: '900', color: '#111' }, gigStatLabelCompact: { fontSize: 8, fontWeight: '800', color: '#94A3B8', marginTop: 2 }, gigActionCompact: { flexDirection: 'row', gap: 6 }, gigEditBtnCompact: { backgroundColor: '#F1F5F9', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 }, gigEditBtnTextCompact: { fontSize: 10, fontWeight: '800', color: '#334155' }, gigDeleteBtnCompact: { backgroundColor: '#FFF1F2', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 }, gigDeleteBtnTextCompact: { fontSize: 10, fontWeight: '800', color: '#E11D48' }, emptyState: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 30, alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0', borderStyle: 'dashed', marginTop: 10 }, emptyTitle: { fontSize: 15, fontWeight: '800', color: '#1E293B', marginBottom: 5 }, emptySub: { fontSize: 12, color: '#64748B', textAlign: 'center', lineHeight: 18 }
});