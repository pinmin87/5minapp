import React from 'react';
import { View, Text, TouchableOpacity, Image, Switch, ScrollView, FlatList } from 'react-native';
import { router } from 'expo-router';

const SERVICE_STATUS_TABS = ['ACTIVE', 'PENDING APPROVAL', 'REQUIRES MODIFICATION', 'DRAFT', 'DENIED', 'PAUSED'];
const parseJsonArray = (val: any) => { if (!val) return []; if (Array.isArray(val)) return val; try { return JSON.parse(val); } catch { return []; } };

export default function SellerServices(props: any) {
  const { myServices, serviceStatusTab, setServiceStatusTab, acceptingOrders, togglingCustomOrder, handleToggleCustomOrders, setServiceToDelete, setDeleteModalVisible, setActiveView, styles } = props;
  const filteredServices = myServices.filter((item: any) => (item.status ? item.status.replace(/_/g, ' ') : 'ACTIVE').toUpperCase() === serviceStatusTab);

  const renderServicesHeader = () => (
    <View style={styles.gigsHeaderBox}>
      <View style={styles.gigsTopRow}>
        <Text style={styles.eMainTitle}>My Services</Text>
        <View style={{ alignItems: 'flex-end' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <Text style={{ fontSize: 12, marginRight: 6, fontWeight: '800', color: '#1E293B' }}>Accept Custom Orders</Text>
            <Switch disabled={togglingCustomOrder} value={acceptingOrders} onValueChange={handleToggleCustomOrders} trackColor={{ false: '#E2E8F0', true: '#10B981' }} thumbColor={'#FFF'} style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}/>
          </View>
          <TouchableOpacity style={styles.createGigBtnCompact} onPress={() => router.push('/(tabs)/explore')}><Text style={styles.createGigBtnTxtCompact}>+ CREATE NEW SERVICE</Text></TouchableOpacity>
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom: 10, borderBottomWidth: 1, borderColor: '#E2E8F0'}}>
        {SERVICE_STATUS_TABS.map(tab => (<TouchableOpacity key={tab} style={[styles.gigTab, serviceStatusTab === tab && styles.gigTabActive]} onPress={() => setServiceStatusTab(tab)}><Text style={[styles.gigTabTxt, serviceStatusTab === tab && styles.gigTabTxtActive]}>{tab}</Text></TouchableOpacity>))}
      </ScrollView>
    </View>
  );

  const renderSellerServiceItem = ({ item }: { item: any }) => {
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
    <View style={styles.flexScroll}>
      <TouchableOpacity style={styles.innerBackBtn} onPress={() => setActiveView('menu')}><Text style={styles.innerBackTxt}>← Back to Menu</Text></TouchableOpacity>
      <FlatList style={styles.flexScroll} data={filteredServices} keyExtractor={(item) => item.id} ListHeaderComponent={renderServicesHeader} renderItem={renderSellerServiceItem} showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom: 150}} ListEmptyComponent={() => (<View style={styles.emptyState}><Text style={{fontSize: 32, marginBottom: 10}}>🚀</Text><Text style={styles.emptyTitle}>Ready to start selling?</Text><Text style={styles.emptySub}>Create your first service and offer your skills to the world.</Text></View>)} />
    </View>
  );
}