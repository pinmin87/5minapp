// app/post-brief.tsx (15大本地全服务分类 + Carsome 黄统一版)
import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../lib/supabase';

const STANDARD_LANGUAGES = ['English', 'Mandarin', 'Malay', 'Tamil', 'Hindi', 'Spanish', 'French', 'German', 'Japanese', 'Korean', 'Arabic'];
const PROFICIENCIES = ['Any level', 'Conversational or better', 'Fluent or better', 'Native/bilingual only'];
const TIMEZONES = ['(GMT+08:00) Kuala Lumpur', '(GMT+08:00) Singapore', '(GMT-08:00) Pacific Time', '(GMT-05:00) Eastern Time', '(GMT+00:00) London', 'Any Timezone'];
const VARIANCES = ['Exact match', '-/+ 1 hour', '-/+ 2 hours', '-/+ 3 hours'];
const LOCATIONS = ['Malaysia', 'Singapore', 'Worldwide', 'United States', 'Europe', 'Asia'];
const TIMELINE_NUMBERS = ['1', '2', '3', '4', '5', '6', '7'];
const TIMELINE_UNITS = ['Days', 'Weeks', 'Months'];
const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// 🎯 与首页、发布服务页、编辑页完全对齐的 15 大本地与专业服务分类
const STANDARD_FULL_CATEGORIES = [
  'Home Services & Cleaning',
  'Construction & Renovation',
  'Automotive Services',
  'Moving & Logistics',
  'Business & Professional Services',
  'IT & Digital Technology',
  'Design, Marketing & Creative',
  'Events & Entertainment',
  'Education & Coaching',
  'Beauty & Personal Wellness',
  'Healthcare & Caregiving',
  'Pet Services',
  'Gardening & Outdoor Services',
  'Laundry & Garment Care',
  'Rental & Equipment Services',
];

const generateCalendarGrid = (calDate: Date) => {
  const y = calDate.getFullYear();
  const m = calDate.getMonth();
  const daysInM = new Date(y, m + 1, 0).getDate();
  const firstDay = new Date(y, m, 1).getDay();
  const startOff = firstDay === 0 ? 6 : firstDay - 1;
  const days = [];
  for (let i = 0; i < startOff; i++) days.push({ day: '', current: false });
  for (let i = 1; i <= daysInM; i++) {
    days.push({
      day: i,
      current: true,
      dateStr: `${i.toString().padStart(2, '0')}/${(m + 1).toString().padStart(2, '0')}/${y}`,
    });
  }
  return days;
};

// =====================================================================
// 🟢 视图一：表单编辑页 (Job Editor)
// =====================================================================
function JobEditorScreen({ initialData, onComplete, onCancel }: any) {
  const [title, setTitle] = useState(initialData?.title || '');
  const [overview, setOverview] = useState(initialData?.overview || '');
  const [scopeOfWork, setScopeOfWork] = useState(initialData?.scopeOfWork || '');

  const [category, setCategory] = useState<string>(initialData?.category || '');
  const [categories, setCategories] = useState<string[]>(STANDARD_FULL_CATEGORIES);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);

  const [jobType, setJobType] = useState<'One-time' | 'Ongoing'>(initialData?.jobType || 'One-time');
  const [isJobTypeModalVisible, setJobTypeModalVisible] = useState(false);
  const [tempJobType, setTempJobType] = useState<'One-time' | 'Ongoing'>(jobType);

  const [isCandidateModalVisible, setCandidateModalVisible] = useState(false);
  const [candidatePrefs, setCandidatePrefs] = useState(
    initialData?.candidatePrefs || {
      skills: '',
      lang: 'English',
      proficiency: 'Fluent or better',
      locType: 'Location',
      location: 'Malaysia',
      baseTz: '(GMT+08:00) Kuala Lumpur',
      tzVariance: '-/+ 1 hour',
      level: 'Any level',
      vetted: false,
      agencies: 'No preference',
    }
  );

  const [tempSkills, setTempSkills] = useState(candidatePrefs.skills);
  const [tempLang, setTempLang] = useState(candidatePrefs.lang);
  const [tempProficiency, setTempProficiency] = useState(candidatePrefs.proficiency);
  const [tempLocType, setTempLocType] = useState<'Location' | 'Time zone'>(candidatePrefs.locType as any);
  const [tempLocation, setTempLocation] = useState(candidatePrefs.location);
  const [tempBaseTz, setTempBaseTz] = useState(candidatePrefs.baseTz);
  const [tempTzVariance, setTempTzVariance] = useState(candidatePrefs.tzVariance);
  const [tempLevel, setTempLevel] = useState(candidatePrefs.level);
  const [tempVetted, setTempVetted] = useState(candidatePrefs.vetted);
  const [tempAgencies, setTempAgencies] = useState(candidatePrefs.agencies);

  const [isBudgetModalVisible, setBudgetModalVisible] = useState(false);
  const [budgetPrefs, setBudgetPrefs] = useState(
    initialData?.budgetPrefs || {
      type: 'Fixed price',
      fixed: '',
      hourlyFrom: '',
      hourlyTo: '',
      timeline: 'flexible',
      date: '',
      generalCount: '4',
      generalUnit: 'Weeks',
      collab: false,
    }
  );

  const [tempBudgetType, setTempBudgetType] = useState(budgetPrefs.type);
  const [tempFixed, setTempFixed] = useState(budgetPrefs.fixed);
  const [tempHourlyFrom, setTempHourlyFrom] = useState(budgetPrefs.hourlyFrom);
  const [tempHourlyTo, setTempHourlyTo] = useState(budgetPrefs.hourlyTo);
  const [tempTimeline, setTempTimeline] = useState(budgetPrefs.timeline);
  const [tempDate, setTempDate] = useState(budgetPrefs.date);
  const [tempGeneralCount, setTempGeneralCount] = useState(budgetPrefs.generalCount);
  const [tempGeneralUnit, setTempGeneralUnit] = useState(budgetPrefs.generalUnit);
  const [tempCollab, setTempCollab] = useState(budgetPrefs.collab);

  const isBudgetSet =
    budgetPrefs.type === 'Fixed price'
      ? budgetPrefs.fixed.trim() !== ''
      : budgetPrefs.hourlyFrom.trim() !== '' && budgetPrefs.hourlyTo.trim() !== '';

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [calDate, setCalDate] = useState(new Date(2026, 11, 1));

  const [isAttachmentModalVisible, setAttachmentModalVisible] = useState(false);
  const [attachments, setAttachments] = useState<string[]>(initialData?.attachments || []);
  const [tempAttachments, setTempAttachments] = useState<string[]>(attachments);

  const [pickerConfig, setPickerConfig] = useState({
    visible: false,
    title: '',
    options: [] as string[],
    selectedValue: '',
    onSelect: (val: string) => {},
  });
  const openPicker = (title: string, options: string[], selectedValue: string, onSelect: (val: string) => void) => {
    setPickerConfig({ visible: true, title, options, selectedValue, onSelect });
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showValidationErrors, setShowValidationErrors] = useState(false);

  // 直接锁定最新的 15 大本地全服务分类
  useEffect(() => {
    setCategories(STANDARD_FULL_CATEGORIES);
    setIsLoadingCategories(false);
  }, []);

  const isTitleMissing = !title.trim();
  const isCategoryMissing = !category.trim();
  const isOverviewMissing = !overview.trim();
  const isScopeMissing = !scopeOfWork.trim();
  const isBudgetCardMissing = !isBudgetSet || (budgetPrefs.timeline === 'specific' && !budgetPrefs.date.trim());

  let missing = 0;
  if (isTitleMissing) missing++;
  if (isCategoryMissing) missing++;
  if (isOverviewMissing) missing++;
  if (isScopeMissing) missing++;
  if (budgetPrefs.type === 'Fixed price' && !budgetPrefs.fixed.trim()) missing++;
  if (budgetPrefs.type === 'Hourly rate' && (!budgetPrefs.hourlyFrom.trim() || !budgetPrefs.hourlyTo.trim())) missing++;
  if (budgetPrefs.timeline === 'specific' && !budgetPrefs.date.trim()) missing++;

  const missingFieldsCount = missing;
  const isFormValid = missingFieldsCount === 0;

  const handleShowMissingAlert = () => setShowValidationErrors(true);

  const handlePostJob = async () => {
    if (!isFormValid) {
      setShowValidationErrors(true);
      return;
    }
    Keyboard.dismiss();
    setIsSubmitting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        // 尝试写入云端 job_posts（如表不存在则平滑降级进入邀约大厅）
        await supabase.from('job_posts').insert({
          buyer_id: session.user.id,
          title: title.trim(),
          category_name: category,
          job_type: jobType,
          overview: overview.trim(),
          scope_of_work: scopeOfWork.trim(),
          budget_type: budgetPrefs.type,
          budget_amount: budgetPrefs.type === 'Fixed price' ? parseFloat(budgetPrefs.fixed) || 0 : parseFloat(budgetPrefs.hourlyFrom) || 0,
          status: 'open',
        });
      }
      onComplete({ title, category, jobType, overview, scopeOfWork, candidatePrefs, budgetPrefs, attachments });
    } catch {
      onComplete({ title, category, jobType, overview, scopeOfWork, candidatePrefs, budgetPrefs, attachments });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChooseFiles = async () => {
    if (tempAttachments.length >= 20) {
      alert('Maximum 20 files reached.');
      return;
    }
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: '*/*', multiple: true });
      if (!result.canceled && result.assets) {
        const newFileNames = result.assets.map(asset => asset.name);
        setTempAttachments(prev => [...prev, ...newFileNames].slice(0, 20));
      }
    } catch {
      alert('Failed to open file selector.');
    }
  };

  const changeMonthClick = (offset: number) => {
    setCalDate(new Date(calDate.getFullYear(), calDate.getMonth() + offset, 1));
  };

  const SectionCard = ({ title: secTitle, status, isClickable = false, onPress, children }: any) => {
    const CardContent = (
      <View style={[styles.sectionCard, isClickable && { borderColor: '#E2E8F0', backgroundColor: '#FAFAFA' }]}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{secTitle}</Text>
          <Text style={[styles.sectionStatus, status === 'Mandatory' ? styles.mandatoryTxt : styles.optionalTxt]}>({status})</Text>
        </View>
        {children}
      </View>
    );
    if (isClickable) return <TouchableOpacity activeOpacity={0.8} onPress={onPress}>{CardContent}</TouchableOpacity>;
    return CardContent;
  };

  const RadioRow = ({ label, selected, onPress }: any) => (
    <TouchableOpacity style={styles.radioRow} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
        {selected && <View style={styles.radioInner} />}
      </View>
      <Text style={styles.radioLabel}>{label}</Text>
    </TouchableOpacity>
  );

  const CheckboxRow = ({ label, selected, onPress }: any) => (
    <TouchableOpacity style={styles.radioRow} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.checkboxOuter, selected && styles.checkboxOuterSelected]}>
        {selected && <Text style={styles.checkMark}>✓</Text>}
      </View>
      <Text style={styles.radioLabel}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={styles.flex1} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onCancel} style={styles.closeBtn} activeOpacity={0.6}>
            <Text style={styles.closeIcon}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Post a Job Request</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View>
            <View style={[styles.titleInputContainer, showValidationErrors && isTitleMissing && styles.titleErrorBorder]}>
              <TextInput
                style={styles.mainTitleInput}
                placeholder="e.g. 3 Aircond Units Chemical Cleaning / Logo Design"
                placeholderTextColor="#94A3B8"
                value={title}
                onChangeText={setTitle}
                maxLength={80}
                autoFocus={!initialData}
              />
              <Text style={styles.editIcon}>✏️</Text>
            </View>

            <View style={styles.tagRow}>
              <TouchableOpacity
                style={[styles.tagBadge, showValidationErrors && isCategoryMissing && { borderColor: '#E11D48', backgroundColor: '#FEF2F2' }]}
                activeOpacity={0.7}
                onPress={() =>
                  openPicker('Select Service Category', categories, category, (val) => {
                    setCategory(val);
                    setPickerConfig({ ...pickerConfig, visible: false });
                  })
                }
              >
                <Text style={[styles.tagBadgeTxt, showValidationErrors && isCategoryMissing && { color: '#E11D48' }]} numberOfLines={1}>
                  {isLoadingCategories ? 'Loading...' : category || 'Select Category'} ⌄
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.tagBadge}
                activeOpacity={0.7}
                onPress={() => {
                  setTempJobType(jobType);
                  setJobTypeModalVisible(true);
                }}
              >
                <Text style={styles.tagBadgeTxt}>{jobType} task ⌄</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.contentBlock}>
              <Text style={styles.blockTitle}>
                Overview <Text style={styles.mandatoryTxt}>(Mandatory)</Text>
              </Text>
              <TextInput
                style={[styles.multilineInput, showValidationErrors && isOverviewMissing && styles.inputErrorBorder]}
                placeholder="Describe what service you need, your area/location (e.g. Johor Bahru / KL), and preferred timing..."
                placeholderTextColor="#94A3B8"
                multiline
                textAlignVertical="top"
                value={overview}
                onChangeText={setOverview}
              />
            </View>

            <View style={styles.contentBlock}>
              <Text style={styles.blockTitle}>
                Scope of work <Text style={styles.mandatoryTxt}>(Mandatory)</Text>
              </Text>
              <TextInput
                style={[styles.multilineInput, { minHeight: 140 }, showValidationErrors && isScopeMissing && styles.inputErrorBorder]}
                placeholder="- Specific tasks or units required&#10;- Materials / equipment needed&#10;- Expected outcome"
                placeholderTextColor="#94A3B8"
                multiline
                textAlignVertical="top"
                value={scopeOfWork}
                onChangeText={setScopeOfWork}
              />
            </View>

            <SectionCard
              title="Ideal provider"
              status="Optional"
              isClickable={true}
              onPress={() => {
                setTempSkills(candidatePrefs.skills);
                setTempLang(candidatePrefs.lang);
                setTempProficiency(candidatePrefs.proficiency);
                setTempLocType(candidatePrefs.locType as any);
                setTempLocation(candidatePrefs.location);
                setTempBaseTz(candidatePrefs.baseTz);
                setTempTzVariance(candidatePrefs.tzVariance);
                setTempLevel(candidatePrefs.level);
                setTempVetted(candidatePrefs.vetted);
                setTempAgencies(candidatePrefs.agencies);
                setCandidateModalVisible(true);
              }}
            >
              <View style={styles.exposedDashboardContainer}>
                <View style={styles.specGrid}>
                  <View style={styles.specRow}>
                    <Text style={styles.specLabel}>Skills & Exp:</Text>
                    <Text style={styles.specValue} numberOfLines={1}>
                      {candidatePrefs.skills.trim() || 'Not specified (Any skilled worker)'}
                    </Text>
                  </View>
                  <View style={styles.specRow}>
                    <Text style={styles.specLabel}>Language:</Text>
                    <Text style={styles.specValue}>
                      {candidatePrefs.lang} ({candidatePrefs.proficiency})
                    </Text>
                  </View>
                  <View style={styles.specRow}>
                    <Text style={styles.specLabel}>Location:</Text>
                    <Text style={styles.specValue} numberOfLines={1}>
                      {candidatePrefs.locType === 'Location'
                        ? candidatePrefs.location
                        : `${candidatePrefs.baseTz} (Var: ${candidatePrefs.tzVariance})`}
                    </Text>
                  </View>
                  <View style={styles.specRow}>
                    <Text style={styles.specLabel}>Provider Level:</Text>
                    <Text style={styles.specValue}>{candidatePrefs.level}</Text>
                  </View>
                  <View style={styles.specRow}>
                    <Text style={styles.specLabel}>Vetted Pro:</Text>
                    <Text style={styles.specValue}>{candidatePrefs.vetted ? 'Prioritized ⚡️' : 'No preference'}</Text>
                  </View>
                </View>
                <View style={styles.editActionIndicatorBox}>
                  <Text style={styles.editActionIndicatorText}>✏️ Edit Preferences</Text>
                </View>
              </View>
            </SectionCard>

            <SectionCard
              title="Budget and timeline"
              status="Mandatory"
              isClickable={true}
              onPress={() => {
                setTempBudgetType(budgetPrefs.type);
                setTempFixed(budgetPrefs.fixed);
                setTempHourlyFrom(budgetPrefs.hourlyFrom);
                setTempHourlyTo(budgetPrefs.hourlyTo);
                setTempTimeline(budgetPrefs.timeline);
                setTempDate(budgetPrefs.date);
                setTempGeneralCount(budgetPrefs.generalCount);
                setTempGeneralUnit(budgetPrefs.generalUnit);
                setTempCollab(budgetPrefs.collab);
                setShowDatePicker(false);
                setBudgetModalVisible(true);
              }}
            >
              <View style={[styles.exposedDashboardContainer, showValidationErrors && isBudgetCardMissing && styles.inputErrorBorder]}>
                <View style={styles.specGrid}>
                  <View style={styles.specRow}>
                    <Text style={styles.specLabel}>Budget Model:</Text>
                    <Text style={[styles.specValue, { fontWeight: '800' }]}>{budgetPrefs.type}</Text>
                  </View>
                  <View style={styles.specRow}>
                    <Text style={styles.specLabel}>Amount/Rate:</Text>
                    <Text
                      style={[
                        styles.specValue,
                        budgetPrefs.type === 'Fixed price'
                          ? budgetPrefs.fixed
                            ? { color: '#15803D', fontWeight: '800' }
                            : {}
                          : budgetPrefs.hourlyFrom
                          ? { color: '#15803D', fontWeight: '800' }
                          : {},
                      ]}
                    >
                      {budgetPrefs.type === 'Fixed price' ? (
                        budgetPrefs.fixed ? (
                          `Up to MYR ${budgetPrefs.fixed}`
                        ) : (
                          <Text style={styles.missingWarningTxt}>Not set yet ⚠️</Text>
                        )
                      ) : budgetPrefs.hourlyFrom ? (
                        `MYR ${budgetPrefs.hourlyFrom} - MYR ${budgetPrefs.hourlyTo} / hour`
                      ) : (
                        <Text style={styles.missingWarningTxt}>Not set yet ⚠️</Text>
                      )}
                    </Text>
                  </View>
                  <View style={styles.specRow}>
                    <Text style={styles.specLabel}>Schedule:</Text>
                    <Text style={styles.specValue}>
                      {budgetPrefs.timeline === 'specific' ? (
                        budgetPrefs.date ? (
                          `Done by ${budgetPrefs.date}`
                        ) : (
                          <Text style={styles.missingWarningTxt}>Date missing ⚠️</Text>
                        )
                      ) : budgetPrefs.timeline === 'general' ? (
                        `Within ${budgetPrefs.generalCount} ${budgetPrefs.generalUnit}`
                      ) : (
                        'Flexible schedule'
                      )}
                    </Text>
                  </View>
                  <View style={styles.specRow}>
                    <Text style={styles.specLabel}>Repeat Work:</Text>
                    <Text style={styles.specValue}>
                      {budgetPrefs.collab ? 'Yes, potential for ongoing work ⚡️' : 'One-off service'}
                    </Text>
                  </View>
                </View>
                <View style={styles.editActionIndicatorBox}>
                  <Text style={styles.editActionIndicatorText}>✏️ Edit Budget & Timeline</Text>
                </View>
              </View>
            </SectionCard>

            <SectionCard
              title="Attachments"
              status="Optional"
              isClickable={true}
              onPress={() => {
                setTempAttachments(attachments);
                setAttachmentModalVisible(true);
              }}
            >
              <View style={styles.exposedDashboardContainer}>
                {attachments.length > 0 ? (
                  <View style={styles.specGrid}>
                    {attachments.map((file, idx) => (
                      <View key={idx} style={styles.specRow}>
                        <Text style={[styles.specLabel, { width: 30 }]}>📎</Text>
                        <Text style={[styles.specValue, { color: '#2563EB', textDecorationLine: 'underline' }]} numberOfLines={1}>
                          {file}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text style={[styles.previewEmptyTxt, { marginBottom: 0 }]}>No reference photos or documents attached...</Text>
                )}
                <View style={[styles.editActionIndicatorBox, { borderTopWidth: attachments.length > 0 ? 1 : 0, paddingTop: attachments.length > 0 ? 8 : 0 }]}>
                  <Text style={styles.editActionIndicatorText}>📤 {attachments.length > 0 ? 'Manage Files' : 'Upload Photos / Files'}</Text>
                </View>
              </View>
            </SectionCard>
            <View style={{ height: 60 }} />
          </View>
        </ScrollView>

        <View style={styles.footer}>
          {!isFormValid && (
            <TouchableOpacity onPress={handleShowMissingAlert} activeOpacity={0.6}>
              <Text style={styles.missingTxt}>
                {missingFieldsCount} missing {missingFieldsCount === 1 ? 'field' : 'fields'} ⓘ
              </Text>
            </TouchableOpacity>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: '#1E293B', marginRight: 12 }}>Next, invite providers</Text>
            <TouchableOpacity
              style={[styles.postBtn, !isFormValid && styles.postBtnDisabled]}
              disabled={!isFormValid || isSubmitting}
              onPress={handlePostJob}
              activeOpacity={0.8}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#1E1E1E" />
              ) : (
                <Text style={[styles.postBtnTxt, !isFormValid && styles.postBtnTxtDisabled]}>Invite Providers</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* --- 表单弹窗系列 --- */}
        <Modal visible={isJobTypeModalVisible} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.modalMainTitle}>What best describes your needs?</Text>
              <View style={styles.modalOptionsRow}>
                <TouchableOpacity
                  style={[styles.typeOptionCard, tempJobType === 'Ongoing' && styles.typeOptionCardSelected]}
                  activeOpacity={0.7}
                  onPress={() => setTempJobType('Ongoing')}
                >
                  <Text style={styles.typeIcon}>🔄</Text>
                  <Text style={styles.typeTitle}>Ongoing</Text>
                  <Text style={styles.typeSub}>Regular / recurring service</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.typeOptionCard, tempJobType === 'One-time' && styles.typeOptionCardSelected]}
                  activeOpacity={0.7}
                  onPress={() => setTempJobType('One-time')}
                >
                  <Text style={styles.typeIcon}>📅</Text>
                  <Text style={styles.typeTitle}>One-time</Text>
                  <Text style={styles.typeSub}>Single job or appointment</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.modalFooterActions}>
                <TouchableOpacity style={styles.modalCancelTextBtn} onPress={() => setJobTypeModalVisible(false)}>
                  <Text style={styles.modalCancelTextBtnTxt}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalSaveBtn}
                  onPress={() => {
                    setJobType(tempJobType);
                    setJobTypeModalVisible(false);
                  }}
                >
                  <Text style={styles.modalSaveBtnTxt}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <Modal visible={isCandidateModalVisible} transparent animationType="slide">
          <View style={[styles.modalOverlay, { justifyContent: 'flex-end', padding: 0 }]}>
            <View style={styles.bottomSheetCard}>
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>What are you looking for in your ideal provider?</Text>
                <TouchableOpacity onPress={() => setCandidateModalVisible(false)} style={{ padding: 5 }}>
                  <Text style={{ fontSize: 20, color: '#64748B' }}>✕</Text>
                </TouchableOpacity>
              </View>
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 24, paddingBottom: 40 }}>
                <View style={styles.sheetSection}>
                  <Text style={styles.sheetSectionTitle}>Skills, license & experience</Text>
                  <TextInput
                    style={styles.sheetMultilineInput}
                    placeholder="e.g. Experienced aircond technician with own tools and ladder..."
                    placeholderTextColor="#94A3B8"
                    multiline
                    textAlignVertical="top"
                    value={tempSkills}
                    onChangeText={setTempSkills}
                  />
                </View>
                <View style={styles.sheetSection}>
                  <Text style={styles.sheetSectionTitle}>Provider speaks</Text>
                  <View style={styles.langRow}>
                    <TouchableOpacity
                      style={[styles.dropdownBtn, { flex: 1 }]}
                      onPress={() =>
                        openPicker('Select Language', STANDARD_LANGUAGES, tempLang, (val) => {
                          setTempLang(val);
                          setPickerConfig({ ...pickerConfig, visible: false });
                        })
                      }
                    >
                      <Text style={styles.dropdownTxt}>{tempLang}</Text>
                      <Text style={styles.dropdownArrow}>⌄</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.dropdownBtn, { flex: 1 }]}
                      onPress={() =>
                        openPicker('Select Proficiency', PROFICIENCIES, tempProficiency, (val) => {
                          setTempProficiency(val);
                          setPickerConfig({ ...pickerConfig, visible: false });
                        })
                      }
                    >
                      <Text style={styles.dropdownTxt} numberOfLines={1}>
                        {tempProficiency}
                      </Text>
                      <Text style={styles.dropdownArrow}>⌄</Text>
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={styles.sheetSection}>
                  <Text style={styles.sheetSectionTitle}>Location or time zone</Text>
                  <View style={styles.segmentControl}>
                    <TouchableOpacity
                      style={[styles.segmentBtn, tempLocType === 'Location' && styles.segmentBtnActive]}
                      onPress={() => setTempLocType('Location')}
                    >
                      <Text style={[styles.segmentBtnTxt, tempLocType === 'Location' && styles.segmentBtnTxtActive]}>Location</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.segmentBtn, tempLocType === 'Time zone' && styles.segmentBtnActive]}
                      onPress={() => setTempLocType('Time zone')}
                    >
                      <Text style={[styles.segmentBtnTxt, tempLocType === 'Time zone' && styles.segmentBtnTxtActive]}>Time zone</Text>
                    </TouchableOpacity>
                  </View>
                  {tempLocType === 'Location' ? (
                    <View style={styles.langRow}>
                      <TouchableOpacity
                        style={[styles.dropdownBtn, { flex: 1 }]}
                        onPress={() =>
                          openPicker('Select Location', LOCATIONS, tempLocation, (val) => {
                            setTempLocation(val);
                            setPickerConfig({ ...pickerConfig, visible: false });
                          })
                        }
                      >
                        <Text style={styles.dropdownTxt}>{tempLocation}</Text>
                        <Text style={styles.dropdownArrow}>⌄</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View style={styles.langRow}>
                      <TouchableOpacity
                        style={[styles.dropdownBtn, { flex: 3 }]}
                        onPress={() =>
                          openPicker('Select Time Zone', TIMEZONES, tempBaseTz, (val) => {
                            setTempBaseTz(val);
                            setPickerConfig({ ...pickerConfig, visible: false });
                          })
                        }
                      >
                        <Text style={styles.dropdownTxt} numberOfLines={1}>
                          {tempBaseTz}
                        </Text>
                        <Text style={styles.dropdownArrow}>⌄</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.dropdownBtn, { flex: 2 }]}
                        onPress={() =>
                          openPicker('Select Variance', VARIANCES, tempTzVariance, (val) => {
                            setTempTzVariance(val);
                            setPickerConfig({ ...pickerConfig, visible: false });
                          })
                        }
                      >
                        <Text style={styles.dropdownTxt}>{tempTzVariance}</Text>
                        <Text style={styles.dropdownArrow}>⌄</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
                <View style={styles.sheetSection}>
                  <Text style={styles.sheetSectionTitle}>5minute level</Text>
                  <RadioRow label="Any level" selected={tempLevel === 'Any level'} onPress={() => setTempLevel('Any level')} />
                  <RadioRow label="At least Level 1" selected={tempLevel === 'At least Level 1'} onPress={() => setTempLevel('At least Level 1')} />
                  <RadioRow label="At least Level 2" selected={tempLevel === 'At least Level 2'} onPress={() => setTempLevel('At least Level 2')} />
                  <RadioRow label="Top Rated" selected={tempLevel === 'Top Rated'} onPress={() => setTempLevel('Top Rated')} />
                </View>
                <View style={styles.sheetSection}>
                  <Text style={styles.sheetSectionTitle}>Vetted Pro</Text>
                  <CheckboxRow label="Prioritize Vetted Pro providers" selected={tempVetted} onPress={() => setTempVetted(!tempVetted)} />
                </View>
              </ScrollView>
              <View style={styles.sheetFooter}>
                <TouchableOpacity style={styles.modalCancelTextBtn} onPress={() => setCandidateModalVisible(false)}>
                  <Text style={styles.modalCancelTextBtnTxt}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalSaveBtn}
                  onPress={() => {
                    setCandidatePrefs({
                      skills: tempSkills,
                      lang: tempLang,
                      proficiency: tempProficiency,
                      locType: tempLocType,
                      location: tempLocation,
                      baseTz: tempBaseTz,
                      tzVariance: tempTzVariance,
                      level: tempLevel,
                      vetted: tempVetted,
                      agencies: tempAgencies,
                    });
                    setCandidateModalVisible(false);
                  }}
                >
                  <Text style={styles.modalSaveBtnTxt}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <Modal visible={isBudgetModalVisible} transparent animationType="slide">
          <View style={[styles.modalOverlay, { justifyContent: 'flex-end', padding: 0 }]}>
            <View style={styles.bottomSheetCard}>
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>How would you like to set your budget?</Text>
                <TouchableOpacity onPress={() => setBudgetModalVisible(false)} style={{ padding: 5 }}>
                  <Text style={{ fontSize: 20, color: '#64748B' }}>✕</Text>
                </TouchableOpacity>
              </View>
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 24, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
                <View style={styles.modalOptionsRow}>
                  <TouchableOpacity
                    style={[styles.typeOptionCard, tempBudgetType === 'Fixed price' && styles.typeOptionCardSelected, { padding: 16 }]}
                    activeOpacity={0.7}
                    onPress={() => setTempBudgetType('Fixed price')}
                  >
                    <Text style={styles.typeIcon}>🧾</Text>
                    <Text style={styles.typeTitle}>Fixed price</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.typeOptionCard, tempBudgetType === 'Hourly rate' && styles.typeOptionCardSelected, { padding: 16 }]}
                    activeOpacity={0.7}
                    onPress={() => setTempBudgetType('Hourly rate')}
                  >
                    <Text style={styles.typeIcon}>⏱️</Text>
                    <Text style={styles.typeTitle}>Hourly rate</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.sheetSection}>
                  <Text style={styles.sheetDesc}>
                    {tempBudgetType === 'Fixed price'
                      ? 'Set your estimated budget for the entire job.'
                      : 'Set your hourly budget range to align expectations.'}
                  </Text>
                  {tempBudgetType === 'Fixed price' ? (
                    <View style={{ marginTop: 15 }}>
                      <Text style={styles.inputLabel}>Up to</Text>
                      <View style={styles.budgetInputWrapper}>
                        <Text style={styles.budgetCurrencyPrefix}>MYR</Text>
                        <TextInput
                          style={styles.budgetInputField}
                          placeholder="350"
                          placeholderTextColor="#94A3B8"
                          keyboardType="numeric"
                          value={tempFixed}
                          onChangeText={setTempFixed}
                        />
                      </View>
                    </View>
                  ) : (
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 15, gap: 15 }}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.inputLabel}>From</Text>
                        <View style={styles.budgetInputWrapper}>
                          <Text style={styles.budgetCurrencyPrefix}>MYR</Text>
                          <TextInput
                            style={styles.budgetInputField}
                            placeholder="50"
                            placeholderTextColor="#94A3B8"
                            keyboardType="numeric"
                            value={tempHourlyFrom}
                            onChangeText={setTempHourlyFrom}
                          />
                        </View>
                      </View>
                      <Text style={{ color: '#94A3B8', marginTop: 30, fontWeight: '800' }}>-</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.inputLabel}>To</Text>
                        <View style={styles.budgetInputWrapper}>
                          <Text style={styles.budgetCurrencyPrefix}>MYR</Text>
                          <TextInput
                            style={styles.budgetInputField}
                            placeholder="100"
                            placeholderTextColor="#94A3B8"
                            keyboardType="numeric"
                            value={tempHourlyTo}
                            onChangeText={setTempHourlyTo}
                          />
                        </View>
                      </View>
                      <Text style={{ fontSize: 15, fontWeight: '700', color: '#334155', marginTop: 30 }}>/hr</Text>
                    </View>
                  )}
                </View>
                <View style={styles.sheetSection}>
                  <Text style={styles.sheetSectionTitle}>What is your preferred schedule?</Text>
                  <RadioRow
                    label="I need it done by a specific date"
                    selected={tempTimeline === 'specific'}
                    onPress={() => setTempTimeline('specific')}
                  />
                  {tempTimeline === 'specific' && (
                    <View>
                      <TouchableOpacity
                        style={styles.datePickerSimBox}
                        activeOpacity={0.8}
                        onPress={() => {
                          Keyboard.dismiss();
                          setShowDatePicker(!showDatePicker);
                        }}
                      >
                        <TextInput
                          style={styles.dateInput}
                          placeholder="15/12/2026"
                          placeholderTextColor="#94A3B8"
                          value={tempDate}
                          editable={false}
                          pointerEvents="none"
                        />
                        <Text style={{ fontSize: 16, color: '#64748B' }}>📅</Text>
                      </TouchableOpacity>
                      {showDatePicker && (
                        <View style={styles.inlineCalendarBox}>
                          <View style={styles.calHeaderRow}>
                            <TouchableOpacity onPress={() => changeMonthClick(-1)}>
                              <Text style={styles.calArrow}>〈</Text>
                            </TouchableOpacity>
                            <Text style={styles.calMonthTxt}>
                              {monthNames[calDate.getMonth()]} {calDate.getFullYear()}
                            </Text>
                            <TouchableOpacity onPress={() => changeMonthClick(1)}>
                              <Text style={styles.calArrow}>〉</Text>
                            </TouchableOpacity>
                          </View>
                          <View style={styles.calDaysHeader}>
                            {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(d => (
                              <Text key={d} style={styles.calDayLabel}>
                                {d}
                              </Text>
                            ))}
                          </View>
                          <View style={styles.calGrid}>
                            {generateCalendarGrid(calDate).map((d: any, i: number) => (
                              <TouchableOpacity
                                key={i}
                                style={styles.calCell}
                                disabled={!d.current}
                                onPress={() => {
                                  if (d.current) {
                                    setTempDate(d.dateStr);
                                    setShowDatePicker(false);
                                  }
                                }}
                              >
                                <View style={[styles.calDayCircle, tempDate === d.dateStr ? styles.calDayCircleActive : null]}>
                                  <Text
                                    style={[
                                      styles.calDayTxt,
                                      !d.current && styles.calDayTxtDisabled,
                                      tempDate === d.dateStr && { color: '#1E1E1E', fontWeight: '900' },
                                    ]}
                                  >
                                    {d.day}
                                  </Text>
                                </View>
                              </TouchableOpacity>
                            ))}
                          </View>
                        </View>
                      )}
                    </View>
                  )}
                  <RadioRow
                    label="I have a general timeline (e.g. within 2 weeks)"
                    selected={tempTimeline === 'general'}
                    onPress={() => {
                      setTempTimeline('general');
                      setShowDatePicker(false);
                    }}
                  />
                  {tempTimeline === 'general' && (
                    <View style={styles.generalTimelineRow}>
                      <Text style={styles.inputLabelRow}>Within</Text>
                      <TouchableOpacity
                        style={[styles.dropdownBtn, { flex: 1 }]}
                        onPress={() =>
                          openPicker('Select Number', TIMELINE_NUMBERS, tempGeneralCount, (val) => {
                            setTempGeneralCount(val);
                            setPickerConfig({ ...pickerConfig, visible: false });
                          })
                        }
                      >
                        <Text style={styles.dropdownTxt}>{tempGeneralCount}</Text>
                        <Text style={styles.dropdownArrow}>⌄</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.dropdownBtn, { flex: 1.5 }]}
                        onPress={() =>
                          openPicker('Select Unit', TIMELINE_UNITS, tempGeneralUnit, (val) => {
                            setTempGeneralUnit(val);
                            setPickerConfig({ ...pickerConfig, visible: false });
                          })
                        }
                      >
                        <Text style={styles.dropdownTxt}>{tempGeneralUnit}</Text>
                        <Text style={styles.dropdownArrow}>⌄</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                  <RadioRow
                    label="I'm flexible"
                    selected={tempTimeline === 'flexible'}
                    onPress={() => {
                      setTempTimeline('flexible');
                      setShowDatePicker(false);
                    }}
                  />
                </View>
                <View style={styles.sheetSection}>
                  <Text style={styles.sheetSectionTitle}>Repeat service potential</Text>
                  <CheckboxRow
                    label="Indicate to providers this could lead to ongoing maintenance or extra work."
                    selected={tempCollab}
                    onPress={() => setTempCollab(!tempCollab)}
                  />
                </View>
              </ScrollView>
              <View style={styles.sheetFooter}>
                <TouchableOpacity style={styles.modalCancelTextBtn} onPress={() => setBudgetModalVisible(false)}>
                  <Text style={styles.modalCancelTextBtnTxt}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalSaveBtn}
                  onPress={() => {
                    setBudgetPrefs({
                      type: tempBudgetType,
                      fixed: tempFixed,
                      hourlyFrom: tempHourlyFrom,
                      hourlyTo: tempHourlyTo,
                      timeline: tempTimeline,
                      date: tempDate,
                      generalCount: tempGeneralCount,
                      generalUnit: tempGeneralUnit,
                      collab: tempCollab,
                    });
                    setBudgetModalVisible(false);
                  }}
                >
                  <Text style={styles.modalSaveBtnTxt}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <Modal visible={isAttachmentModalVisible} transparent animationType="slide">
          <View style={[styles.modalOverlay, { justifyContent: 'flex-end', padding: 0 }]}>
            <View style={styles.bottomSheetCard}>
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>Attachments</Text>
                <TouchableOpacity onPress={() => setAttachmentModalVisible(false)} style={{ padding: 5 }}>
                  <Text style={{ fontSize: 20, color: '#64748B' }}>✕</Text>
                </TouchableOpacity>
              </View>
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 24, paddingBottom: 40 }} keyboardShouldPersistTaps="always">
                <View style={styles.uploadDropzone}>
                  <Text style={styles.uploadDropzoneTitle}>Upload photos or reference files</Text>
                  <TouchableOpacity style={styles.uploadActionBtn} activeOpacity={0.7} onPress={handleChooseFiles}>
                    <Text style={styles.uploadActionIcon}>📤</Text>
                    <Text style={styles.uploadActionTxt}>Choose files</Text>
                  </TouchableOpacity>
                  <Text style={styles.uploadDropzoneSub}>Attach site photos, floor plans, or briefs (up to 20 files)</Text>
                  {tempAttachments.length > 0 && (
                    <View style={styles.fileListWrapper}>
                      {tempAttachments.map((file, idx) => (
                        <View key={idx} style={styles.fileItemRow}>
                          <Text style={{ color: '#15803D', marginRight: 8, fontWeight: '900' }}>✓</Text>
                          <Text style={styles.fileItemTxt}>{file}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              </ScrollView>
              <View style={styles.sheetFooter}>
                <TouchableOpacity style={styles.modalCancelTextBtn} onPress={() => setTempAttachments([])}>
                  <Text style={[styles.modalCancelTextBtnTxt, { color: '#1E293B', fontWeight: '800' }]}>Remove All</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalSaveBtn}
                  onPress={() => {
                    setAttachments(tempAttachments);
                    setAttachmentModalVisible(false);
                  }}
                >
                  <Text style={styles.modalSaveBtnTxt}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <Modal visible={pickerConfig.visible} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalCard, { padding: 0, maxHeight: '80%' }]}>
              <View style={{ backgroundColor: '#F8FAFC', padding: 16, borderBottomWidth: 1, borderTopLeftRadius: 16, borderTopRightRadius: 16, borderColor: '#E2E8F0' }}>
                <Text style={{ fontSize: 16, fontWeight: '800', textAlign: 'center', color: '#1E293B' }}>{pickerConfig.title}</Text>
              </View>
              <ScrollView style={{ paddingHorizontal: 16 }} showsVerticalScrollIndicator={true}>
                {pickerConfig.options.map(opt => (
                  <TouchableOpacity key={opt} style={styles.pickerOptionBtn} onPress={() => pickerConfig.onSelect(opt)}>
                    <Text style={[styles.pickerOptionTxt, pickerConfig.selectedValue === opt && styles.pickerOptionTxtSelected]}>{opt}</Text>
                    {pickerConfig.selectedValue === opt && <Text style={styles.pickerOptionCheck}>✓</Text>}
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity style={styles.pickerCancelBtn} onPress={() => setPickerConfig({ ...pickerConfig, visible: false })}>
                <Text style={styles.pickerCancelBtnTxt}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// =====================================================================
// 🟢 视图三：邀约大厅 (Invite Sellers Screen)
// =====================================================================
const MOCK_SELLERS = [
  {
    id: '1',
    logo: 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?auto=format&fit=crop&w=100&q=80',
    name: 'MASTER COOL AIRCOND & ELECTRICAL',
    level: 'Level 2 ◆◆◆',
    rating: '4.9',
    reviews: '325',
    type: 'Pro Team',
    est: '2019',
    location: 'Johor Bahru, Malaysia',
    team: [
      { name: 'Tan K.W.', role: 'Lead Technician', avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?auto=format&fit=crop&w=50&q=80' },
      { name: 'Aiman', role: 'Wiring Specialist', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=50&q=80' },
    ],
    tags: ['Chemical Cleaning', 'Aircond Servicing', 'Gas Refill', 'Wiring', '+5'],
    portfolio: [
      'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=300&q=80',
      'https://images.unsplash.com/photo-1522542843604-fe50449d7653?auto=format&fit=crop&w=300&q=80',
    ],
    price: 'From MYR 120/unit',
    responsive: true,
  },
  {
    id: '2',
    logo: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=100&q=80',
    name: 'JDI DIGITAL & CREATIVE STUDIO',
    vetted: true,
    rating: '4.8',
    reviews: '187',
    type: 'Agency',
    est: '2017',
    location: 'Kuala Lumpur, Malaysia',
    team: [
      { name: 'Jigar', role: 'Founder', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=50&q=80' },
      { name: 'Piya', role: 'Project Mgr', avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=50&q=80' },
    ],
    tags: ['Offers hourly rates', 'Website Development', 'Logo Design', 'Digital Marketing', '+12'],
    portfolio: [
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=300&q=80',
      'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=300&q=80',
    ],
    price: 'From MYR 680/project',
    responsive: true,
  },
];

function InviteSellersScreen({ jobData, onBack, onEdit }: any) {
  const [activeTab, setActiveTab] = useState<'invite' | 'offers'>('invite');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [invitedIds, setInvitedIds] = useState<string[]>([]);

  let budgetDisplay = '';
  if (jobData.budgetPrefs.type === 'Fixed price') {
    budgetDisplay = `Up to MYR ${jobData.budgetPrefs.fixed || 0}`;
  } else {
    budgetDisplay = `MYR ${jobData.budgetPrefs.hourlyFrom || 0} - ${jobData.budgetPrefs.hourlyTo || 0}/hr`;
  }

  let timelineDisplay = '';
  if (jobData.budgetPrefs.timeline === 'specific') {
    timelineDisplay = jobData.budgetPrefs.date || 'Specific date';
  } else if (jobData.budgetPrefs.timeline === 'general') {
    timelineDisplay = `Up to ${jobData.budgetPrefs.generalCount} ${jobData.budgetPrefs.generalUnit}`;
  } else {
    timelineDisplay = 'Flexible';
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
        <View style={styles.inviteContainer}>
          <View style={styles.sidebar}>
            <TouchableOpacity style={{ marginBottom: 30 }} onPress={onBack}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#334155' }}>← All Job Posts</Text>
            </TouchableOpacity>

            <View style={styles.sidebarTitleRow}>
              <Text style={styles.sidebarTitle}>{jobData.title || 'Untitled Job'}</Text>
              <TouchableOpacity onPress={() => setIsMenuOpen(true)}>
                <Text style={styles.menuIcon}>•••</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.statusTag}>
              <Text style={styles.statusTagTxt}>
                {invitedIds.length > 0 ? `${invitedIds.length} INVITED` : 'NO INVITES SENT'}
              </Text>
            </View>

            <View style={styles.sidebarMetaBlock}>
              <Text style={styles.sidebarMetaVal}>{jobData.category}</Text>
              <Text style={styles.sidebarMetaLabel}>Category</Text>
            </View>
            <View style={styles.sidebarMetaBlock}>
              <Text style={styles.sidebarMetaVal}>{jobData.jobType} task</Text>
              <Text style={styles.sidebarMetaLabel}>Work type</Text>
            </View>
            <View style={styles.sidebarMetaBlock}>
              <Text style={styles.sidebarMetaVal}>{budgetDisplay}</Text>
              <Text style={styles.sidebarMetaLabel}>Budget</Text>
            </View>
            <View style={styles.sidebarMetaBlock}>
              <Text style={styles.sidebarMetaVal}>{timelineDisplay}</Text>
              <Text style={styles.sidebarMetaLabel}>Schedule</Text>
            </View>

            <View style={{ marginTop: 40 }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#1E293B', marginBottom: 20 }}>Your progress</Text>
              <View style={styles.progressItem}>
                <View style={styles.progressDotCheck}>
                  <Text style={{ color: '#1E1E1E', fontSize: 10, fontWeight: '900' }}>✓</Text>
                </View>
                <Text style={styles.progressTxtActive}>
                  Job posted <Text style={{ color: '#94A3B8', fontWeight: '400' }}>(Now)</Text>
                </Text>
              </View>
              <View style={styles.progressLine} />
              <View style={styles.progressItem}>
                <View style={styles.progressDotCurrent}>
                  <View style={styles.progressDotInner} />
                </View>
                <Text style={styles.progressTxtCurrent}>Send invitations</Text>
              </View>
              <View style={styles.progressLineGray} />
              <View style={styles.progressItem}>
                <View style={styles.progressDotFuture} />
                <Text style={styles.progressTxtFuture}>Offers received</Text>
              </View>
              <View style={styles.progressLineGray} />
              <View style={styles.progressItem}>
                <View style={styles.progressDotFuture} />
                <Text style={styles.progressTxtFuture}>Provider hired</Text>
              </View>
            </View>
          </View>

          <View style={styles.mainArea}>
            <View style={styles.tabsHeader}>
              <TouchableOpacity style={[styles.tabItem, activeTab === 'invite' && styles.tabItemActive]} onPress={() => setActiveTab('invite')}>
                <Text style={[styles.tabTxt, activeTab === 'invite' && styles.tabTxtActive]}>Invite providers</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.tabItem, activeTab === 'offers' && styles.tabItemActive]} onPress={() => setActiveTab('offers')}>
                <Text style={[styles.tabTxt, activeTab === 'offers' && styles.tabTxtActive]}>Offers</Text>
              </TouchableOpacity>
            </View>

            {activeTab === 'invite' ? (
              <ScrollView style={{ flex: 1, backgroundColor: '#F8FAFC' }} contentContainerStyle={{ padding: 30 }}>
                <View style={styles.infoBanner}>
                  <Text style={{ fontSize: 16, marginRight: 10 }}>⚡️</Text>
                  <View>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: '#1E293B', marginBottom: 4 }}>
                      Invite verified service providers that match your needs
                    </Text>
                    <Text style={{ fontSize: 14, color: '#475569' }}>View incoming quotes in the 'Offers' tab.</Text>
                  </View>
                </View>

                <Text style={{ fontSize: 14, color: '#475569', marginBottom: 20 }}>Found {MOCK_SELLERS.length} matching providers</Text>

                {MOCK_SELLERS.map(sl => {
                  const isInvited = invitedIds.includes(sl.id);
                  return (
                    <View key={sl.id} style={styles.flCard}>
                      <View style={styles.flHeader}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                          <Image source={{ uri: sl.logo }} style={styles.flLogo} />
                          <View style={{ marginLeft: 15 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                              <Text style={{ fontSize: 16, fontWeight: '900', color: '#1E293B', marginRight: 10 }}>{sl.name}</Text>
                              {sl.level && <Text style={styles.flBadgeGray}>{sl.level}</Text>}
                              {sl.vetted && <Text style={styles.flBadgePro}>Vetted Pro</Text>}
                              <Text style={{ fontSize: 13, fontWeight: '800', color: '#1E293B', marginLeft: 10 }}>
                                ★ {sl.rating} <Text style={{ color: '#94A3B8', fontWeight: '400' }}>({sl.reviews})</Text>
                              </Text>
                            </View>
                            <Text style={{ fontSize: 13, color: '#475569' }}>
                              👥 {sl.type} · 📅 Est. {sl.est} · 📍 {sl.location}
                            </Text>
                          </View>
                        </View>
                        <TouchableOpacity
                          style={[styles.flSendBtn, isInvited && { backgroundColor: '#E2E8F0' }]}
                          disabled={isInvited}
                          onPress={() => setInvitedIds([...invitedIds, sl.id])}
                        >
                          <Text style={[styles.flSendBtnTxt, isInvited && { color: '#64748B' }]}>
                            {isInvited ? 'Invitation Sent ✓' : 'Send invitation'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                      <View style={styles.flTeamRow}>
                        {sl.team.map((member, i) => (
                          <View key={i} style={styles.flMember}>
                            <Image source={{ uri: member.avatar }} style={styles.flAvatar} />
                            <View style={{ marginLeft: 8 }}>
                              <Text style={{ fontSize: 13, fontWeight: '700', color: '#1E293B' }}>{member.name}</Text>
                              <Text style={{ fontSize: 11, color: '#64748B' }}>{member.role}</Text>
                            </View>
                          </View>
                        ))}
                      </View>
                      <View style={styles.flTagsRow}>
                        {sl.tags.map((t, i) => (
                          <View key={i} style={styles.flTag}>
                            <Text style={styles.flTagTxt}>{t}</Text>
                          </View>
                        ))}
                      </View>
                      <View style={styles.flPortfolioRow}>
                        {sl.portfolio.map((img, i) => (
                          <Image key={i} source={{ uri: img}} style={styles.flPortfolioImg} />
                        ))}
                      </View>
                      <View style={styles.flFooter}>
                        {sl.responsive ? (
                          <View style={styles.flResponsiveBadge}>
                            <Text style={{ fontSize: 13, fontWeight: '700', color: '#1E293B' }}>⚡️ Highly responsive</Text>
                          </View>
                        ) : (
                          <View />
                        )}
                        <Text style={{ fontSize: 15, color: '#475569' }}>
                          <Text style={{ fontWeight: '800', color: '#1E293B' }}>{sl.price}</Text>
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            ) : (
              <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 }}>
                <Text style={{ fontSize: 16, fontWeight: '800', color: '#1E293B', marginBottom: 6 }}>No offers yet</Text>
                <Text style={{ fontSize: 13, color: '#64748B' }}>Providers you invite will send their quotations here.</Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      <Modal visible={isMenuOpen} transparent animationType="fade">
        <TouchableOpacity style={styles.popoverOverlay} activeOpacity={1} onPress={() => setIsMenuOpen(false)}>
          <View style={styles.popoverContent}>
            <TouchableOpacity
              style={styles.popoverItem}
              onPress={() => {
                setIsMenuOpen(false);
                onEdit();
              }}
            >
              <Text style={styles.popoverItemTxt}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.popoverItem}
              onPress={() => {
                setIsMenuOpen(false);
                alert('Job duplicated successfully.');
              }}
            >
              <Text style={styles.popoverItemTxt}>Duplicate</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.popoverItem}
              onPress={() => {
                setIsMenuOpen(false);
                onBack();
              }}
            >
              <Text style={[styles.popoverItemTxt, { color: '#E11D48' }]}>Delete job post</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

// =====================================================================
// 🟢 主入口
// =====================================================================
export default function MainApp() {
  const [currentStep, setCurrentStep] = useState<'editor' | 'invite'>('editor');
  const [jobData, setJobData] = useState<any>(null);

  if (currentStep === 'invite') {
    return <InviteSellersScreen jobData={jobData} onBack={() => router.back()} onEdit={() => setCurrentStep('editor')} />;
  }

  return (
    <JobEditorScreen
      initialData={jobData}
      onComplete={(data: any) => {
        setJobData(data);
        setCurrentStep('invite');
      }}
      onCancel={() => router.back()}
    />
  );
}

// =====================================================================
// 🎯 跨平台统一样式集 (100% React Native 原生规范)
// =====================================================================
const webNoOutline = Platform.select({
  web: { outlineStyle: 'none' as any },
  default: {},
});

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFF' },
  flex1: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  closeBtn: { padding: 5 },
  closeIcon: { fontSize: 20, color: '#334155', fontWeight: 'bold' },
  headerTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
  scrollContent: { padding: 24, paddingBottom: 50 },
  titleInputContainer: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#E2E8F0', marginBottom: 12, minHeight: 60 },
  mainTitleInput: { flex: 1, fontSize: 22, fontWeight: '900', color: '#1E293B', paddingVertical: 10, ...webNoOutline },
  editIcon: { fontSize: 18, color: '#94A3B8', marginLeft: 10 },

  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 30 },
  tagBadge: { backgroundColor: '#F8FAFC', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: '#E2E8F0' },
  tagBadgeTxt: { fontSize: 13, fontWeight: '800', color: '#1E293B' },

  contentBlock: { marginBottom: 30 },
  blockTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B', marginBottom: 10 },
  multilineInput: { fontSize: 15, color: '#334155', lineHeight: 24, minHeight: 120, backgroundColor: '#FAFAFA', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', ...webNoOutline },
  sectionCard: { backgroundColor: '#FAFAFA', borderRadius: 12, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: '#F1F5F9' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 15 },
  sectionTitle: { fontSize: 16, fontWeight: '900', color: '#1E293B' },
  sectionStatus: { fontSize: 13, fontWeight: '600' },
  mandatoryTxt: { color: '#64748B', fontWeight: '500', fontSize: 13 },
  optionalTxt: { color: '#94A3B8', fontWeight: '500', fontSize: 13 },

  exposedDashboardContainer: { backgroundColor: '#FFFFFF', borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', padding: 16 },
  specGrid: { flexDirection: 'column', gap: 12 },
  specRow: { flexDirection: 'row', alignItems: 'flex-start', borderBottomWidth: 1, borderBottomColor: '#F8FAFC', paddingBottom: 8 },
  specLabel: { width: 110, fontSize: 14, fontWeight: '800', color: '#64748B' },
  specValue: { flex: 1, fontSize: 14, color: '#1E293B', fontWeight: '600' },
  editActionIndicatorBox: { alignItems: 'flex-end', width: '100%', marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  editActionIndicatorText: { fontSize: 13, fontWeight: '900', color: '#1E1E1E', backgroundColor: '#FEF9C3', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },

  inputErrorBorder: { borderColor: '#E11D48', borderWidth: 2, backgroundColor: '#FEF2F2' },
  titleErrorBorder: { borderBottomColor: '#E11D48', borderBottomWidth: 2, backgroundColor: '#FEF2F2', borderRadius: 12, paddingHorizontal: 16 },
  missingWarningTxt: { color: '#E11D48', fontWeight: '800' },

  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: 20, paddingVertical: 15, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: '#E2E8F0', shadowColor: '#000', shadowOffset: { width: 0, height: -3 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 10 },
  missingTxt: { fontSize: 13, fontWeight: '800', color: '#E11D48', marginRight: 16, textDecorationLine: 'underline' },
  postBtn: { backgroundColor: '#FDCB02', paddingVertical: 14, paddingHorizontal: 24, borderRadius: 8, minWidth: 150, alignItems: 'center' },
  postBtnDisabled: { backgroundColor: '#E2E8F0' },
  postBtnTxt: { color: '#1E1E1E', fontSize: 14, fontWeight: '900' },
  postBtnTxtDisabled: { color: '#94A3B8' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalCard: { width: '100%', maxWidth: 500, backgroundColor: '#FFF', borderRadius: 16, padding: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  modalMainTitle: { fontSize: 18, fontWeight: '900', color: '#1E293B', marginBottom: 24 },
  modalOptionsRow: { flexDirection: 'row', gap: 15, marginBottom: 30 },
  typeOptionCard: { flex: 1, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 20 },
  typeOptionCardSelected: { borderColor: '#FDCB02', backgroundColor: '#FEFCE8', borderWidth: 2 },
  typeIcon: { fontSize: 24, marginBottom: 12 },
  typeTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B', marginBottom: 6 },
  typeSub: { fontSize: 13, color: '#64748B', lineHeight: 18 },
  modalFooterActions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 15 },
  modalCancelTextBtn: { paddingVertical: 10, paddingHorizontal: 15 },
  modalCancelTextBtnTxt: { fontSize: 15, fontWeight: '800', color: '#64748B' },
  modalSaveBtn: { backgroundColor: '#FDCB02', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 8 },
  modalSaveBtnTxt: { fontSize: 15, fontWeight: '900', color: '#1E1E1E' },

  bottomSheetCard: { width: '100%', height: '90%', backgroundColor: '#FFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, shadowColor: '#000', shadowOffset: { width: 0, height: -10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 20 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 24, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  sheetTitle: { fontSize: 18, fontWeight: '900', color: '#1E293B', flex: 1, marginRight: 20 },
  sheetSection: { marginBottom: 30 },
  sheetSectionTitle: { fontSize: 15, fontWeight: '800', color: '#1E293B', marginBottom: 12 },
  sheetDesc: { fontSize: 13, color: '#64748B', marginBottom: 15, lineHeight: 18 },
  sheetMultilineInput: { fontSize: 14, color: '#334155', lineHeight: 22, minHeight: 100, backgroundColor: '#FAFAFA', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', ...webNoOutline },

  inputLabel: { fontSize: 14, fontWeight: '800', color: '#1E293B', marginBottom: 10 },
  budgetInputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 12, backgroundColor: '#FFF', height: 48 },
  budgetCurrencyPrefix: { fontSize: 15, fontWeight: '800', color: '#64748B', marginRight: 8 },
  budgetInputField: { flex: 1, fontSize: 16, fontWeight: '700', color: '#1E293B', height: '100%', ...webNoOutline },

  datePickerSimBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 12, marginTop: 10, marginLeft: 32, maxWidth: 220 },
  dateInput: { flex: 1, paddingVertical: 12, fontSize: 14, color: '#1E293B', ...webNoOutline },
  generalTimelineRow: { flexDirection: 'row', alignItems: 'center', marginLeft: 32, marginTop: 10, gap: 10 },
  inputLabelRow: { fontSize: 14, color: '#334155', marginRight: 5 },
  inlineCalendarBox: { backgroundColor: '#FFF', borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', marginTop: 10, marginLeft: 32, width: 260, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 5 },
  calHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  calArrow: { fontSize: 16, color: '#94A3B8', paddingHorizontal: 10 },
  calMonthTxt: { fontSize: 15, fontWeight: '800', color: '#1E293B' },
  calDaysHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  calDayLabel: { flex: 1, textAlign: 'center', fontSize: 13, fontWeight: '800', color: '#1E293B' },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calCell: { width: '14.28%', aspectRatio: 1, justifyContent: 'center', alignItems: 'center' },
  calDayCircle: { width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  calDayCircleActive: { backgroundColor: '#FDCB02' },
  calDayTxt: { fontSize: 14, color: '#334155', fontWeight: '500' },
  calDayTxtDisabled: { color: '#CBD5E1', textDecorationLine: 'line-through' },
  langRow: { flexDirection: 'row', gap: 10 },
  dropdownBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFF', borderWidth: 1, borderColor: '#CBD5E1', padding: 12, borderRadius: 8 },
  dropdownTxt: { fontSize: 14, color: '#1E293B', fontWeight: '500' },
  dropdownArrow: { fontSize: 14, color: '#64748B', fontWeight: 'bold' },
  segmentControl: { flexDirection: 'row', backgroundColor: '#F1F5F9', borderRadius: 8, padding: 4, marginBottom: 15 },
  segmentBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 6 },
  segmentBtnActive: { backgroundColor: '#FFF', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 2 },
  segmentBtnTxt: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  segmentBtnTxtActive: { color: '#1E293B', fontWeight: '800' },
  radioRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  radioOuter: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#CBD5E1', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  radioOuterSelected: { borderColor: '#1E1E1E', borderWidth: 6 },
  radioInner: { width: 0, height: 0 },
  radioLabel: { fontSize: 14, color: '#334155', fontWeight: '500' },
  checkboxOuter: { width: 20, height: 20, borderRadius: 4, borderWidth: 2, borderColor: '#CBD5E1', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  checkboxOuterSelected: { borderColor: '#FDCB02', backgroundColor: '#FDCB02' },
  checkMark: { color: '#1E1E1E', fontSize: 12, fontWeight: '900' },
  sheetFooter: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 15, padding: 20, borderTopWidth: 1, borderTopColor: '#E2E8F0', backgroundColor: '#FFF' },
  pickerOptionBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderColor: '#F1F5F9' },
  pickerOptionTxt: { fontSize: 15, color: '#334155' },
  pickerOptionTxtSelected: { color: '#1E1E1E', fontWeight: '900' },
  pickerOptionCheck: { color: '#1E1E1E', fontWeight: '900', fontSize: 16 },
  pickerCancelBtn: { padding: 16, backgroundColor: '#F1F5F9', borderBottomLeftRadius: 16, borderBottomRightRadius: 16, alignItems: 'center' },
  pickerCancelBtnTxt: { fontSize: 15, fontWeight: '800', color: '#64748B' },

  uploadDropzone: { width: '100%', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, backgroundColor: '#FAFAFA', padding: 40, alignItems: 'center', justifyContent: 'center' },
  uploadDropzoneTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B', marginBottom: 20 },
  uploadActionBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E2E8F0', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2, marginBottom: 20 },
  uploadActionIcon: { fontSize: 18, marginRight: 8 },
  uploadActionTxt: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
  uploadDropzoneSub: { fontSize: 14, color: '#64748B', fontWeight: '500', textAlign: 'center' },
  fileListWrapper: { marginTop: 25, width: '100%', borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingTop: 15 },
  fileItemRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  fileItemTxt: { fontSize: 14, color: '#334155', fontWeight: '600' },
  previewEmptyTxt: { fontSize: 14, color: '#94A3B8', fontStyle: 'italic' },

  inviteContainer: { minWidth: 900, flex: 1, flexDirection: 'row', backgroundColor: '#F8FAFC' },
  sidebar: { width: 320, backgroundColor: '#FAFAFA', borderRightWidth: 1, borderColor: '#E2E8F0', padding: 24, height: '100%', zIndex: 10 },
  sidebarTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  sidebarTitle: { flex: 1, fontSize: 22, fontWeight: '900', color: '#1E293B', lineHeight: 28, marginRight: 10 },
  menuIcon: { fontSize: 20, fontWeight: '900', color: '#1E293B', letterSpacing: 2 },

  popoverOverlay: { flex: 1 },
  popoverContent: { position: 'absolute', top: 120, left: 180, backgroundColor: '#FFF', borderRadius: 8, paddingVertical: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 5, borderWidth: 1, borderColor: '#E2E8F0', width: 160 },
  popoverItem: { paddingVertical: 12, paddingHorizontal: 20 },
  popoverItemTxt: { fontSize: 14, color: '#1E293B', fontWeight: '600' },

  statusTag: { backgroundColor: '#FEF9C3', paddingVertical: 4, paddingHorizontal: 8, borderRadius: 4, alignSelf: 'flex-start', marginBottom: 30 },
  statusTagTxt: { fontSize: 11, fontWeight: '900', color: '#854D0E' },
  sidebarMetaBlock: { marginBottom: 20 },
  sidebarMetaVal: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
  sidebarMetaLabel: { fontSize: 13, color: '#64748B', marginTop: 2 },

  progressItem: { flexDirection: 'row', alignItems: 'center' },
  progressDotCheck: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#FDCB02', justifyContent: 'center', alignItems: 'center', zIndex: 2 },
  progressDotCurrent: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#1E1E1E', justifyContent: 'center', alignItems: 'center', zIndex: 2 },
  progressDotInner: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#FDCB02' },
  progressDotFuture: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#E2E8F0', zIndex: 2 },
  progressTxtActive: { marginLeft: 12, fontSize: 15, color: '#1E293B', fontWeight: '500' },
  progressTxtCurrent: { marginLeft: 12, fontSize: 15, fontWeight: '800', color: '#1E293B' },
  progressTxtFuture: { marginLeft: 12, fontSize: 15, color: '#94A3B8', fontWeight: '500' },
  progressLine: { width: 2, height: 30, backgroundColor: '#FDCB02', marginLeft: 7, marginTop: -5, marginBottom: -5, zIndex: 1 },
  progressLineGray: { width: 2, height: 30, backgroundColor: '#E2E8F0', marginLeft: 7, marginTop: -5, marginBottom: -5, zIndex: 1 },

  mainArea: { flex: 1, backgroundColor: '#FFF' },
  tabsHeader: { flexDirection: 'row', borderBottomWidth: 1, borderColor: '#E2E8F0', paddingHorizontal: 30 },
  tabItem: { paddingVertical: 16, marginRight: 30, borderBottomWidth: 2, borderColor: 'transparent' },
  tabItemActive: { borderColor: '#FDCB02' },
  tabTxt: { fontSize: 16, fontWeight: '600', color: '#94A3B8' },
  tabTxtActive: { color: '#1E293B', fontWeight: '800' },

  infoBanner: { flexDirection: 'row', backgroundColor: '#FEFCE8', padding: 16, borderRadius: 8, borderWidth: 1, borderColor: '#FDCB02', marginBottom: 20 },

  flCard: { backgroundColor: '#FFF', borderRadius: 12, padding: 24, marginBottom: 20, borderWidth: 1, borderColor: '#E2E8F0', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.02, shadowRadius: 8, elevation: 2 },
  flHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  flLogo: { width: 50, height: 50, borderRadius: 8, backgroundColor: '#F1F5F9' },
  flBadgeGray: { backgroundColor: '#F1F5F9', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, fontSize: 11, fontWeight: '700', color: '#475569', overflow: 'hidden' },
  flBadgePro: { backgroundColor: '#FEF9C3', color: '#854D0E', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, fontSize: 11, fontWeight: '800', marginLeft: 6, overflow: 'hidden' },
  flSendBtn: { backgroundColor: '#FDCB02', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 6 },
  flSendBtnTxt: { color: '#1E1E1E', fontSize: 13, fontWeight: '900' },

  flTeamRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 15, marginBottom: 20 },
  flMember: { flexDirection: 'row', alignItems: 'center' },
  flAvatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#E2E8F0' },

  flTagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  flTag: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  flTagTxt: { fontSize: 12, color: '#475569', fontWeight: '600' },

  flPortfolioRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  flPortfolioImg: { flex: 1, height: 120, borderRadius: 8, backgroundColor: '#F1F5F9' },

  flFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 16, borderTopWidth: 1, borderColor: '#F1F5F9' },
  flResponsiveBadge: { backgroundColor: '#FEF9C3', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
});