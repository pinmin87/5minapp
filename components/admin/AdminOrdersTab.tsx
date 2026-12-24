// components/admin/AdminOrdersTab.tsx (Split Job Orders vs Receipts + Simple English Labels + Compact Responsive Layout + total_price Fix + Web PDF Download)
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';

type SubTabKey = 'jobs' | 'receipts';
type JobFilterKey = 'all' | 'active' | 'completed' | 'unpaid' | 'cancelled';
type ReceiptFilterKey = 'all' | 'job' | 'pro' | 'ads';

const getOrderAmount = (o: any): number =>
  Number(o?.price_paid) || Number(o?.total_price) || Number(o?.service?.price_lite) || 0;

const getPlatformReceiptType = (o: any): 'pro' | 'ads' | null => {
  const notes = String(o?.notes || '').trim();
  const lower = notes.toLowerCase();
  if (/^INV-PRO/i.test(notes) || lower.includes('pro plan subscription')) return 'pro';
  if (/^INV-AD/i.test(notes) || lower.includes('ads boost')) return 'ads';
  if (o?.buyer_id && o?.seller_id && o.buyer_id === o.seller_id) {
    if (lower.includes('ad') || lower.includes('banner') || lower.includes('boost')) return 'ads';
    return 'pro';
  }
  return null;
};

const parseReceiptMeta = (o: any) => {
  const shortId = String(o?.id || '').slice(0, 8).toUpperCase() || '00000000';
  const kind = getPlatformReceiptType(o) || 'job';
  const notes = String(o?.notes || '').trim();

  let docNo = `INV-${shortId}`;
  let title = o?.service?.title || 'Custom Service';

  if (kind !== 'job' && notes) {
    if (notes.includes('|')) {
      const [left, ...rest] = notes.split('|');
      const cleanLeft = left.trim();
      const cleanRight = rest.join('|').trim();
      if (/^INV-/i.test(cleanLeft)) docNo = cleanLeft;
      if (cleanRight) title = cleanRight;
    } else if (/^INV-/i.test(notes)) {
      docNo = notes;
    } else {
      title = notes;
    }
  }

  return { shortId, kind, docNo, title };
};

const formatDateCompact = (iso?: string | null): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const datePart = d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: '2-digit',
  });
  const timePart = d.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart}, ${timePart}`;
};

const isOrderUnpaid = (o: any): boolean => {
  const st = String(o?.status || '').toLowerCase();
  const paySt = String(o?.payment_status || '').toLowerCase();
  return paySt === 'unpaid' || st === 'unpaid' || st === 'awaiting_payment';
};

const isOrderCancelled = (o: any): boolean => {
  const st = String(o?.status || '').toLowerCase();
  return st === 'cancelled' || st === 'canceled';
};

const getPaymentMeta = (o: any) => {
  const st = String(o?.status || '').toLowerCase();

  if (isOrderUnpaid(o)) {
    return {
      badge: 'UNPAID',
      color: '#BE123C',
      bg: '#FFE4E6',
      note: 'Waiting for payment',
    };
  }
  if (isOrderCancelled(o)) {
    return {
      badge: 'CANCELLED',
      color: '#475569',
      bg: '#E2E8F0',
      note: 'Order cancelled / refunded',
    };
  }
  if (st === 'completed') {
    const completedMs = new Date(o?.updated_at || o?.created_at).getTime();
    const daysPassed = Number.isNaN(completedMs)
      ? 99
      : (Date.now() - completedMs) / (1000 * 3600 * 24);
    if (daysPassed < 7) {
      const left = Math.max(1, Math.ceil(7 - daysPassed));
      return {
        badge: `HOLDING · ${left}D LEFT`,
        color: '#1D4ED8',
        bg: '#DBEAFE',
        note: `7-day hold (${left}d left)`,
      };
    }
    return {
      badge: 'PAID',
      color: '#15803D',
      bg: '#DCFCE7',
      note: 'Ready for payout',
    };
  }
  return {
    badge: 'PAID · ACTIVE',
    color: '#B45309',
    bg: '#FEF3C7',
    note: 'Held safely until done',
  };
};

const triggerReceiptPdfDownload = (params: {
  docNo: string;
  dateStr: string;
  customerName: string;
  itemTitle: string;
  typeLabel: string;
  amount: number;
  statusLabel: string;
}) => {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  try {
    const esc = (s: string) =>
      String(s || '')
        .replace(/[^\x20-\x7E]/g, ' ')
        .replace(/\\/g, '\\\\')
        .replace(/\(/g, '\\(')
        .replace(/\)/g, '\\)');

    let stream = 'BT\n';
    const write = (x: number, y: number, text: string, size: number) => {
      stream += `/F1 ${size} Tf\n1 0 0 1 ${x} ${y} Tm\n(${esc(text)}) Tj\n`;
    };

    write(50, 740, '5minute.', 22);
    write(50, 710, `${params.typeLabel} Receipt`, 15);
    write(50, 682, `Receipt No: ${params.docNo}`, 10);
    write(50, 666, `Date: ${params.dateStr}`, 10);
    write(50, 650, `Customer: ${params.customerName}`, 10);
    write(50, 634, `Status: ${params.statusLabel}`, 10);

    write(50, 592, 'Item', 10);
    write(430, 592, 'Total (MYR)', 10);
    write(50, 570, params.itemTitle.slice(0, 65), 10);
    write(430, 570, params.amount.toFixed(2), 11);

    write(50, 520, 'Thank you for using 5minute.', 9);
    stream += 'ET\n';

    const length = new Blob([stream]).size;
    const pdfData = `%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> >>\nendobj\n4 0 obj\n<< /Length ${length} >>\nstream\n${stream}endstream\nendobj\ntrailer\n<< /Root 1 0 R /Size 5 >>\n%%EOF`;

    const blob = new Blob([pdfData], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${params.docNo.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => window.URL.revokeObjectURL(url), 1000);
  } catch {}
};

export default function AdminOrdersTab({ orders }: { orders?: any[] }) {
  const { width } = useWindowDimensions();
  const isMedium = width >= 680;
  const isWide = width >= 900;

  const [subTab, setSubTab] = useState<SubTabKey>('jobs');
  const [jobFilter, setJobFilter] = useState<JobFilterKey>('all');
  const [receiptFilter, setReceiptFilter] = useState<ReceiptFilterKey>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const safeOrders = Array.isArray(orders) ? orders : [];

  // Split: real buyer-to-provider job orders vs platform self-purchase receipts (Pro / Ads)
  const jobOrders = safeOrders.filter((o) => getPlatformReceiptType(o) === null);
  const proReceipts = safeOrders.filter((o) => getPlatformReceiptType(o) === 'pro');
  const adReceipts = safeOrders.filter((o) => getPlatformReceiptType(o) === 'ads');

  // Job order stats
  const activeJobsCount = jobOrders.filter((o) => {
    const st = String(o?.status || '').toLowerCase();
    return st === 'pending' || st === 'in_progress' || st === 'delivered';
  }).length;
  const completedJobsCount = jobOrders.filter(
    (o) => String(o?.status || '').toLowerCase() === 'completed'
  ).length;
  const unpaidJobsCount = jobOrders.filter(isOrderUnpaid).length;
  const cancelledJobsCount = jobOrders.filter(isOrderCancelled).length;
  const paidJobsTotal = jobOrders
    .filter((o) => !isOrderUnpaid(o) && !isOrderCancelled(o))
    .reduce((sum, o) => sum + getOrderAmount(o), 0);

  const filteredJobs = jobOrders.filter((o) => {
    const st = String(o?.status || '').toLowerCase();
    if (jobFilter === 'unpaid') return isOrderUnpaid(o);
    if (jobFilter === 'cancelled') return isOrderCancelled(o);
    if (jobFilter === 'completed') return st === 'completed';
    if (jobFilter === 'active') return st === 'pending' || st === 'in_progress' || st === 'delivered';
    return true;
  });

  // Receipts stats & filtered list
  const paidReceiptsTotal = safeOrders
    .filter((o) => !isOrderUnpaid(o) && !isOrderCancelled(o))
    .reduce((sum, o) => sum + getOrderAmount(o), 0);

  const cleanSearch = searchQuery.trim().toLowerCase();
  const filteredReceipts = safeOrders.filter((o) => {
    const meta = parseReceiptMeta(o);
    if (receiptFilter !== 'all' && meta.kind !== receiptFilter) return false;
    if (!cleanSearch) return true;
    const buyer = String(o?.buyer_name || '').toLowerCase();
    const seller = String(o?.seller_name || '').toLowerCase();
    return (
      meta.docNo.toLowerCase().includes(cleanSearch) ||
      meta.title.toLowerCase().includes(cleanSearch) ||
      buyer.includes(cleanSearch) ||
      seller.includes(cleanSearch)
    );
  });

  const openProviderProfile = (sellerId?: string | null) => {
    if (!sellerId) return;
    router.push({ pathname: '/public-profile', params: { id: sellerId } });
  };

  const renderProviderLink = (sellerId?: string | null, name?: string | null) => {
    const label = name || 'Provider';
    if (!sellerId) {
      return <Text style={styles.partyName}>{label}</Text>;
    }
    return (
      <TouchableOpacity
        activeOpacity={0.65}
        hitSlop={{ top: 4, bottom: 4, left: 2, right: 4 }}
        onPress={() => openProviderProfile(sellerId)}
        style={styles.inlineLinkBtn}
      >
        <Text style={styles.partyNameLink}>{label}</Text>
        <Text style={styles.partyArrow}>↗</Text>
      </TouchableOpacity>
    );
  };

  const jobFilterChips: { id: JobFilterKey; label: string }[] = [
    { id: 'all', label: `All (${jobOrders.length})` },
    { id: 'active', label: `In Progress (${activeJobsCount})` },
    { id: 'completed', label: `Completed (${completedJobsCount})` },
    { id: 'unpaid', label: `Unpaid (${unpaidJobsCount})` },
    ...(cancelledJobsCount > 0
      ? [{ id: 'cancelled' as JobFilterKey, label: `Cancelled (${cancelledJobsCount})` }]
      : []),
  ];

  const receiptFilterChips: { id: ReceiptFilterKey; label: string }[] = [
    { id: 'all', label: `All (${safeOrders.length})` },
    { id: 'job', label: `Jobs (${jobOrders.length})` },
    { id: 'pro', label: `Pro Plan (${proReceipts.length})` },
    { id: 'ads', label: `Ads (${adReceipts.length})` },
  ];

  return (
    <View style={styles.container}>
      {/* Top Sub-Tabs: Job Orders | Receipts */}
      <View style={styles.tabBarWrap}>
        <View style={[styles.tabBarInner, styles.innerMax]}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.tabBtn, subTab === 'jobs' && styles.tabBtnActive]}
            onPress={() => setSubTab('jobs')}
          >
            <Text style={[styles.tabTxt, subTab === 'jobs' && styles.tabTxtActive]}>Job Orders</Text>
            <Text style={[styles.tabCount, subTab === 'jobs' && styles.tabCountActive]}>
              {jobOrders.length}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.tabBtn, subTab === 'receipts' && styles.tabBtnActive]}
            onPress={() => setSubTab('receipts')}
          >
            <Text style={[styles.tabTxt, subTab === 'receipts' && styles.tabTxtActive]}>
              Receipts
            </Text>
            <Text style={[styles.tabCount, subTab === 'receipts' && styles.tabCountActive]}>
              {safeOrders.length}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollPad} showsVerticalScrollIndicator={false}>
        <View style={styles.innerMax}>
          {subTab === 'jobs' ? (
            <>
              {/* Slim Summary Strip */}
              <View style={[styles.darkStrip, isMedium && styles.darkStripRow]}>
                <View style={styles.stripMainBlock}>
                  <Text style={styles.stripLabel}>JOB ORDERS (BUYER → PROVIDER)</Text>
                  <Text style={styles.stripBigVal}>
                    MYR {paidJobsTotal.toFixed(2)}{' '}
                    <Text style={styles.stripSubVal}>paid total</Text>
                  </Text>
                </View>
                <View style={styles.stripMetricsRow}>
                  <View style={styles.stripMetricItem}>
                    <Text
                      style={[
                        styles.stripMetricNum,
                        activeJobsCount > 0 && { color: '#FDCB02' },
                      ]}
                    >
                      {activeJobsCount}
                    </Text>
                    <Text style={styles.stripMetricLbl}>Active</Text>
                  </View>
                  <View style={styles.stripDivider} />
                  <View style={styles.stripMetricItem}>
                    <Text style={styles.stripMetricNum}>{completedJobsCount}</Text>
                    <Text style={styles.stripMetricLbl}>Done</Text>
                  </View>
                  <View style={styles.stripDivider} />
                  <View style={styles.stripMetricItem}>
                    <Text
                      style={[
                        styles.stripMetricNum,
                        unpaidJobsCount > 0 && { color: '#FDA4AF' },
                      ]}
                    >
                      {unpaidJobsCount}
                    </Text>
                    <Text style={styles.stripMetricLbl}>Unpaid</Text>
                  </View>
                </View>
              </View>

              {/* Status Filter Chips */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
                style={{ marginBottom: 10 }}
              >
                {jobFilterChips.map((c) => {
                  const selected = jobFilter === c.id;
                  return (
                    <TouchableOpacity
                      key={c.id}
                      activeOpacity={0.8}
                      style={[styles.filterChip, selected && styles.filterChipActive]}
                      onPress={() => setJobFilter(c.id)}
                    >
                      <Text style={[styles.filterChipTxt, selected && styles.filterChipTxtActive]}>
                        {c.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {filteredJobs.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyTxt}>No job orders here yet.</Text>
                </View>
              ) : (
                <View style={styles.listStack}>
                  {filteredJobs.map((o) => {
                    const price = getOrderAmount(o);
                    const payMeta = getPaymentMeta(o);
                    const shortId = String(o?.id || '').slice(0, 8).toUpperCase();
                    const workStatus = String(o?.status || 'pending')
                      .replace(/_/g, ' ')
                      .toUpperCase();
                    const cancelled = isOrderCancelled(o);

                    return (
                      <View
                        key={o.id}
                        style={[
                          styles.compactCard,
                          cancelled && styles.mutedCard,
                          isMedium && styles.rowWide,
                        ]}
                      >
                        {/* Left: Order ID + Title + Buyer & Provider */}
                        <View style={styles.colInfo}>
                          <View style={styles.inlineMetaRow}>
                            <Text style={styles.docId}>#{shortId}</Text>
                            <View style={styles.workPill}>
                              <Text style={styles.workPillTxt}>{workStatus}</Text>
                            </View>
                            <View style={[styles.statusBadge, { backgroundColor: payMeta.bg }]}>
                              <Text style={[styles.statusBadgeTxt, { color: payMeta.color }]}>
                                {payMeta.badge}
                              </Text>
                            </View>
                          </View>

                          <TouchableOpacity
                            activeOpacity={0.7}
                            onPress={() =>
                              router.push({ pathname: '/order-detail', params: { id: o.id } })
                            }
                          >
                            <Text style={styles.itemTitle} numberOfLines={1}>
                              {o?.service?.title || 'Custom Service Order'}
                            </Text>
                          </TouchableOpacity>

                          <View style={styles.partiesRow}>
                            <Text style={styles.partyLabel}>
                              Buyer: <Text style={styles.partyName}>{o?.buyer_name || 'Buyer'}</Text>
                            </Text>
                            <Text style={styles.partyDot}>·</Text>
                            <View style={styles.partyInlineWrap}>
                              <Text style={styles.partyLabel}>Provider: </Text>
                              {renderProviderLink(o?.seller_id, o?.seller_name)}
                            </View>
                          </View>
                        </View>

                        {/* Middle: Date & Hold Note */}
                        <View style={[styles.colTime, isMedium && styles.colTimeWide]}>
                          <Text style={styles.timeLine}>
                            <Text style={styles.timeKey}>Date: </Text>
                            {formatDateCompact(o?.created_at)}
                          </Text>
                          <Text style={styles.timeNote}>{payMeta.note}</Text>
                        </View>

                        {/* Right: Price + View Button */}
                        <View style={[styles.colActions, isMedium && styles.colActionsRight]}>
                          <Text style={styles.amountTxt}>MYR {price.toFixed(2)}</Text>
                          <TouchableOpacity
                            activeOpacity={0.8}
                            style={styles.viewBtn}
                            onPress={() =>
                              router.push({ pathname: '/order-detail', params: { id: o.id } })
                            }
                          >
                            <Text style={styles.viewBtnTxt}>View →</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </>
          ) : (
            <>
              {/* Receipts Summary Strip */}
              <View style={[styles.darkStrip, isMedium && styles.darkStripRow]}>
                <View style={styles.stripMainBlock}>
                  <Text style={styles.stripLabel}>ALL RECEIPTS & BILLS</Text>
                  <Text style={styles.stripBigVal}>
                    MYR {paidReceiptsTotal.toFixed(2)}{' '}
                    <Text style={styles.stripSubVal}>paid total</Text>
                  </Text>
                </View>
                <View style={styles.stripMetricsRow}>
                  <View style={styles.stripMetricItem}>
                    <Text style={styles.stripMetricNum}>{jobOrders.length}</Text>
                    <Text style={styles.stripMetricLbl}>Jobs</Text>
                  </View>
                  <View style={styles.stripDivider} />
                  <View style={styles.stripMetricItem}>
                    <Text style={styles.stripMetricNum}>{proReceipts.length}</Text>
                    <Text style={styles.stripMetricLbl}>Pro Plan</Text>
                  </View>
                  <View style={styles.stripDivider} />
                  <View style={styles.stripMetricItem}>
                    <Text style={styles.stripMetricNum}>{adReceipts.length}</Text>
                    <Text style={styles.stripMetricLbl}>Ads</Text>
                  </View>
                </View>
              </View>

              {/* Type Filter + Search */}
              <View style={[styles.toolbarRow, !isWide && styles.toolbarCol]}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipRow}
                >
                  {receiptFilterChips.map((c) => {
                    const selected = receiptFilter === c.id;
                    return (
                      <TouchableOpacity
                        key={c.id}
                        activeOpacity={0.8}
                        style={[styles.filterChip, selected && styles.filterChipActive]}
                        onPress={() => setReceiptFilter(c.id)}
                      >
                        <Text style={[styles.filterChipTxt, selected && styles.filterChipTxtActive]}>
                          {c.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                <View style={[styles.searchBox, !isWide && { width: '100%' }]}>
                  <Text style={styles.searchIcon}>🔍</Text>
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search receipt no, name, or item..."
                    placeholderTextColor="#94A3B8"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                  />
                  {searchQuery ? (
                    <TouchableOpacity onPress={() => setSearchQuery('')}>
                      <Text style={styles.clearSearchTxt}>✕</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>

              {filteredReceipts.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyTxt}>No receipts found.</Text>
                </View>
              ) : (
                <View style={styles.listStack}>
                  {filteredReceipts.map((o) => {
                    const meta = parseReceiptMeta(o);
                    const amount = getOrderAmount(o);
                    const dateStr = formatDateCompact(o?.created_at);
                    const unpaid = isOrderUnpaid(o);
                    const cancelled = isOrderCancelled(o);
                    const isPlatform = meta.kind !== 'job';

                    const typeLabel =
                      meta.kind === 'pro' ? 'PRO PLAN' : meta.kind === 'ads' ? 'ADS' : 'JOB';
                    const typePillStyle =
                      meta.kind === 'pro'
                        ? styles.typePro
                        : meta.kind === 'ads'
                        ? styles.typeAds
                        : styles.typeJob;
                    const typeTxtStyle =
                      meta.kind === 'pro'
                        ? styles.typeProTxt
                        : meta.kind === 'ads'
                        ? styles.typeAdsTxt
                        : styles.typeJobTxt;

                    const statusLabel = unpaid ? 'UNPAID' : cancelled ? 'CANCELLED' : 'PAID';
                    const statusBg = unpaid ? '#FFE4E6' : cancelled ? '#E2E8F0' : '#DCFCE7';
                    const statusColor = unpaid ? '#BE123C' : cancelled ? '#475569' : '#15803D';

                    const customerName = isPlatform
                      ? o?.seller_name || o?.buyer_name || 'Provider'
                      : o?.buyer_name || 'Buyer';

                    return (
                      <View
                        key={`rec_${o.id}`}
                        style={[
                          styles.compactCard,
                          cancelled && styles.mutedCard,
                          isMedium && styles.rowWide,
                        ]}
                      >
                        <View style={styles.colInfo}>
                          <View style={styles.inlineMetaRow}>
                            <Text style={styles.docId}>{meta.docNo}</Text>
                            <View style={[styles.typePill, typePillStyle]}>
                              <Text style={[styles.typePillTxt, typeTxtStyle]}>{typeLabel}</Text>
                            </View>
                            <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
                              <Text style={[styles.statusBadgeTxt, { color: statusColor }]}>
                                {statusLabel}
                              </Text>
                            </View>
                          </View>

                          <Text style={styles.itemTitle} numberOfLines={1}>
                            {meta.title}
                          </Text>

                          <View style={styles.partiesRow}>
                            <Text style={styles.partyLabel}>Paid by: </Text>
                            {isPlatform ? (
                              renderProviderLink(o?.seller_id || o?.buyer_id, customerName)
                            ) : (
                              <>
                                <Text style={styles.partyName}>{customerName}</Text>
                                <Text style={styles.partyDot}>→</Text>
                                {renderProviderLink(o?.seller_id, o?.seller_name)}
                              </>
                            )}
                          </View>
                        </View>

                        <View style={[styles.colTime, isMedium && styles.colTimeWide]}>
                          <Text style={styles.timeLine}>
                            <Text style={styles.timeKey}>Date: </Text>
                            {dateStr}
                          </Text>
                          <Text style={styles.timeNote}>
                            {isPlatform ? 'Paid to 5minute' : 'Buyer to provider'}
                          </Text>
                        </View>

                        <View style={[styles.colActions, isMedium && styles.colActionsRight]}>
                          <Text style={styles.amountTxt}>MYR {amount.toFixed(2)}</Text>
                          <View style={styles.btnGroup}>
                            {!isPlatform && (
                              <TouchableOpacity
                                activeOpacity={0.8}
                                style={styles.viewBtn}
                                onPress={() =>
                                  router.push({ pathname: '/order-detail', params: { id: o.id } })
                                }
                              >
                                <Text style={styles.viewBtnTxt}>Order</Text>
                              </TouchableOpacity>
                            )}
                            {Platform.OS === 'web' && (
                              <TouchableOpacity
                                activeOpacity={0.8}
                                style={styles.pdfBtn}
                                onPress={() =>
                                  triggerReceiptPdfDownload({
                                    docNo: meta.docNo,
                                    dateStr,
                                    customerName,
                                    itemTitle: meta.title,
                                    typeLabel,
                                    amount,
                                    statusLabel,
                                  })
                                }
                              >
                                <Text style={styles.pdfBtnTxt}>PDF ↓</Text>
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  innerMax: { width: '100%', maxWidth: 1120, alignSelf: 'center' },
  scrollPad: { padding: 14, paddingBottom: 110 },

  // Sub-tabs bar
  tabBarWrap: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  tabBarInner: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  tabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
  },
  tabBtnActive: { backgroundColor: '#18181B' },
  tabTxt: { fontSize: 12, fontWeight: '700', color: '#475569' },
  tabTxtActive: { color: '#FDCB02', fontWeight: '800' },
  tabCount: { fontSize: 10.5, fontWeight: '700', color: '#94A3B8', fontVariant: ['tabular-nums'] },
  tabCountActive: { color: '#A1A1AA' },

  // Dark summary strip
  darkStrip: {
    backgroundColor: '#18181B',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 12,
    gap: 10,
  },
  darkStripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 18,
  },
  stripMainBlock: { flex: 1, minWidth: 200, gap: 2 },
  stripLabel: { fontSize: 9.5, fontWeight: '800', color: '#FDCB02', letterSpacing: 0.6 },
  stripBigVal: {
    fontSize: 19,
    fontWeight: '900',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  stripSubVal: { fontSize: 12, fontWeight: '500', color: '#A1A1AA' },
  stripMetricsRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stripMetricItem: { alignItems: 'center', minWidth: 44 },
  stripMetricNum: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  stripMetricLbl: { fontSize: 10, fontWeight: '600', color: '#A1A1AA', marginTop: 1 },
  stripDivider: { width: 1, height: 22, backgroundColor: '#27272A' },

  // Filters & search
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  toolbarCol: { flexDirection: 'column', alignItems: 'stretch' },
  chipRow: { gap: 6, alignItems: 'center' },
  filterChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterChipActive: { backgroundColor: '#FDCB02', borderColor: '#18181B' },
  filterChipTxt: { fontSize: 11, fontWeight: '700', color: '#475569' },
  filterChipTxtActive: { color: '#18181B', fontWeight: '800' },

  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 999,
    paddingHorizontal: 12,
    width: 280,
    height: 34,
    gap: 6,
  },
  searchIcon: { fontSize: 12 },
  searchInput: {
    flex: 1,
    fontSize: 12,
    color: '#18181B',
    paddingVertical: 0,
    ...Platform.select({ web: { outlineStyle: 'none' as any }, default: {} }),
  },
  clearSearchTxt: { fontSize: 12, fontWeight: '800', color: '#64748B', paddingLeft: 4 },

  listStack: { gap: 8 },
  emptyBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  emptyTxt: { textAlign: 'center', color: '#94A3B8', fontWeight: '700', fontSize: 12.5 },

  // Compact row card
  compactCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 8,
  },
  mutedCard: { opacity: 0.72 },
  rowWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  colInfo: { flex: 1.5, minWidth: 0, gap: 4 },
  colTime: { gap: 2 },
  colTimeWide: { flex: 0.9, minWidth: 165 },
  colActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  colActionsRight: {
    paddingTop: 0,
    borderTopWidth: 0,
    justifyContent: 'flex-end',
    flexShrink: 0,
  },

  inlineMetaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  docId: {
    fontSize: 11,
    fontWeight: '900',
    color: '#18181B',
    fontVariant: ['tabular-nums'],
  },
  itemTitle: { fontSize: 13.5, fontWeight: '800', color: '#18181B' },
  partiesRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4 },
  partyInlineWrap: { flexDirection: 'row', alignItems: 'center' },
  partyLabel: { fontSize: 11.5, color: '#64748B' },
  partyName: { fontSize: 11.5, fontWeight: '700', color: '#1E293B' },
  partyDot: { fontSize: 11.5, color: '#94A3B8', marginHorizontal: 2 },
  inlineLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  partyNameLink: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#18181B',
    textDecorationLine: 'underline',
    textDecorationColor: '#A1A1AA',
  },
  partyArrow: { fontSize: 10, fontWeight: '800', color: '#64748B' },

  timeLine: { fontSize: 11, color: '#475569', fontVariant: ['tabular-nums'] },
  timeKey: { fontWeight: '800', color: '#1E293B' },
  timeNote: { fontSize: 10.5, color: '#64748B' },

  workPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  workPillTxt: { fontSize: 8.5, fontWeight: '800', color: '#475569', letterSpacing: 0.3 },

  typePill: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  typePro: { backgroundColor: '#18181B' },
  typeAds: { backgroundColor: '#FEF3C7' },
  typeJob: { backgroundColor: '#E0F2FE' },
  typePillTxt: { fontSize: 8.5, fontWeight: '900', letterSpacing: 0.3 },
  typeProTxt: { color: '#FDCB02' },
  typeAdsTxt: { color: '#B45309' },
  typeJobTxt: { color: '#0369A1' },

  statusBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  statusBadgeTxt: { fontSize: 8.5, fontWeight: '900', letterSpacing: 0.3 },

  amountTxt: {
    fontSize: 14,
    fontWeight: '900',
    color: '#15803D',
    fontVariant: ['tabular-nums'],
    minWidth: 88,
    textAlign: 'right',
  },
  btnGroup: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  viewBtn: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
  },
  viewBtnTxt: { fontSize: 11, fontWeight: '800', color: '#18181B' },
  pdfBtn: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
  },
  pdfBtnTxt: { fontSize: 11, fontWeight: '900', color: '#18181B' },
});