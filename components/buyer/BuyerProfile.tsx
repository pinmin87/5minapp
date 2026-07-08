// components/profile/BuyerProfile.tsx
import React from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';

export default function BuyerProfile(props: any) {
  const {
    buyerName, setBuyerName, buyerLangs, setShowBuyerLangDropdown,
    buyerCountry, setShowBuyerCountryDropdown, isSavingBuyerProfile,
    handleSaveBuyerProfile, setActiveView, styles
  } = props;

  return (
    <ScrollView style={styles.flexScroll} contentContainerStyle={styles.scrollSettings} showsVerticalScrollIndicator={false}>
      <TouchableOpacity style={styles.innerBackBtn} onPress={() => setActiveView('menu')}>
        <Text style={styles.innerBackTxt}>← Back to Menu</Text>
      </TouchableOpacity>
      
      <Text style={styles.acctMainTitle}>Profile</Text>
      
      <View style={{maxWidth: 600, marginTop: 10}}>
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