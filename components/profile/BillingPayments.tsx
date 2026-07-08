// components/profile/BillingPayments.tsx
import React from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';

const CustomCheckboxLocal = ({ value, onValueChange, styles }: { value: boolean, onValueChange: (val: boolean) => void, styles: any }) => (
  <TouchableOpacity activeOpacity={0.7} onPress={() => onValueChange(!value)} style={[styles.customCheckbox, value && styles.customCheckboxChecked]}>
    {value && <Text style={styles.customCheckmark}>✓</Text>}
  </TouchableOpacity>
);

export default function BillingPayments(props: any) {
  const {
    billingTab, setBillingTab, billingSearch, setBillingSearch, billingFilterDate, billingFilterDoc, billingFilterCurrency,
    setFilterModal, filteredInvoices, selectedInvoices, handleSelectAllInvoices, handleSelectInvoice, handleDownloadSelectedPDF,
    handleDownloadReport, handleDownloadSinglePDF, billName, setBillName, billCompany, setBillCompany, billCountry,
    setShowCountryDropdown, billState, setBillState, billAddress, setBillAddress, billCity, setBillCity, billZip, setBillZip,
    billTax, setBillTax, billEmailInvoices, setBillEmailInvoices, isSavingBillInfo, handleSaveBillingInfo, metrics,
    savedPaymentMethods, setAddPaymentModalVisible, setActiveView, showCustomAlert, BILLING_TABS, styles
  } = props;

  return (
    <ScrollView style={styles.flexScroll} contentContainerStyle={styles.scrollSettings} showsVerticalScrollIndicator={false}>
      <TouchableOpacity style={styles.billingBackBtn} onPress={() => setActiveView('menu')}><Text style={styles.billingBackTxt}>← Back to Menu</Text></TouchableOpacity>
      <Text style={styles.billingMainTitle}>Billing and payments</Text>
      <View style={styles.billingTabsWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.billingTabsContainer}>
          {BILLING_TABS.map((tab: string) => (<TouchableOpacity key={tab} style={[styles.billingTab, billingTab === tab && styles.billingTabActive]} onPress={() => setBillingTab(tab)}><Text style={[styles.billingTabTxt, billingTab === tab && styles.billingTabTxtActive]}>{tab}</Text></TouchableOpacity>))}
        </ScrollView>
      </View>

      {billingTab === 'Billing history' && (
        <View style={styles.billingContent}>
          <Text style={styles.billingSubTitle}>Billing history</Text>
          <View style={styles.billingFiltersRow}>
            <View style={styles.billingDropdownGrp}>
              <TouchableOpacity style={[styles.billingFilterBtn, billingFilterDate !== 'Date range' && {borderColor: '#1E293B'}]} onPress={() => setFilterModal({visible: true, type: 'Date range'})}><Text style={styles.billingFilterBtnTxt}>{billingFilterDate} ⌄</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.billingFilterBtn, billingFilterDoc !== 'Document' && {borderColor: '#1E293B'}]} onPress={() => setFilterModal({visible: true, type: 'Document'})}><Text style={styles.billingFilterBtnTxt}>{billingFilterDoc} ⌄</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.billingFilterBtn, billingFilterCurrency !== 'Currency' && {borderColor: '#1E293B'}]} onPress={() => setFilterModal({visible: true, type: 'Currency'})}><Text style={styles.billingFilterBtnTxt}>{billingFilterCurrency} ⌄</Text></TouchableOpacity>
            </View>
            <View style={styles.billingSearchBox}><Text style={styles.billingSearchIcon}>🔍</Text><TextInput style={styles.billingSearchInput} placeholder="Search by invoice or order number" placeholderTextColor="#94A3B8" value={billingSearch} onChangeText={setBillingSearch} /></View>
          </View>
          <View style={styles.billingResultsRow}>
            <Text style={styles.billingResultsTxt}>Showing results 1-{filteredInvoices.length} of {filteredInvoices.length}</Text>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 15}}>
              {selectedInvoices.length > 0 && (<><Text style={{ fontSize: 13, color: '#64748B', fontWeight: '600' }}>Selected ({selectedInvoices.length})</Text><TouchableOpacity style={styles.billingDownloadBtn} onPress={handleDownloadSelectedPDF}><Text style={{color:'#E11D48', marginRight: 6, fontWeight: '800'}}>📄</Text><Text style={[styles.billingDownloadTxt, {color: '#1E293B'}]}>Download selected</Text></TouchableOpacity></>)}
              <TouchableOpacity style={styles.billingDownloadBtn} onPress={handleDownloadReport}><Text style={{color:'#10B981', marginRight: 6, fontWeight: '800'}}>📄</Text><Text style={styles.billingDownloadTxt}>Download report</Text></TouchableOpacity>
            </View>
          </View>
          <View style={{ width: '100%', marginBottom: 20 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={true} style={styles.tableScroll}>
              <View style={styles.tableContainer}>
                <View style={styles.tableHeader}>
                  <View style={[styles.tableColCheck, {alignItems: 'center'}]}><CustomCheckboxLocal value={selectedInvoices.length === filteredInvoices.length && filteredInvoices.length > 0} onValueChange={handleSelectAllInvoices} styles={styles} /></View>
                  <Text style={[styles.tableColHeader, {width: 100}]}>Date</Text><Text style={[styles.tableColHeader, {width: 180}]}>Document</Text><Text style={[styles.tableColHeader, {width: 250}]}>Service</Text><Text style={[styles.tableColHeader, {width: 150}]}>Order</Text><Text style={[styles.tableColHeader, {width: 80}]}>Currency</Text><Text style={[styles.tableColHeader, {width: 80}]}>Total</Text><Text style={[styles.tableColHeader, {width: 60, textAlign: 'center'}]}>PDF</Text>
                </View>
                {filteredInvoices.map((inv: any) => {
                  const isSelected = selectedInvoices.includes(inv.id);
                  return (
                    <View key={inv.id} style={[styles.tableRow, isSelected && styles.tableRowSelected]}>
                      <View style={[styles.tableColCheck, {alignItems: 'center'}]}><CustomCheckboxLocal value={isSelected} onValueChange={() => handleSelectInvoice(inv.id)} styles={styles} /></View>
                      <Text style={[styles.tableColTxt, {width: 100}]}>{inv.date}</Text>
                      <View style={{width: 180}}><Text style={styles.tableColTxt}>{inv.type}</Text><Text style={styles.tableColTxtSub}>{inv.id}</Text></View>
                      <Text style={[styles.tableColTxt, {width: 250}]}>{inv.service}</Text>
                      <TouchableOpacity style={{width: 150}} onPress={() => showCustomAlert('Order Link', `Viewing details for ${inv.order}`)}><Text style={styles.tableLinkTxt}>{inv.order}</Text></TouchableOpacity>
                      <Text style={[styles.tableColTxtBold, {width: 80}]}>{inv.currency}</Text><Text style={[styles.tableColTxtBold, {width: 80}]}>{(parseFloat(inv.total)+48.43).toFixed(2)}</Text>
                      <TouchableOpacity style={{width: 60, alignItems: 'center'}} onPress={() => handleDownloadSinglePDF(inv.id)}><Text style={{fontSize:16, color:'#64748B'}}>↓</Text></TouchableOpacity>
                    </View>
                  );
                })}
                {filteredInvoices.length === 0 && (<View style={{padding: 40, alignItems: 'center'}}><Text style={{color: '#94A3B8', fontSize: 14, fontWeight: '600'}}>No invoices found matching your filters.</Text></View>)}
              </View>
            </ScrollView>
          </View>
          <View style={styles.billingPaginationRow}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 15}}><TouchableOpacity style={styles.billingFilterBtn}><Text style={styles.billingFilterBtnTxt}>1 ⌄</Text></TouchableOpacity><Text style={{color: '#64748B', fontSize: 13}}>of 1</Text><TouchableOpacity><Text style={{color: '#CBD5E1', fontSize: 16}}>〈</Text></TouchableOpacity><TouchableOpacity><Text style={{color: '#CBD5E1', fontSize: 16}}>〉</Text></TouchableOpacity></View>
            <TouchableOpacity style={styles.billingFilterBtn}><Text style={styles.billingFilterBtnTxt}>20 results/page ⌄</Text></TouchableOpacity>
          </View>
        </View>
      )}

      {billingTab === 'Billing info' && (
        <View style={styles.billingContent}>
          <Text style={styles.billingSubTitle}>Billing information</Text>
          <View style={{maxWidth: 600}}>
            <View style={styles.formRow}><Text style={styles.formLabel}>Full name</Text><TextInput style={styles.formInput} value={billName} onChangeText={setBillName} placeholder="Enter your full name" placeholderTextColor="#94A3B8" /></View>
            <View style={styles.formRow}><Text style={styles.formLabel}>Company name</Text><TextInput style={styles.formInput} value={billCompany} onChangeText={setBillCompany} placeholder="Optional" placeholderTextColor="#94A3B8" /></View>
            <View style={styles.formRow}>
              <Text style={styles.formLabel}>Country</Text>
              <TouchableOpacity style={[styles.formInput, {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}]} onPress={() => setShowCountryDropdown(true)}>
                <Text style={{color: billCountry ? '#1E293B' : '#94A3B8', fontSize: 14}}>{billCountry || 'Select a country'}</Text><Text style={{color: '#94A3B8', fontSize: 12}}>▼</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.formRow}><Text style={styles.formLabel}>State/Region</Text><TextInput style={styles.formInput} value={billState} onChangeText={setBillState} placeholder="Optional" placeholderTextColor="#94A3B8" /></View>
            <View style={styles.formRow}><Text style={styles.formLabel}>Address</Text><TextInput style={styles.formInput} value={billAddress} onChangeText={setBillAddress} placeholder="Street or POB" placeholderTextColor="#94A3B8" /></View>
            <View style={styles.formRow}><Text style={styles.formLabel}>City</Text><TextInput style={styles.formInput} value={billCity} onChangeText={setBillCity} placeholder="Enter city" placeholderTextColor="#94A3B8" /></View>
            <View style={styles.formRow}><Text style={styles.formLabel}>Postal code</Text><TextInput style={styles.formInput} value={billZip} onChangeText={setBillZip} placeholder="Enter postal code" placeholderTextColor="#94A3B8" /></View>
            <View style={styles.formRow}><Text style={styles.formLabel}>Tax ID</Text><TextInput style={styles.formInput} value={billTax} onChangeText={setBillTax} placeholder="Optional" placeholderTextColor="#94A3B8" /></View>
            <View style={{marginTop: 20}}>
              <Text style={[styles.formLabel, {fontSize: 15}]}>Invoices</Text>
              <Text style={{fontSize: 13, color: '#64748B', marginBottom: 15}}>You will find your invoices under the <Text style={{textDecorationLine: 'underline'}} onPress={() => setBillingTab('Billing history')}>Billing history</Text> tab.</Text>
              <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 30}}><CustomCheckboxLocal value={billEmailInvoices} onValueChange={setBillEmailInvoices} styles={styles} /><Text style={{fontSize: 13, color: '#334155', marginLeft: 10}}>I want to get invoices via email as well.</Text></View>
            </View>
            <TouchableOpacity style={styles.blackBtnCentered} onPress={handleSaveBillingInfo} disabled={isSavingBillInfo}>{isSavingBillInfo ? <ActivityIndicator color="#FFF" /> : <Text style={styles.blackBtnTxt}>Save Changes</Text>}</TouchableOpacity>
          </View>
        </View>
      )}

      {billingTab === 'Balances' && (
        <View style={styles.billingContent}>
          <Text style={styles.billingSubTitle}>Available balances</Text>
          <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 25}}>
            <View style={{flex: 1, minWidth: 320}}>
              <Text style={{fontSize: 16, fontWeight: '800', color: '#1E293B', marginBottom: 15}}>5minute Balance</Text>
              <View style={styles.balanceCard}>
                <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20}}><Text style={styles.balanceLabel}>Earnings ⓘ</Text><TouchableOpacity onPress={() => setActiveView('seller_earnings')}><Text style={styles.balanceLink}>Your Earnings Page</Text></TouchableOpacity></View>
                <Text style={styles.balanceAmt}>MYR {metrics?.available?.toFixed(2) || '0.00'}</Text>
                <Text style={[styles.balanceDesc, {marginBottom: 30}]}>Available for withdrawal or purchases.</Text>
                <View style={[styles.secDivider, {marginVertical: 25}]} />
                <Text style={[styles.balanceLabel, {marginBottom: 12}]}>From canceled orders ⓘ</Text><Text style={[styles.balanceAmt, {fontSize: 24, marginBottom: 10}]}>MYR 0.00</Text>
              </View>
            </View>
            <View style={{flex: 1, minWidth: 320}}>
              <Text style={{fontSize: 16, fontWeight: '800', color: '#1E293B', marginBottom: 15}}>5minute Credits</Text>
              <View style={styles.balanceCard}>
                <Text style={[styles.balanceLabel, {marginBottom: 20}]}>Credits ⓘ</Text>
                <Text style={styles.balanceAmt}>MYR 0.00</Text>
                <Text style={[styles.balanceDesc, {marginBottom: 30}]}>Use for purchases.</Text>
                <View style={[styles.secDivider, {marginVertical: 25}]} />
                <Text style={{fontSize: 18, fontWeight: '800', color: '#1E293B', marginBottom: 12}}>Like to earn some credits?</Text>
                <Text style={[styles.balanceDesc, {marginBottom: 20}]}>Refer people you know and everyone benefits!</Text>
                <TouchableOpacity style={styles.blackBtnLeft} onPress={() => showCustomAlert('Referral', 'Refer a friend feature coming soon!')}><Text style={styles.blackBtnTxt}>Earn 5minute Credits</Text></TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      )}

      {billingTab === 'Payment methods' && (
        <View style={styles.billingContent}>
          <Text style={styles.billingSubTitle}>Payment methods</Text>
          <Text style={styles.paymentDesc}>Easily manage your payments methods through our secure system.</Text>
          {savedPaymentMethods.map((pm: any, idx: number) => (
            <View key={idx} style={styles.savedPaymentRow}>
              <Text style={styles.savedPaymentIcon}>{pm.type === 'card' ? '💳' : '🅿️'}</Text>
              <Text style={styles.savedPaymentTitle}>{pm.type === 'card' ? 'Credit or debit card' : 'PayPal'}</Text>
              <Text style={styles.savedPaymentStatus}>● Connected</Text>
            </View>
          ))}
          <TouchableOpacity style={styles.addPaymentCard} onPress={() => setAddPaymentModalVisible(true)}><Text style={styles.addPaymentPlus}>+</Text><Text style={styles.addPaymentTxt}>Add a payment method</Text></TouchableOpacity>
        </View>
      )}

      {billingTab === 'Ongoing payments' && (
        <View style={styles.billingContent}>
          <Text style={styles.billingSubTitle}>Ongoing payments</Text>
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
      <View style={{ height: 150 }} />
    </ScrollView>
  );
}