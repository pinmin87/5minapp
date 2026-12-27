// components/profile/WorkspaceViews.tsx
// Buyer & Provider workspace sub-views: AllJobsLocal, InviteSellersLocal, SellerServicesLocal, SellerEarningsLocal
// Safe for Web, iOS, and Android.

import { router } from 'expo-router';
import { useState } from 'react';
import {
    FlatList,
    Image,
    Platform,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from 'react-native';
import { FONT_SANS } from '../../theme';
import {
    formatDate,
    formatJobBudget,
    formatShortDate,
    MOCK_ALL_JOBS_TESTING,
    MOCK_SELLERS,
    parseJsonArray,
    SERVICE_STATUS_TABS,
} from './accountHelpers';
import { PillButton } from './ProfileUI';

// Upwork-style responsive Invite Providers view with full dark/light theme support
export const InviteSellersLocal = ({
  jobData,
  setActiveView,
  showCustomAlert,
  colors,
  isDark,
}: any) => {
  const { width } = useWindowDimensions();
  const isSplit = width >= 860;
  const [activeTab, setActiveTab] = useState<'invite' | 'offers'>('invite');
  const [invitedSellers, setInvitedSellers] = useState<string[]>([]);

  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#5E5E5E';
  const hairline = isDark ? colors.border : '#EFEFEF';
  const cardBg = isDark ? colors.surface : '#FFFFFF';
  const cardBorder = isDark ? colors.border : '#E5E7EB';
  const subtleBg = isDark ? colors.surfaceMuted : '#F7F7F8';
  const activeUnderline = isDark ? '#FDCB02' : '#18181B';

  const handleSendInviteLocal = (seller: any) => {
    if (invitedSellers.includes(seller.id)) return;
    setInvitedSellers((prev) => [...prev, seller.id]);
    showCustomAlert(
      'Invitation Sent',
      `You have invited ${seller.name} to quote for this job.`,
      true
    );
  };

  const budgetDisplay = formatJobBudget(jobData);
  const offersCount = Number(jobData?.offersCount) || 0;

  return (
    <ScrollView
      style={styles.flexScroll}
      contentContainerStyle={styles.scrollSettings}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity
        activeOpacity={0.7}
        style={[
          styles.innerBackBtn,
          { borderBottomColor: hairline },
          Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
        ]}
        onPress={() => setActiveView('all_jobs')}
      >
        <Text style={[styles.innerBackTxt, { color: primaryText }]}>← Back to All Jobs</Text>
      </TouchableOpacity>

      <View style={[styles.inviteLayout, isSplit && styles.inviteLayoutSplit]}>
        <View
          style={[
            styles.inviteSummaryCard,
            isSplit && styles.inviteSummaryCardSplit,
            { backgroundColor: subtleBg, borderColor: cardBorder },
          ]}
        >
          <View
            style={[
              styles.jobStatusPill,
              {
                backgroundColor: isDark ? 'rgba(34, 197, 94, 0.14)' : '#ECFDF5',
                borderColor: isDark ? 'rgba(34, 197, 94, 0.32)' : '#BBF7D0',
                alignSelf: 'flex-start',
                marginBottom: 12,
              },
            ]}
          >
            <Text style={[styles.jobStatusPillTxt, { color: isDark ? '#4ADE80' : '#15803D' }]}>
              OPEN FOR QUOTES
            </Text>
          </View>

          <Text style={[styles.inviteSummaryTitle, { color: primaryText }]}>
            {jobData?.title || 'Home Aircond Chemical Cleaning'}
          </Text>

          {jobData?.category ? (
            <Text style={[styles.inviteSummaryCat, { color: secondaryText }]}>
              {jobData.category}
            </Text>
          ) : null}

          <View style={[styles.inviteSummaryDivider, { backgroundColor: hairline }]} />

          <View style={styles.inviteMetaList}>
            <View style={styles.inviteMetaItem}>
              <Text style={[styles.inviteMetaLabel, { color: secondaryText }]}>Work type</Text>
              <Text style={[styles.inviteMetaVal, { color: primaryText }]}>
                {jobData?.jobType || 'One-time'} task
              </Text>
            </View>
            <View style={styles.inviteMetaItem}>
              <Text style={[styles.inviteMetaLabel, { color: secondaryText }]}>Budget</Text>
              <Text
                style={[
                  styles.inviteMetaVal,
                  { color: primaryText, fontVariant: ['tabular-nums'] },
                ]}
              >
                {budgetDisplay}
              </Text>
            </View>
            <View style={styles.inviteMetaItem}>
              <Text style={[styles.inviteMetaLabel, { color: secondaryText }]}>
                Delivery timeline
              </Text>
              <Text style={[styles.inviteMetaVal, { color: primaryText }]}>
                {jobData?.budgetPrefs?.date || 'Flexible'}
              </Text>
            </View>
            {jobData?.location ? (
              <View style={styles.inviteMetaItem}>
                <Text style={[styles.inviteMetaLabel, { color: secondaryText }]}>Location</Text>
                <Text style={[styles.inviteMetaVal, { color: primaryText }]}>
                  {jobData.location}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.inviteMainCol}>
          <View style={[styles.jobsTabsBar, { borderBottomColor: hairline }]}>
            <TouchableOpacity
              activeOpacity={0.75}
              style={[
                styles.jobsTabBtn,
                activeTab === 'invite' && { borderBottomColor: activeUnderline },
                Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
              ]}
              onPress={() => setActiveTab('invite')}
            >
              <Text
                style={[
                  styles.jobsTabTxt,
                  { color: activeTab === 'invite' ? primaryText : secondaryText },
                  activeTab === 'invite' && styles.jobsTabTxtActive,
                ]}
              >
                Invite providers ({MOCK_SELLERS.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              style={[
                styles.jobsTabBtn,
                activeTab === 'offers' && { borderBottomColor: activeUnderline },
                Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
              ]}
              onPress={() => setActiveTab('offers')}
            >
              <Text
                style={[
                  styles.jobsTabTxt,
                  { color: activeTab === 'offers' ? primaryText : secondaryText },
                  activeTab === 'offers' && styles.jobsTabTxtActive,
                ]}
              >
                Offers ({offersCount})
              </Text>
            </TouchableOpacity>
          </View>

          {activeTab === 'invite' ? (
            <View style={{ marginTop: 18 }}>
              <Text style={[styles.inviteCountHint, { color: secondaryText }]}>
                {MOCK_SELLERS.length} verified local providers match this job
              </Text>

              <View style={styles.inviteCardsStack}>
                {MOCK_SELLERS.map((sl: any) => {
                  const isInvited = invitedSellers.includes(sl.id);
                  return (
                    <View
                      key={sl.id}
                      style={[
                        styles.flCard,
                        { backgroundColor: cardBg, borderColor: cardBorder },
                        !isDark && styles.softCardShadow,
                      ]}
                    >
                      <View style={styles.flHeader}>
                        <View style={styles.flIdentity}>
                          <Image
                            source={{ uri: sl.logo }}
                            style={[styles.flLogo, { backgroundColor: subtleBg }]}
                          />
                          <View style={{ flex: 1, minWidth: 0 }}>
                            <View style={styles.flNameRow}>
                              <Text style={[styles.flName, { color: primaryText }]} numberOfLines={1}>
                                {sl.name}
                              </Text>
                              {sl.vetted ? (
                                <View
                                  style={[
                                    styles.flMiniBadge,
                                    { backgroundColor: isDark ? colors.brandSoft : '#FEF9C3' },
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.flMiniBadgeTxt,
                                      { color: isDark ? '#FDCB02' : '#854D0E' },
                                    ]}
                                  >
                                    Verified
                                  </Text>
                                </View>
                              ) : sl.level ? (
                                <View
                                  style={[styles.flMiniBadge, { backgroundColor: subtleBg }]}
                                >
                                  <Text style={[styles.flMiniBadgeTxt, { color: secondaryText }]}>
                                    {sl.level}
                                  </Text>
                                </View>
                              ) : null}
                            </View>
                            <Text style={[styles.flMeta, { color: secondaryText }]} numberOfLines={1}>
                              ★ {sl.rating} ({sl.reviews}) · {sl.type} · {sl.location}
                            </Text>
                          </View>
                        </View>

                        <PillButton
                          title={isInvited ? '✓ Invitation sent' : 'Send invitation'}
                          variant={isInvited ? 'ghost' : 'brand'}
                          size="sm"
                          disabled={isInvited}
                          isDark={isDark}
                          onPress={() => handleSendInviteLocal(sl)}
                        />
                      </View>

                      {Array.isArray(sl.tags) && sl.tags.length > 0 && (
                        <View style={styles.flTagsRow}>
                          {sl.tags.map((tag: string) => (
                            <View
                              key={`${sl.id}_${tag}`}
                              style={[
                                styles.flTagPill,
                                { backgroundColor: subtleBg, borderColor: hairline },
                              ]}
                            >
                              <Text style={[styles.flTagTxt, { color: secondaryText }]}>
                                {tag}
                              </Text>
                            </View>
                          ))}
                        </View>
                      )}

                      <View style={[styles.flFooter, { borderTopColor: hairline }]}>
                        <Text style={[styles.flPrice, { color: primaryText }]}>{sl.price}</Text>
                        {sl.responsive ? (
                          <Text
                            style={[
                              styles.flResponsiveTxt,
                              { color: isDark ? '#4ADE80' : '#15803D' },
                            ]}
                          >
                            ● Usually responds quickly
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          ) : (
            <View style={styles.jobsEmptyBox}>
              <Text style={styles.jobsEmptyIcon}>📬</Text>
              <Text style={[styles.jobsEmptyTitle, { color: primaryText }]}>No offers yet</Text>
              <Text style={[styles.jobsEmptySub, { color: secondaryText }]}>
                Providers are reviewing your job request. Invite matching specialists to receive
                quotes faster.
              </Text>
              <PillButton
                title="Browse matching providers"
                variant="brand"
                isDark={isDark}
                onPress={() => setActiveTab('invite')}
              />
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
};

// Upwork-style All Jobs view aligned with Buyer Orders typography, pill search & underline tabs
export const AllJobsLocal = ({ setActiveView, onNavigateToInvite, colors, isDark }: any) => {
  const { width } = useWindowDimensions();
  const isWide = width >= 768;
  const [jobs] = useState<any[]>(MOCK_ALL_JOBS_TESTING);
  const [filterTab, setFilterTab] = useState<'all' | 'open' | 'one_time' | 'ongoing'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#5E5E5E';
  const hairline = isDark ? colors.border : '#EFEFEF';
  const cardBg = isDark ? colors.surface : '#FFFFFF';
  const cardBorder = isDark ? colors.border : '#E5E7EB';
  const subtleBg = isDark ? colors.surfaceMuted : '#F4F4F5';
  const activeUnderline = isDark ? '#FDCB02' : '#18181B';

  const openCount = jobs.filter((j) => (j.status || 'open') === 'open').length;
  const oneTimeCount = jobs.filter((j) => (j.jobType || '').toLowerCase() === 'one-time').length;
  const ongoingCount = jobs.filter((j) => (j.jobType || '').toLowerCase() === 'ongoing').length;

  const tabs: { key: 'all' | 'open' | 'one_time' | 'ongoing'; label: string }[] = [
    { key: 'all', label: `All (${jobs.length})` },
    { key: 'open', label: `Open (${openCount})` },
    { key: 'one_time', label: `One-time (${oneTimeCount})` },
    { key: 'ongoing', label: `Ongoing (${ongoingCount})` },
  ];

  const q = searchQuery.trim().toLowerCase();
  const filteredJobs = jobs.filter((job) => {
    if (filterTab === 'open' && (job.status || 'open') !== 'open') return false;
    if (filterTab === 'one_time' && (job.jobType || '').toLowerCase() !== 'one-time') return false;
    if (filterTab === 'ongoing' && (job.jobType || '').toLowerCase() !== 'ongoing') return false;
    if (!q) return true;
    return (
      String(job.title || '').toLowerCase().includes(q) ||
      String(job.category || '').toLowerCase().includes(q) ||
      String(job.location || '').toLowerCase().includes(q) ||
      String(job.jobType || '').toLowerCase().includes(q)
    );
  });

  return (
    <ScrollView
      style={styles.flexScroll}
      contentContainerStyle={styles.scrollSettings}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity
        activeOpacity={0.7}
        style={[
          styles.innerBackBtn,
          { borderBottomColor: hairline },
          Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
        ]}
        onPress={() => setActiveView('menu')}
      >
        <Text style={[styles.innerBackTxt, { color: primaryText }]}>← Back to Menu</Text>
      </TouchableOpacity>

      <View style={[styles.jobsHeaderRow, isWide && styles.jobsHeaderRowWide]}>
        <View style={{ flex: 1, minWidth: 220 }}>
          <Text
            style={[
              styles.jobsPageTitle,
              isWide && styles.jobsPageTitleWide,
              { color: primaryText },
            ]}
          >
            All Jobs
          </Text>
          <Text style={[styles.jobsPageSub, { color: secondaryText }]}>
            Manage your posted job briefs, track quotes, and invite local providers.
          </Text>
        </View>

        <View style={[styles.jobsHeaderControls, !isWide && { width: '100%' }]}>
          <View
            style={[
              styles.jobsSearchPill,
              {
                backgroundColor: subtleBg,
                borderColor: isDark ? colors.borderStrong : '#E4E4E7',
              },
              !isWide && { flex: 1, minWidth: 0 },
            ]}
          >
            <Text style={styles.jobsSearchIcon}>🔍</Text>
            <TextInput
              style={[styles.jobsSearchInput, { color: primaryText }]}
              placeholder="Search jobs"
              placeholderTextColor={colors.textMuted || '#95979D'}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setSearchQuery('')}
                style={Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null}
              >
                <Text style={{ fontSize: 12, color: secondaryText, paddingHorizontal: 4 }}>✕</Text>
              </TouchableOpacity>
            )}
          </View>

          <PillButton
            title="+ Post a Job"
            variant="brand"
            size="md"
            isDark={isDark}
            onPress={() => router.push('/post-brief')}
          />
        </View>
      </View>

      <View style={[styles.jobsTabsBar, { borderBottomColor: hairline }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.jobsTabsScroll}
        >
          {tabs.map((tab) => {
            const active = filterTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                activeOpacity={0.75}
                style={[
                  styles.jobsTabBtn,
                  active && { borderBottomColor: activeUnderline },
                  Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
                ]}
                onPress={() => setFilterTab(tab.key)}
              >
                <Text
                  style={[
                    styles.jobsTabTxt,
                    { color: active ? primaryText : secondaryText },
                    active && styles.jobsTabTxtActive,
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {filteredJobs.length === 0 ? (
        <View style={styles.jobsEmptyBox}>
          <Text style={styles.jobsEmptyIcon}>📋</Text>
          <Text style={[styles.jobsEmptyTitle, { color: primaryText }]}>No jobs found</Text>
          <Text style={[styles.jobsEmptySub, { color: secondaryText }]}>
            {q || filterTab !== 'all'
              ? 'No posted jobs match your current search or filter.'
              : 'Post a job brief to get free quotes from verified local providers.'}
          </Text>
          {q || filterTab !== 'all' ? (
            <PillButton
              title="Clear filters"
              variant="outline"
              isDark={isDark}
              onPress={() => {
                setSearchQuery('');
                setFilterTab('all');
              }}
            />
          ) : (
            <PillButton
              title="+ Post a Job"
              variant="brand"
              isDark={isDark}
              onPress={() => router.push('/post-brief')}
            />
          )}
        </View>
      ) : (
        <View style={styles.jobsCardsStack}>
          {filteredJobs.map((job: any) => {
            const isHovered = Platform.OS === 'web' && hoveredId === job.id;
            const offersCount = Number(job.offersCount) || 0;
            const hoverProps =
              Platform.OS === 'web'
                ? ({
                    onMouseEnter: () => setHoveredId(job.id),
                    onMouseLeave: () => setHoveredId((prev) => (prev === job.id ? null : prev)),
                  } as any)
                : {};

            return (
              <View
                key={job.id}
                style={[
                  styles.jobCard,
                  {
                    backgroundColor: cardBg,
                    borderColor: isHovered ? (isDark ? '#FDCB02' : '#D4D4D8') : cardBorder,
                  },
                  !isDark && styles.softCardShadow,
                  Platform.OS === 'web'
                    ? ({ transition: 'border-color 150ms ease, box-shadow 150ms ease' } as any)
                    : null,
                ]}
                {...hoverProps}
              >
                <View style={styles.jobCardTopRow}>
                  <View style={styles.jobCardBadges}>
                    <View
                      style={[
                        styles.jobStatusPill,
                        {
                          backgroundColor: isDark ? 'rgba(34, 197, 94, 0.14)' : '#ECFDF5',
                          borderColor: isDark ? 'rgba(34, 197, 94, 0.32)' : '#BBF7D0',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.jobStatusPillTxt,
                          { color: isDark ? '#4ADE80' : '#15803D' },
                        ]}
                      >
                        OPEN FOR QUOTES
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.jobTypePill,
                        { backgroundColor: subtleBg, borderColor: hairline },
                      ]}
                    >
                      <Text style={[styles.jobTypePillTxt, { color: secondaryText }]}>
                        {job.jobType || 'One-time'}
                      </Text>
                    </View>
                  </View>

                  <Text
                    style={[styles.jobPostedDate, { color: colors.textMuted || secondaryText }]}
                  >
                    Posted {formatShortDate(job.created_at)}
                  </Text>
                </View>

                <Text style={[styles.jobCardTitle, { color: primaryText }]}>{job.title}</Text>

                {(job.category || job.location) && (
                  <Text
                    style={[styles.jobCardSubMeta, { color: secondaryText }]}
                    numberOfLines={1}
                  >
                    {[job.category, job.location].filter(Boolean).join(' · ')}
                  </Text>
                )}

                <View style={[styles.jobCardFooter, { borderTopColor: hairline }]}>
                  <View style={styles.jobMetaGrid}>
                    <View style={styles.jobMetaCell}>
                      <Text
                        style={[styles.jobMetaLabel, { color: colors.textMuted || secondaryText }]}
                      >
                        Budget
                      </Text>
                      <Text style={[styles.jobMetaValue, { color: primaryText }]}>
                        {formatJobBudget(job)}
                      </Text>
                    </View>

                    <View style={styles.jobMetaCell}>
                      <Text
                        style={[styles.jobMetaLabel, { color: colors.textMuted || secondaryText }]}
                      >
                        Timeline
                      </Text>
                      <Text style={[styles.jobMetaValue, { color: primaryText }]}>
                        {job?.budgetPrefs?.date || 'Flexible'}
                      </Text>
                    </View>

                    <View style={styles.jobMetaCell}>
                      <Text
                        style={[styles.jobMetaLabel, { color: colors.textMuted || secondaryText }]}
                      >
                        Offers
                      </Text>
                      <Text style={[styles.jobMetaValue, { color: primaryText }]}>
                        {offersCount} {offersCount === 1 ? 'offer' : 'offers'}
                      </Text>
                    </View>
                  </View>

                  <PillButton
                    title="Invite providers →"
                    variant={isHovered ? 'brand' : 'outline'}
                    size="sm"
                    isDark={isDark}
                    onPress={() => onNavigateToInvite(job)}
                  />
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
};

export const SellerServicesLocal = (props: any) => {
  const {
    myServices,
    serviceStatusTab,
    setServiceStatusTab,
    acceptingOrders,
    togglingCustomOrder,
    handleToggleCustomOrders,
    setServiceToDelete,
    setDeleteModalVisible,
    setActiveView,
  } = props;
  const filteredServices = myServices.filter(
    (item: any) =>
      (item.status ? item.status.replace(/_/g, ' ') : 'ACTIVE').toUpperCase() === serviceStatusTab
  );

  const renderHeader = () => (
    <View style={styles.gigsHeaderBox}>
      <View style={styles.gigsTopRow}>
        <Text style={styles.eMainTitle}>My Services</Text>
        <View style={{ alignItems: 'flex-end' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <Text style={{ fontSize: 12, marginRight: 6, fontWeight: '600', color: '#222325' }}>
              Accept Custom Orders
            </Text>
            <Switch
              disabled={togglingCustomOrder}
              value={acceptingOrders}
              onValueChange={handleToggleCustomOrders}
              trackColor={{ false: '#E4E5E7', true: '#FDCB02' }}
              thumbColor={'#18181B'}
              style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
            />
          </View>
          <PillButton
            title="+ Create New Service"
            variant="brand"
            size="sm"
            onPress={() => router.push('/(tabs)/explore')}
          />
        </View>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginBottom: 10, borderBottomWidth: 1, borderColor: '#EFEFEF' }}
      >
        {SERVICE_STATUS_TABS.map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.gigTab, serviceStatusTab === tab && styles.gigTabActive]}
            onPress={() => setServiceStatusTab(tab)}
          >
            <Text style={[styles.gigTabTxt, serviceStatusTab === tab && styles.gigTabTxtActive]}>
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderItem = ({ item }: { item: any }) => {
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
            <Text style={styles.gigTitle} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={styles.gigPrice}>Starting at MYR {item.price_lite}</Text>
          </View>
        </View>
        <View style={styles.gigFooterRow}>
          {isActive ? (
            <View style={styles.gigStatsCompact}>
              <View style={[styles.gigStatItemCompact, { paddingLeft: 0 }]}>
                <Text style={styles.gigStatValCompact}>{item.impressions || 0}</Text>
                <Text style={styles.gigStatLabelCompact}>IMPRESSIONS</Text>
              </View>
              <View style={styles.gigStatItemCompact}>
                <Text style={styles.gigStatValCompact}>{item.clicks || 0}</Text>
                <Text style={styles.gigStatLabelCompact}>CLICKS</Text>
              </View>
              <View style={styles.gigStatItemCompact}>
                <Text style={styles.gigStatValCompact}>{item.orders_count || 0}</Text>
                <Text style={styles.gigStatLabelCompact}>ORDERS</Text>
              </View>
              <View style={[styles.gigStatItemCompact, { borderRightWidth: 0, paddingRight: 0 }]}>
                <Text style={styles.gigStatValCompact}>{item.cancellations || 0}</Text>
                <Text style={styles.gigStatLabelCompact}>CANCELLATIONS</Text>
              </View>
            </View>
          ) : (
            <View style={{ flex: 1 }} />
          )}
          <View style={styles.gigActionCompact}>
            <PillButton
              title="Delete"
              variant="danger"
              size="sm"
              onPress={() => {
                setServiceToDelete(item.id);
                setDeleteModalVisible(true);
              }}
            />
            <PillButton
              title="Edit"
              variant="outline"
              size="sm"
              onPress={() => router.push({ pathname: '/edit-service', params: { id: item.id } })}
            />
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
        ListHeaderComponent={renderHeader}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 150 }}
        ListEmptyComponent={() => (
          <View style={styles.emptyState}>
            <Text style={{ fontSize: 32, marginBottom: 10 }}>⚡️</Text>
            <Text style={styles.emptyTitle}>Ready to start offering services?</Text>
            <Text style={styles.emptySub}>
              Create your first service listing and connect with local customers.
            </Text>
          </View>
        )}
      />
    </View>
  );
};

export const SellerEarningsLocal = (props: any) => {
  const { metrics, receivedOrders, setPayoutModalVisible, setActiveView } = props;
  const renderHeader = () => (
    <View style={styles.earningsDashboard}>
      <Text style={styles.eMainTitle}>Earnings Dashboard</Text>
      <View style={styles.eCard}>
        <Text style={styles.eCardHeader}>Available funds</Text>
        <Text style={styles.eCardSub}>Balance available for withdrawal</Text>
        <Text style={styles.eAmount}>MYR {metrics.available.toFixed(2)}</Text>
        <PillButton
          title="Withdraw funds"
          variant="brand"
          fullWidth
          onPress={() => setPayoutModalVisible(true)}
        />
      </View>
      <View style={styles.eCard}>
        <Text style={styles.eCardHeader}>Future payments</Text>
        <Text style={styles.eCardSub}>Payments being cleared (7-day holding)</Text>
        <Text style={styles.eAmountMini}>MYR {metrics.clearing.toFixed(2)}</Text>
        <View style={styles.eDivider} />
        <Text style={styles.eCardSub}>Payments for active orders</Text>
        <Text style={styles.eAmountMini}>MYR {metrics.active.toFixed(2)}</Text>
      </View>
      <View style={styles.eCard}>
        <Text style={styles.eCardHeader}>Earnings &amp; expenses</Text>
        <Text style={styles.eCardSub}>Earnings to date</Text>
        <Text style={styles.eAmountMini}>MYR {metrics.toDate.toFixed(2)}</Text>
        <Text style={styles.eHintTxt}>Your earnings since joining.</Text>
        <View style={styles.eDivider} />
        <Text style={styles.eCardSub}>Expenses to date (As a Buyer)</Text>
        <Text style={styles.eAmountMini}>MYR {metrics.expenses.toFixed(2)}</Text>
        <Text style={styles.eHintTxt}>Money you spent on purchases.</Text>
      </View>
      <Text style={styles.sectionTitle}>Completed Transactions</Text>
    </View>
  );

  const renderItem = ({ item }: { item: any }) => {
    if (item.status !== 'completed') return null;
    const netAmt =
      Number(item.seller_net_payout) ||
      Number(item.price_paid) ||
      Number(item.service?.price_lite) ||
      0;
    return (
      <TouchableOpacity
        activeOpacity={0.7}
        style={styles.transactionRow}
        onPress={() => router.push({ pathname: '/order-detail', params: { id: item.id } })}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.trxTitle} numberOfLines={1}>
            Order: {item.service?.title || 'Custom Service'}
          </Text>
          <Text style={styles.trxMeta}>{formatDate(item.updated_at || item.created_at)}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[styles.trxAmount, { color: '#15803D' }]}>+MYR {netAmt.toFixed(2)}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.flexScroll}>
      <TouchableOpacity style={styles.innerBackBtn} onPress={() => setActiveView('menu')}>
        <Text style={styles.innerBackTxt}>← Back to Menu</Text>
      </TouchableOpacity>
      <FlatList
        style={styles.flexScroll}
        data={receivedOrders.filter((o: any) => o.status === 'completed')}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 150 }}
        ListEmptyComponent={() => (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No completed transactions yet.</Text>
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  flexScroll: { flex: 1, width: '100%' },
  scrollSettings: { flexGrow: 1, paddingBottom: 130 },
  innerBackBtn: {
    paddingVertical: 14,
    marginBottom: 18,
    borderBottomWidth: 1,
    borderColor: '#EFEFEF',
  },
  innerBackTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600', color: '#18181B' },
  softCardShadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#18181B',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
      },
      android: { elevation: 2 },
      web: { boxShadow: '0 2px 8px rgba(24,24,27,0.04)' },
      default: {},
    }),
  },

  jobsHeaderRow: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 16,
    marginBottom: 22,
  },
  jobsHeaderRowWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 18,
  },
  jobsPageTitle: {
    fontFamily: FONT_SANS,
    fontSize: 24,
    fontWeight: '600',
    letterSpacing: -0.6,
    lineHeight: 30,
  },
  jobsPageTitleWide: { fontSize: 30, letterSpacing: -0.8, lineHeight: 36 },
  jobsPageSub: { fontFamily: FONT_SANS, fontSize: 14, lineHeight: 20, marginTop: 4 },
  jobsHeaderControls: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  jobsSearchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    height: 44,
    minWidth: 210,
  },
  jobsSearchIcon: { fontSize: 13, marginRight: 8, opacity: 0.7 },
  jobsSearchInput: {
    fontFamily: FONT_SANS,
    flex: 1,
    fontSize: 13.5,
    height: '100%',
    ...Platform.select({ web: { outlineStyle: 'none' as any }, default: {} }),
  },
  jobsTabsBar: { flexDirection: 'row', borderBottomWidth: 1, marginBottom: 20 },
  jobsTabsScroll: { flexDirection: 'row', alignItems: 'center' },
  jobsTabBtn: {
    paddingVertical: 12,
    marginRight: 26,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  jobsTabTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '400' },
  jobsTabTxtActive: { fontWeight: '600' },
  jobsCardsStack: { gap: 14 },
  jobCard: { borderWidth: 1, borderRadius: 14, padding: 20 },
  jobCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  jobCardBadges: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  jobStatusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1 },
  jobStatusPillTxt: { fontFamily: FONT_SANS, fontSize: 10.5, fontWeight: '700', letterSpacing: 0.4 },
  jobTypePill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1 },
  jobTypePillTxt: { fontFamily: FONT_SANS, fontSize: 11.5, fontWeight: '500' },
  jobPostedDate: { fontFamily: FONT_SANS, fontSize: 12 },
  jobCardTitle: {
    fontFamily: FONT_SANS,
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.25,
    lineHeight: 24,
  },
  jobCardSubMeta: { fontFamily: FONT_SANS, fontSize: 13, marginTop: 4 },
  jobCardFooter: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 14,
  },
  jobMetaGrid: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 24 },
  jobMetaCell: { minWidth: 72 },
  jobMetaLabel: { fontFamily: FONT_SANS, fontSize: 11.5, marginBottom: 2 },
  jobMetaValue: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  jobsEmptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    paddingHorizontal: 20,
  },
  jobsEmptyIcon: { fontSize: 38, marginBottom: 12 },
  jobsEmptyTitle: {
    fontFamily: FONT_SANS,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 6,
    textAlign: 'center',
  },
  jobsEmptySub: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 380,
    marginBottom: 18,
  },

  inviteLayout: { flexDirection: 'column', gap: 24 },
  inviteLayoutSplit: { flexDirection: 'row', alignItems: 'flex-start', gap: 28 },
  inviteSummaryCard: { width: '100%', borderRadius: 16, borderWidth: 1, padding: 22 },
  inviteSummaryCardSplit: { width: 310, flexShrink: 0 },
  inviteSummaryTitle: {
    fontFamily: FONT_SANS,
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: -0.35,
    lineHeight: 26,
  },
  inviteSummaryCat: { fontFamily: FONT_SANS, fontSize: 13, marginTop: 6 },
  inviteSummaryDivider: { height: 1, width: '100%', marginVertical: 18 },
  inviteMetaList: { gap: 14 },
  inviteMetaItem: { gap: 2 },
  inviteMetaLabel: { fontFamily: FONT_SANS, fontSize: 12 },
  inviteMetaVal: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '600' },
  inviteMainCol: { flex: 1, minWidth: 0 },
  inviteCountHint: { fontFamily: FONT_SANS, fontSize: 13.5, marginBottom: 14 },
  inviteCardsStack: { gap: 14 },

  flCard: { borderRadius: 14, padding: 20, borderWidth: 1 },
  flHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  flIdentity: { flexDirection: 'row', alignItems: 'center', flex: 1, minWidth: 200, gap: 14 },
  flLogo: { width: 48, height: 48, borderRadius: 10 },
  flNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  flName: { fontFamily: FONT_SANS, fontSize: 15.5, fontWeight: '600', letterSpacing: -0.2 },
  flMiniBadge: { paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: 999 },
  flMiniBadgeTxt: { fontFamily: FONT_SANS, fontSize: 10.5, fontWeight: '600' },
  flMeta: { fontFamily: FONT_SANS, fontSize: 12.5, marginTop: 3 },
  flTagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14 },
  flTagPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1 },
  flTagTxt: { fontFamily: FONT_SANS, fontSize: 12 },
  flFooter: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  flPrice: { fontFamily: FONT_SANS, fontSize: 13.5, fontWeight: '600' },
  flResponsiveTxt: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '500' },

  emptyState: { alignItems: 'center', paddingVertical: 50, paddingHorizontal: 20 },
  emptyTitle: {
    fontFamily: FONT_SANS,
    fontSize: 16,
    fontWeight: '600',
    color: '#18181B',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySub: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    color: '#5E5E5E',
    textAlign: 'center',
    lineHeight: 20,
  },

  gigsHeaderBox: { marginBottom: 16 },
  gigsTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  gigTab: { paddingBottom: 10, marginRight: 24 },
  gigTabActive: { borderBottomWidth: 2, borderBottomColor: '#FDCB02' },
  gigTabTxt: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '500', color: '#95979D' },
  gigTabTxtActive: { color: '#18181B', fontWeight: '600' },
  gigCard: {
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E4E5E7',
    marginBottom: 12,
  },
  gigCardTop: { flexDirection: 'row', marginBottom: 12 },
  gigThumb: { width: 64, height: 48, borderRadius: 8, marginRight: 12, backgroundColor: '#F5F5F5' },
  gigThumbPlaceholder: {
    width: 64,
    height: 48,
    borderRadius: 8,
    marginRight: 12,
    backgroundColor: '#E4E5E7',
  },
  gigTitleBox: { flex: 1, justifyContent: 'center' },
  gigTitle: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '600',
    color: '#18181B',
    marginBottom: 4,
  },
  gigPrice: { fontFamily: FONT_SANS, fontSize: 13, fontWeight: '500', color: '#5E5E5E' },
  gigFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: '#EFEFEF',
  },
  gigStatsCompact: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  gigStatItemCompact: {
    alignItems: 'center',
    paddingHorizontal: 6,
    borderRightWidth: 1,
    borderColor: '#EFEFEF',
  },
  gigStatValCompact: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '700', color: '#18181B' },
  gigStatLabelCompact: {
    fontFamily: FONT_SANS,
    fontSize: 8.5,
    fontWeight: '600',
    color: '#95979D',
    marginTop: 2,
  },
  gigActionCompact: { flexDirection: 'row', gap: 8 },

  earningsDashboard: { marginBottom: 10 },
  eMainTitle: {
    fontFamily: FONT_SANS,
    fontSize: 24,
    fontWeight: '600',
    letterSpacing: -0.6,
    color: '#18181B',
    marginBottom: 18,
  },
  eCard: {
    backgroundColor: '#FFF',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E4E5E7',
    marginBottom: 14,
  },
  eCardHeader: {
    fontFamily: FONT_SANS,
    fontSize: 15,
    fontWeight: '600',
    color: '#18181B',
    marginBottom: 12,
  },
  eCardSub: { fontFamily: FONT_SANS, fontSize: 13, color: '#5E5E5E', marginBottom: 6 },
  eAmount: {
    fontFamily: FONT_SANS,
    fontSize: 32,
    fontWeight: '600',
    letterSpacing: -0.8,
    color: '#18181B',
    marginBottom: 18,
  },
  eAmountMini: { fontFamily: FONT_SANS, fontSize: 22, fontWeight: '600', color: '#18181B', marginBottom: 4 },
  eHintTxt: { fontFamily: FONT_SANS, fontSize: 12, color: '#95979D', marginBottom: 12 },
  eDivider: { height: 1, backgroundColor: '#EFEFEF', marginVertical: 14 },
  sectionTitle: {
    fontFamily: FONT_SANS,
    fontSize: 18,
    fontWeight: '600',
    color: '#18181B',
    marginBottom: 14,
    marginTop: 10,
  },
  transactionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E4E5E7',
    marginBottom: 8,
  },
  trxTitle: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '600',
    color: '#18181B',
    marginBottom: 4,
  },
  trxMeta: { fontFamily: FONT_SANS, fontSize: 12, color: '#95979D' },
  trxAmount: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '600' },
});