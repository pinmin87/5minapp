import React from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
// 【铁律一】严格引入 Expo Router 官方路由引擎，禁止使用任何第三方硬编码导航库
import { useRouter } from 'expo-router';

export default function BuyerProfile(props: any) {
  const {
    buyerName, setBuyerName, buyerLangs, setShowBuyerLangDropdown,
    buyerCountry, setShowBuyerCountryDropdown, isSavingBuyerProfile,
    handleSaveBuyerProfile, setActiveView, styles
  } = props;

  // 初始化本地路由上下文
  const router = useRouter();

  const handleNavigateToOrders = () => {
    // 精准重定向至底部订单 Tab 骨架，确保数据层与底部图标完全同步
    router.push('/orders');
  };

  return (
    <ScrollView style={styles.flexScroll} contentContainerStyle={styles.scrollSettings} showsVerticalScrollIndicator={false}>
      {/* 顶部操作控制栏 */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <TouchableOpacity style={styles.innerBackBtn} onPress={() => setActiveView('menu')}>
          <Text style={styles.innerBackTxt}>← Back to Menu</Text>
        </TouchableOpacity>
        
        {/* 新增：同步联通的 My Purchases 触发器，外观样式与现有返回按钮对齐 */}
        <TouchableOpacity 
          style={[styles.innerBackBtn, { backgroundColor: '#F1F5F9', borderBackground: 'none' }]} 
          onPress={handleNavigateToOrders}
          activeOpacity={0.7}
        >
          <Text style={[styles.innerBackTxt, { color: '#0F172A', fontWeight: '600' }]}>My Purchases →</Text>
        </TouchableOpacity>
      </View>
      
      <Text style={styles.acctMainTitle}>Profile</Text>
      
      <View style={{maxWidth: 600, marginTop: 10}}>
        {/* 以下现有表单结构 100% 保持不动，死守铁律四，防止破坏通过验证的渲染块 */}
        <View style={styles.formRow}>
          <Text style={styles.formLabel}>Display Name</Text>
          <TextInput style={styles.formInput} value={buyerName} onChangeText={setBuyerName} placeholder="What should we call you?" placeholderTextColor="#94A3B8" />
        </View>
        
        <View style={styles.formRow}>
          <Text style={styles.formLabel}>Spoken Languages</Text>
          <TouchableOpacity style={[styles.formInput, {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}]} onPress={() => setShowBuyerLangDropdown(true)}>
            <Text style={{color: buyerLangs ? '#1E293B' : '#94A3B8', fontSize: 14}}>{buyerLangs || 'Select a language'}</Text>
            <Text style={{color: '#94A3B8', fontSize: 12}}>▼</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.formRow}>
          <Text style={styles.formLabel}>Country</Text>
          <TouchableOpacity style={[styles.formInput, {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}]} onPress={() => setShowBuyerCountryDropdown(true)}>
            <Text style={{color: buyerCountry ? '#1E293B' : '#94A3B8', fontSize: 14}}>{buyerCountry || 'Select a country'}</Text>
            <Text style={{color: '#94A3B8', fontSize: 12}}>▼</Text>
          </TouchableOpacity>
        </View>

        <View style={{flexDirection: 'row', alignItems: 'center', gap: 15, marginTop: 10}}>
          <TouchableOpacity style={[styles.blackBtnCentered, {marginTop: 0}]} onPress={handleSaveBuyerProfile} disabled={isSavingBuyerProfile}>
            {isSavingBuyerProfile ? <ActivityIndicator color="#FFF" /> : <Text style={styles.blackBtnTxt}>Save Profile</Text>}
          </TouchableOpacity>
        </View>
      </View>
      <View style={{ height: 150 }} />
    </ScrollView>
  );
}