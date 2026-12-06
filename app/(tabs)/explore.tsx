// app/(tabs)/explore.tsx (15大本地全服务分类 + MYR本地化 + 订阅套餐数量上限联动 + Carsome黄统一版)
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Keyboard, SafeAreaView, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../../lib/supabase';

// 🎯 15个本地与专业全服务分类字典（与首页、编辑页完全对齐）
const CATEGORY_DATA = [
  {
    label: 'Home Services & Cleaning',
    groups: [
      { title: 'House Cleaning', items: ['Regular House Cleaning', 'Deep Cleaning', 'Move-In / Move-Out Cleaning', 'Post-Renovation Cleaning', 'Kitchen Cleaning', 'Bathroom Cleaning'] },
      { title: 'Air Conditioning', items: ['General Aircond Servicing', 'Chemical Cleaning', 'Aircond Repair', 'Aircond Installation', 'Gas Refill'] },
      { title: 'Plumbing', items: ['Pipe Repair', 'Water Leakage Repair', 'Toilet Repair', 'Water Heater Installation', 'Water Pump Repair'] },
      { title: 'Electrical', items: ['Electrical Wiring', 'Lighting Installation', 'Ceiling Fan Installation', 'Socket Installation', 'Electrical Repair'] },
      { title: 'Handyman', items: ['Furniture Assembly', 'Door & Lock Repair', 'Wall Mounting', 'Minor Home Repairs'] },
      { title: 'Pest Control', items: ['Termite Control', 'Cockroach Control', 'Mosquito Control', 'Rat Control', 'General Pest Control'] },
      { title: 'Appliance Repair', items: ['Washing Machine Repair', 'Refrigerator Repair', 'Microwave Repair', 'Oven Repair'] }
    ]
  },
  {
    label: 'Construction & Renovation',
    groups: [
      { title: 'House Renovation', items: ['Full House Renovation', 'Kitchen Renovation', 'Bathroom Renovation', 'Office Renovation', 'Shop Renovation'] },
      { title: 'Painting', items: ['Interior Painting', 'Exterior Painting', 'Roof Painting', 'Wall Repainting'] },
      { title: 'Carpentry & Cabinet', items: ['Kitchen Cabinet', 'Wardrobe', 'Custom Furniture', 'Wooden Door'] },
      { title: 'Roofing & Waterproofing', items: ['Roof Repair', 'Roof Replacement', 'Roof Leakage Repair', 'Waterproofing'] },
      { title: 'Flooring & Tiling', items: ['Tile Installation', 'Vinyl Flooring', 'Wooden Flooring', 'Floor Polishing'] },
      { title: 'Ceiling & Partition', items: ['Plaster Ceiling', 'Gypsum Board', 'Glass Partition', 'Office Partition'] },
      { title: 'Metal & Glass Works', items: ['Welding', 'Metal Gate', 'Window Grill', 'Aluminium Window', 'Glass Door'] }
    ]
  },
  {
    label: 'Automotive Services',
    groups: [
      { title: 'Car Repair & Maintenance', items: ['Engine Repair', 'General Servicing', 'Brake Repair', 'Battery Replacement', 'Car Diagnostics'] },
      { title: 'Car Aircond', items: ['Aircond Servicing', 'Aircond Repair', 'Gas Refill'] },
      { title: 'Car Wash & Detailing', items: ['Basic Car Wash', 'Interior Detailing', 'Exterior Detailing', 'Ceramic Coating', 'Car Polishing'] },
      { title: 'Tyre & Wheel', items: ['Tyre Replacement', 'Puncture Repair', 'Wheel Alignment', 'Wheel Balancing'] },
      { title: 'Car Accessories', items: ['Dashcam Installation', 'Car Audio Installation', 'Window Tinting', 'Android Player Installation'] },
      { title: 'Roadside Assistance', items: ['Car Towing', 'Jump Start', 'Emergency Tyre Change', 'Fuel Delivery'] },
      { title: 'Motorcycle Services', items: ['Motorcycle Repair', 'Motorcycle Servicing', 'Motorcycle Tyre Replacement'] }
    ]
  },
  {
    label: 'Moving & Logistics',
    groups: [
      { title: 'Moving Services', items: ['House Moving', 'Office Moving', 'Apartment Moving', 'International Moving'] },
      { title: 'Lorry & Transportation', items: ['1-Ton Lorry', '3-Ton Lorry', '5-Ton Lorry', '10-Ton Lorry', 'Van Rental with Driver'] },
      { title: 'Delivery Services', items: ['Same-Day Delivery', 'Furniture Delivery', 'Parcel Delivery', 'Document Delivery'] },
      { title: 'Packing Services', items: ['House Packing', 'Office Packing', 'Unpacking', 'Furniture Wrapping'] },
      { title: 'Storage', items: ['Self Storage', 'Warehouse Storage', 'Furniture Storage'] }
    ]
  },
  {
    label: 'Business & Professional Services',
    groups: [
      { title: 'Accounting & Bookkeeping', items: ['Bookkeeping', 'Tax Filing', 'Payroll', 'Financial Reporting', 'SST Services'] },
      { title: 'Company Secretarial', items: ['Company Registration', 'SSM Registration Assistance', 'Annual Return Filing', 'Corporate Compliance'] },
      { title: 'Business Consulting', items: ['Business Strategy', 'Business Planning', 'Market Research', 'Business Development'] },
      { title: 'Human Resources', items: ['Recruitment', 'HR Consulting', 'Payroll Management', 'Employee Training'] },
      { title: 'Legal Services', items: ['Legal Consultation', 'Contract Drafting', 'Conveyancing', 'Corporate Legal Services'] },
      { title: 'Insurance Services', items: ['Motor Insurance', 'Business Insurance', 'General Insurance', 'Insurance Advisory'] },
      { title: 'Real Estate', items: ['Property Agent', 'Property Rental', 'Property Management', 'Property Photography'] }
    ]
  },
  {
    label: 'IT & Digital Technology',
    groups: [
      { title: 'Computer & IT Support', items: ['Computer Repair', 'Laptop Repair', 'Data Recovery', 'Software Installation', 'IT Support'] },
      { title: 'Networking', items: ['WiFi Installation', 'Network Cabling', 'Router Configuration', 'Server Setup'] },
      { title: 'Website & App Development', items: ['Website Development', 'E-Commerce Website', 'Mobile App Development', 'Web Application', 'Website Maintenance'] },
      { title: 'Software & Automation', items: ['Business Software', 'CRM Development', 'Workflow Automation', 'API Integration'] },
      { title: 'AI Services', items: ['AI Chatbot', 'AI Automation', 'AI Application Development', 'AI Consulting'] },
      { title: 'Smart Home & Security Technology', items: ['CCTV Installation', 'Smart Door Lock', 'Smart Home Automation', 'Alarm System'] }
    ]
  },
  {
    label: 'Design, Marketing & Creative',
    groups: [
      { title: 'Graphic Design', items: ['Logo Design', 'Business Card Design', 'Poster Design', 'Brochure Design', 'Packaging Design', 'Branding'] },
      { title: 'Digital Marketing', items: ['SEO', 'Google Ads', 'Facebook Ads', 'TikTok Ads', 'Social Media Marketing', 'Email Marketing'] },
      { title: 'Website & UI Design', items: ['Website Design', 'UI/UX Design', 'E-Commerce Design'] },
      { title: 'Writing & Translation', items: ['Content Writing', 'Copywriting', 'Translation', 'Proofreading', 'Resume Writing'] },
      { title: 'Video Production', items: ['Video Editing', 'Commercial Video', 'Corporate Video', 'Social Media Video', 'Animation'] },
      { title: 'Photography', items: ['Product Photography', 'Corporate Photography', 'Portrait Photography', 'Event Photography', 'Drone Photography'] },
      { title: 'Printing & Signage', items: ['Banner Printing', 'Sticker Printing', 'Signboard', 'T-Shirt Printing'] }
    ]
  },
  {
    label: 'Events & Entertainment',
    groups: [
      { title: 'Event Planning', items: ['Corporate Events', 'Birthday Parties', 'Wedding Planning', 'Product Launch'] },
      { title: 'Event Catering', items: ['Wedding Catering', 'Buffet Catering', 'Corporate Catering', 'Private Chef'] },
      { title: 'Event Equipment Rental', items: ['Tables & Chairs', 'Canopy', 'Sound System', 'Lighting System', 'Stage Rental'] },
      { title: 'Entertainment', items: ['DJ', 'Live Band', 'Emcee', 'Magician', 'Party Entertainer'] },
      { title: 'Event Decoration', items: ['Balloon Decoration', 'Wedding Decoration', 'Flower Arrangement', 'Stage Decoration'] }
    ]
  },
  {
    label: 'Education & Coaching',
    groups: [
      { title: 'Academic Tuition', items: ['Primary Tuition', 'Secondary Tuition', 'Mathematics', 'English', 'Science', 'Chinese'] },
      { title: 'Language Classes', items: ['English', 'Mandarin', 'Bahasa Melayu', 'Japanese', 'Korean'] },
      { title: 'Music Lessons', items: ['Piano', 'Guitar', 'Violin', 'Drums', 'Vocal Training'] },
      { title: 'Sports Coaching', items: ['Basketball', 'Football', 'Badminton', 'Swimming', 'Tennis'] },
      { title: 'Professional Training', items: ['Computer Training', 'Digital Marketing Training', 'Business Training', 'Leadership Training'] },
      { title: 'Arts & Hobbies', items: ['Drawing', 'Painting', 'Dance', 'Craft Classes'] }
    ]
  },
  {
    label: 'Beauty & Personal Wellness',
    groups: [
      { title: 'Hair Services', items: ['Haircut', 'Hair Coloring', 'Hair Treatment', 'Hair Styling'] },
      { title: 'Beauty Services', items: ['Facial', 'Skincare', 'Eyebrow Services', 'Eyelash Extension', 'Makeup'] },
      { title: 'Nail Services', items: ['Manicure', 'Pedicure', 'Gel Nails', 'Nail Art'] },
      { title: 'Massage & Spa', items: ['Body Massage', 'Foot Massage', 'Spa Services'] },
      { title: 'Personal Styling', items: ['Personal Stylist', 'Wardrobe Consulting', 'Image Consulting'] }
    ]
  },
  {
    label: 'Healthcare & Caregiving',
    groups: [
      { title: 'Home Nursing', items: ['Home Nursing', 'Post-Surgery Care', 'Elderly Nursing'] },
      { title: 'Caregiver', items: ['Elderly Caregiver', 'Disabled Care Support', 'Respite Care'] },
      { title: 'Physiotherapy', items: ['Sports Physiotherapy', 'Rehabilitation', 'Mobility Training'] },
      { title: 'Fitness & Nutrition', items: ['Personal Trainer', 'Fitness Coaching', 'Nutrition Consultation', 'Meal Planning'] },
      { title: 'Childcare', items: ['Babysitting', 'Childcare Assistance', 'School Pickup'] }
    ]
  },
  {
    label: 'Pet Services',
    groups: [
      { title: 'Pet Grooming', items: ['Dog Grooming', 'Cat Grooming', 'Pet Bathing'] },
      { title: 'Pet Sitting', items: ['Pet Boarding', 'Pet Daycare', 'Home Pet Sitting'] },
      { title: 'Pet Training', items: ['Dog Training', 'Puppy Training', 'Behaviour Training'] },
      { title: 'Pet Transportation', items: ['Pet Taxi', 'Pet Relocation'] },
      { title: 'Pet Walking & Care', items: ['Dog Walking', 'Pet Feeding', 'Pet Photography'] }
    ]
  },
  {
    label: 'Gardening & Outdoor Services',
    groups: [
      { title: 'Gardening', items: ['Lawn Mowing', 'Tree Trimming', 'Garden Maintenance', 'Weed Removal'] },
      { title: 'Landscape', items: ['Landscape Design', 'Garden Installation', 'Irrigation System'] },
      { title: 'Outdoor Cleaning', items: ['Pressure Washing', 'Roof Cleaning', 'Exterior Wall Cleaning'] },
      { title: 'Swimming Pool', items: ['Pool Cleaning', 'Pool Maintenance', 'Pool Repair'] },
      { title: 'Solar Services', items: ['Solar Panel Cleaning', 'Solar Panel Installation', 'Solar System Maintenance'] }
    ]
  },
  {
    label: 'Laundry & Garment Care',
    groups: [
      { title: 'Laundry', items: ['Wash & Fold', 'Dry Cleaning', 'Laundry Pickup & Delivery', 'Ironing'] },
      { title: 'Tailoring & Alteration', items: ['Clothes Alteration', 'Suit Alteration', 'Dress Alteration', 'Custom Tailoring'] },
      { title: 'Shoe & Bag Care', items: ['Shoe Cleaning', 'Shoe Repair', 'Bag Cleaning', 'Bag Repair'] }
    ]
  },
  {
    label: 'Rental & Equipment Services',
    groups: [
      { title: 'Vehicle Rental', items: ['Car Rental', 'Van Rental', 'Lorry Rental', 'Motorcycle Rental'] },
      { title: 'Construction Equipment', items: ['Excavator Rental', 'Scaffolding Rental', 'Power Tools Rental'] },
      { title: 'Home Equipment', items: ['Cleaning Equipment', 'Furniture Rental', 'Appliance Rental'] },
      { title: 'Event Equipment', items: ['Tables & Chairs', 'Canopy', 'Sound & Lighting'] },
      { title: 'Space Rental', items: ['Meeting Room', 'Event Space', 'Studio Rental', 'Storage Space'] }
    ]
  }
];

export default function CreateServiceScreen() {
  const scrollRef = useRef<ScrollView>(null);
  const [isPublishUnlocked, setIsPublishUnlocked] = useState(false);
  const [isStrengthChecking, setIsStrengthChecking] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [limitReachedUpgrade, setLimitReachedUpgrade] = useState(false);

  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [majorCat, setMajorCat] = useState(CATEGORY_DATA[0].label);
  const [subCat, setSubCat] = useState(CATEGORY_DATA[0].groups[0].items[0]);
  const [isMajorOpen, setIsMajorOpen] = useState(false);
  const [isSubOpen, setIsSubOpen] = useState(false);

  const [isThreePackages, setIsThreePackages] = useState(false);

  const [pLite, setPLite] = useState('');
  const [pPlus, setPPlus] = useState('');
  const [pPro, setPPro] = useState('');
  const [descLite, setDescLite] = useState('');
  const [descPlus, setDescPlus] = useState('');
  const [descPro, setDescPro] = useState('');
  const [delivery, setDelivery] = useState('');
  const [revisions, setRevisions] = useState('');

  const [images, setImages] = useState<string[]>([]);
  const [video, setVideo] = useState<string | null>(null);
  const [documents, setDocuments] = useState<string[]>([]);

  const [extraServices, setExtraServices] = useState([{ title: '', description: '', price: '' }]);
  const [customFields, setCustomFields] = useState([{ label: '', detail: '' }]);
  const [faqs, setFaqs] = useState([{ question: '', answer: '' }]);
  const [loading, setLoading] = useState(false);

  const showBanner = (type: 'error' | 'success', text: string) => {
    setFeedback({ type, text });
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  useEffect(() => {
    async function checkProfile() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
          if (data && data.country && data.about?.trim() && data.skills_and_expertise?.trim()) {
            setIsPublishUnlocked(true);
          } else {
            setIsPublishUnlocked(false);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsStrengthChecking(false);
      }
    }
    checkProfile();
  }, []);

  const pickImage = async () => {
    if (images.length >= 3) return showBanner('error', '⚠️ Maximum 3 images allowed.');
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [16, 9], quality: 0.3, base64: true });
    if (!result.canceled) {
      if (result.assets[0].base64) setImages([...images, `data:image/jpeg;base64,${result.assets[0].base64}`]);
      else setImages([...images, result.assets[0].uri]);
    }
  };
  const removeImage = (index: number) => setImages(images.filter((_, i) => i !== index));

  const pickVideo = async () => {
    if (video) return showBanner('error', '⚠️ Only 1 video is allowed.');
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Videos, allowsEditing: true, quality: 0.5 });
    if (!result.canceled) {
      setVideo(result.assets[0].uri);
    }
  };
  const removeVideo = () => setVideo(null);

  const addDocument = () => {
    if (documents.length >= 2) return showBanner('error', '⚠️ Maximum 2 documents allowed.');
    setDocuments([...documents, '']);
  };
  const updateDocument = (index: number, val: string) => {
    const next = [...documents];
    next[index] = val;
    setDocuments(next);
  };
  const removeDocument = (index: number) => setDocuments(documents.filter((_, i) => i !== index));

  const addExtraService = () => setExtraServices([...extraServices, { title: '', description: '', price: '' }]);
  const updateExtraService = (index: number, field: 'title' | 'description' | 'price', val: string) => {
    const next = [...extraServices];
    next[index][field] = val;
    setExtraServices(next);
  };
  const removeExtraService = (index: number) => setExtraServices(extraServices.filter((_, i) => i !== index));

  const addCustomField = () => setCustomFields([...customFields, { label: '', detail: '' }]);
  const updateCustomField = (index: number, field: 'label' | 'detail', val: string) => {
    const next = [...customFields];
    next[index][field] = val;
    setCustomFields(next);
  };
  const removeCustomField = (index: number) => setCustomFields(customFields.filter((_, i) => i !== index));

  const addFaq = () => setFaqs([...faqs, { question: '', answer: '' }]);
  const updateFaq = (index: number, field: 'question' | 'answer', val: string) => {
    const next = [...faqs];
    next[index][field] = val;
    setFaqs(next);
  };
  const removeFaq = (index: number) => setFaqs(faqs.filter((_, i) => i !== index));

  const publishService = async () => {
    Keyboard.dismiss();
    setFeedback(null);
    setLimitReachedUpgrade(false);

    const parsedLite = parseFloat(pLite) || 0;
    if (!title.trim() || parsedLite <= 0) {
      showBanner('error', '⚠️ Please enter a Service Title and a valid Lite Price (MYR).');
      return;
    }

    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        showBanner('error', '🔒 Please sign in before submitting a service.');
        setLoading(false);
        return;
      }

      // 联动校验订阅套餐服务上架上限（Free 2个 / Pro Monthly 10个 / Pro Yearly 无限）
      const [{ data: prof }, { count: svcCount }] = await Promise.all([
        supabase.from('profiles').select('is_subscribed, subscription_plan').eq('id', session.user.id).maybeSingle(),
        supabase.from('services').select('id', { count: 'exact', head: true }).eq('seller_id', session.user.id),
      ]);

      const plan = prof?.is_subscribed ? (prof?.subscription_plan || 'monthly') : 'free';
      const maxAllowed = plan === 'yearly' ? 9999 : plan === 'monthly' ? 10 : 2;
      if ((svcCount || 0) >= maxAllowed) {
        setLimitReachedUpgrade(true);
        showBanner('error', `⚠️ Your ${plan.toUpperCase()} plan allows up to ${maxAllowed} services. Upgrade to Pro for more listings & WhatsApp Direct!`);
        setLoading(false);
        return;
      }

      const validExtras = extraServices
        .filter(ex => ex.title.trim() && ex.price.trim())
        .map(ex => ({
          title: ex.title.trim(),
          description: ex.description.trim(),
          price: parseFloat(ex.price) || 0
        }));

      const finalPlusPrice = isThreePackages ? (parseFloat(pPlus) || 0) : 0;
      const finalProPrice = isThreePackages ? (parseFloat(pPro) || 0) : 0;
      const finalPlusDesc = isThreePackages ? descPlus : '';
      const finalProDesc = isThreePackages ? descPro : '';

      const { error } = await supabase.from('services').insert({
        seller_id: session.user.id,
        title: title.trim(),
        description: desc.trim(),
        category_name: `${majorCat} / ${subCat}`,
        price_lite: parsedLite,
        price_plus: finalPlusPrice,
        price_pro: finalProPrice,
        desc_lite: descLite.trim(),
        desc_plus: finalPlusDesc.trim(),
        desc_pro: finalProDesc.trim(),
        delivery_days: parseInt(delivery) || 3,
        revisions: parseInt(revisions) || 1,
        extra_services: validExtras,
        custom_extras: customFields.filter(f => f.label && f.detail),
        faqs: faqs.filter(f => f.question && f.answer),
        image_urls: images,
        video_url: video,
        document_urls: documents.filter(d => d.trim() !== ''),
        rating: 5,
        status: 'pending_approval'
      });

      if (error) throw error;

      showBanner('success', '✅ Service submitted! Status is now Pending Approval. Redirecting...');
      setTimeout(() => {
        router.replace('/(tabs)/two');
      }, 1000);
    } catch (e: any) {
      showBanner('error', `❌ Submit failed: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleForceBack = () => router.replace('/(tabs)/two');

  const activeMajorObj = CATEGORY_DATA.find(c => c.label === majorCat) || CATEGORY_DATA[0];

  if (isStrengthChecking) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#FDCB02" />
      </SafeAreaView>
    );
  }

  if (!isStrengthChecking && !isPublishUnlocked) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.topNav}>
          <TouchableOpacity onPress={handleForceBack} style={styles.backBtn}><Text style={styles.backTxt}>← Back</Text></TouchableOpacity>
          <Text style={styles.headerTitle}>Notice</Text>
          <View style={{ width: 60 }} />
        </View>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <Text style={{ fontSize: 60, marginBottom: 20 }}>🔒</Text>
          <Text style={{ fontSize: 20, fontWeight: '900', color: '#1E293B', marginBottom: 12, textAlign: 'center' }}>Publishing Feature Locked</Text>
          <Text style={{ fontSize: 13, color: '#64748B', textAlign: 'center', marginBottom: 30, lineHeight: 22, paddingHorizontal: 15 }}>
            To maintain market quality, you must complete filling out your <Text style={{ fontWeight: 'bold', color: '#1E1E1E' }}>Service Area</Text>, <Text style={{ fontWeight: 'bold', color: '#1E1E1E' }}>About (Bio)</Text>, and <Text style={{ fontWeight: 'bold', color: '#1E1E1E' }}>Skills and Expertise</Text> before posting live services.
          </Text>
          <TouchableOpacity style={{ backgroundColor: '#FDCB02', paddingVertical: 16, paddingHorizontal: 30, borderRadius: 12 }} onPress={() => router.push('/become-seller')}>
            <Text style={{ color: '#1E1E1E', fontSize: 14, fontWeight: '900' }}>Complete Profile Requirements 👉</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topNav}>
        <TouchableOpacity onPress={handleForceBack} style={styles.backBtn}><Text style={styles.backTxt}>← Back</Text></TouchableOpacity>
        <Text style={styles.headerTitle}>Create Service</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {feedback && (
          <View
            style={{
              backgroundColor: feedback.type === 'success' ? '#ECFDF5' : '#FFF1F2',
              borderColor: feedback.type === 'success' ? '#10B981' : '#F43F5E',
              borderWidth: 1,
              borderRadius: 10,
              padding: 14,
              marginBottom: 16,
            }}
          >
            <Text
              style={{
                color: feedback.type === 'success' ? '#065F46' : '#BE123C',
                fontSize: 13,
                fontWeight: '700',
                lineHeight: 19,
              }}
            >
              {feedback.text}
            </Text>
            {limitReachedUpgrade && (
              <TouchableOpacity
                style={{ backgroundColor: '#FDCB02', paddingVertical: 10, borderRadius: 8, alignItems: 'center', marginTop: 10 }}
                onPress={() => router.push('/upgrade-pro')}
              >
                <Text style={{ color: '#1E1E1E', fontSize: 12, fontWeight: '900' }}>👑 Upgrade to Pro Plan Now 👉</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <Text style={styles.header}>Create New Service ⚡️</Text>

        <Text style={styles.label}>Image Gallery ({images.length}/3)</Text>
        <View style={styles.galleryContainer}>
          {images.map((uri, i) => (
            <View key={i} style={styles.imageBox}>
              <Image source={{ uri }} style={styles.imagePreview} />
              <TouchableOpacity style={styles.removeBtn} onPress={() => removeImage(i)}><Text style={{ color: '#fff', fontSize: 10 }}>✕</Text></TouchableOpacity>
            </View>
          ))}
          {images.length < 3 && (<TouchableOpacity style={styles.addImgBtn} onPress={pickImage}><Text style={{ fontSize: 24, color: '#94A3B8' }}>+</Text></TouchableOpacity>)}
        </View>

        <Text style={styles.label}>Video ({video ? 1 : 0}/1)</Text>
        <Text style={styles.helperText}>Please choose a video shorter than 35 seconds and smaller than 25MB.</Text>
        <View style={styles.galleryContainer}>
          {video && (
            <View style={styles.imageBox}>
              <View style={[styles.imagePreview, { backgroundColor: '#1E293B', justifyContent: 'center', alignItems: 'center' }]}>
                <Text style={{ color: '#FFF', fontSize: 24 }}>🎬</Text>
              </View>
              <TouchableOpacity style={styles.removeBtn} onPress={removeVideo}><Text style={{ color: '#fff', fontSize: 10 }}>✕</Text></TouchableOpacity>
            </View>
          )}
          {!video && (<TouchableOpacity style={styles.addImgBtn} onPress={pickVideo}><Text style={{ fontSize: 24, color: '#94A3B8' }}>+</Text></TouchableOpacity>)}
        </View>

        <Text style={styles.label}>Documents ({documents.length}/2)</Text>
        <Text style={styles.helperText}>Show some of the best work or certifications you have. Please paste valid PDF links.</Text>
        {documents.map((doc, i) => (
          <View key={i} style={styles.customBox}>
            <View style={styles.boxHeader}>
              <Text style={styles.boxTitle}>Document {i + 1}</Text>
              <TouchableOpacity onPress={() => removeDocument(i)}><Text style={styles.removeText}>✕</Text></TouchableOpacity>
            </View>
            <TextInput style={styles.miniInput} placeholder="Paste PDF URL here..." placeholderTextColor="#94A3B8" value={doc} onChangeText={(v) => updateDocument(i, v)} />
          </View>
        ))}
        {documents.length < 2 && (
          <TouchableOpacity style={styles.addBtn} onPress={addDocument}>
            <Text style={styles.addBtnText}>+ Add PDF Link</Text>
          </TouchableOpacity>
        )}

        <Text style={styles.label}>Service Title <Text style={{ color: '#EF4444' }}>*</Text></Text>
        <TextInput style={styles.input} placeholderTextColor="#94A3B8" placeholder="e.g. Aircond Chemical Cleaning (Johor Bahru)..." value={title} onChangeText={setTitle} />

        <Text style={styles.label}>Category</Text>
        <View style={styles.categoryRow}>
          <View style={styles.dropdownWrapper}>
            <TouchableOpacity style={styles.dropdown} onPress={() => { setIsMajorOpen(!isMajorOpen); setIsSubOpen(false); }}>
              <Text style={styles.dropdownTxt} numberOfLines={1}>{majorCat}</Text>
              <Text style={styles.arrowIcon}>{isMajorOpen ? '▲' : '▼'}</Text>
            </TouchableOpacity>
            {isMajorOpen && (
              <ScrollView style={styles.menuScroll} nestedScrollEnabled={true}>
                {CATEGORY_DATA.map(cat => (
                  <TouchableOpacity
                    key={cat.label}
                    style={styles.menuItem}
                    onPress={() => {
                      setMajorCat(cat.label);
                      setSubCat(cat.groups[0].items[0]);
                      setIsMajorOpen(false);
                    }}
                  >
                    <Text style={[styles.menuItemTxt, majorCat === cat.label && styles.menuItemTxtActive]}>{cat.label}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>

          <View style={styles.dropdownWrapper}>
            <TouchableOpacity style={styles.dropdown} onPress={() => { setIsSubOpen(!isSubOpen); setIsMajorOpen(false); }}>
              <Text style={styles.dropdownTxt} numberOfLines={1}>{subCat}</Text>
              <Text style={styles.arrowIcon}>{isSubOpen ? '▲' : '▼'}</Text>
            </TouchableOpacity>
            {isSubOpen && (
              <ScrollView style={styles.menuScroll} nestedScrollEnabled={true}>
                {activeMajorObj.groups.map((group, gIdx) => (
                  <View key={gIdx}>
                    <View style={styles.midCategoryHeader}><Text style={styles.midCategoryTxt}>{group.title}</Text></View>
                    {group.items.map(item => (
                      <TouchableOpacity key={item} style={styles.subMenuItem} onPress={() => { setSubCat(item); setIsSubOpen(false); }}>
                        <Text style={[styles.menuItemTxt, subCat === item && styles.menuItemTxtActive]}>{item}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>

        <Text style={styles.label}>Description & Service Coverage Area</Text>
        <TextInput style={[styles.input, { height: 80 }]} placeholderTextColor="#94A3B8" placeholder="Describe what is included, coverage area (e.g. Skudai, Mount Austin, JB), and service process..." value={desc} onChangeText={setDesc} multiline textAlignVertical="top" />

        <View style={styles.packageToggleRow}>
          <Text style={styles.label}>Offer 3 Packages (Lite, Plus, Pro)</Text>
          <Switch value={isThreePackages} onValueChange={setIsThreePackages} trackColor={{ false: '#E2E8F0', true: '#FDCB02' }} thumbColor={'#1E1E1E'} />
        </View>

        <View style={styles.row}>
          <View style={styles.pkgCol}>
            <Text style={styles.pkgTitle}>Lite <Text style={{ color: '#EF4444' }}>*</Text></Text>
            <TextInput style={styles.pInput} placeholder="Price (MYR)" placeholderTextColor="#94A3B8" value={pLite} onChangeText={setPLite} keyboardType="numeric" />
            <TextInput style={styles.descInput} placeholder="Lite includes..." placeholderTextColor="#94A3B8" value={descLite} onChangeText={setDescLite} multiline textAlignVertical="top" />
          </View>

          {isThreePackages && (
            <>
              <View style={styles.pkgCol}>
                <Text style={styles.pkgTitle}>Plus</Text>
                <TextInput style={styles.pInput} placeholder="Price (MYR)" placeholderTextColor="#94A3B8" value={pPlus} onChangeText={setPPlus} keyboardType="numeric" />
                <TextInput style={styles.descInput} placeholder="Plus includes..." placeholderTextColor="#94A3B8" value={descPlus} onChangeText={setDescPlus} multiline textAlignVertical="top" />
              </View>
              <View style={styles.pkgCol}>
                <Text style={styles.pkgTitle}>Pro</Text>
                <TextInput style={styles.pInput} placeholder="Price (MYR)" placeholderTextColor="#94A3B8" value={pPro} onChangeText={setPPro} keyboardType="numeric" />
                <TextInput style={styles.descInput} placeholder="Pro includes..." placeholderTextColor="#94A3B8" value={descPro} onChangeText={setDescPro} multiline textAlignVertical="top" />
              </View>
            </>
          )}
        </View>

        <View style={styles.row}>
          <View style={{ flex: 1, marginRight: 10 }}><Text style={styles.label}>Delivery / Completion (Days)</Text><TextInput style={styles.input} placeholder="e.g. 1" placeholderTextColor="#94A3B8" value={delivery} onChangeText={setDelivery} keyboardType="numeric" /></View>
          <View style={{ flex: 1 }}><Text style={styles.label}>Revisions / Warranty Visits</Text><TextInput style={styles.input} placeholder="e.g. 1" placeholderTextColor="#94A3B8" value={revisions} onChangeText={setRevisions} keyboardType="numeric" /></View>
        </View>

        <Text style={[styles.label, { marginTop: 25 }]}>Add Extra Services (Up-sells)</Text>
        <Text style={styles.helperText}>Offer add-ons to increase your order value. Buyers can select these during checkout.</Text>
        {extraServices.map((ex, i) => (
          <View key={i} style={styles.customBox}>
            <View style={styles.boxHeader}><Text style={styles.boxTitle}>Extra {i + 1}</Text>{extraServices.length > 1 && <TouchableOpacity onPress={() => removeExtraService(i)}><Text style={styles.removeText}>✕</Text></TouchableOpacity>}</View>
            <TextInput style={styles.miniInput} placeholder="Add-on Title" placeholderTextColor="#94A3B8" value={ex.title} onChangeText={(v) => updateExtraService(i, 'title', v)} />
            <TextInput style={styles.miniInput} placeholder="Short Description..." placeholderTextColor="#94A3B8" value={ex.description} onChangeText={(v) => updateExtraService(i, 'description', v)} />
            <TextInput style={[styles.miniInput, { fontWeight: 'bold', color: '#1E1E1E' }]} placeholder="Price (MYR)" placeholderTextColor="#94A3B8" value={ex.price} onChangeText={(v) => updateExtraService(i, 'price', v)} keyboardType="numeric" />
          </View>
        ))}
        <TouchableOpacity style={styles.addBtn} onPress={addExtraService}><Text style={styles.addBtnText}>+ Add Extra Service</Text></TouchableOpacity>

        <Text style={[styles.label, { marginTop: 25 }]}>Requirements</Text>
        <Text style={styles.helperText}>Add questions to help buyers provide you with details (e.g. location, unit model, project brief) before starting.</Text>
        {customFields.map((f, i) => (
          <View key={i} style={styles.customBox}>
            <View style={styles.boxHeader}><Text style={styles.boxTitle}>Item {i + 1}</Text>{customFields.length > 1 && <TouchableOpacity onPress={() => removeCustomField(i)}><Text style={styles.removeText}>✕</Text></TouchableOpacity>}</View>
            <TextInput style={styles.miniInput} placeholder="Question / Field Title" placeholderTextColor="#94A3B8" value={f.label} onChangeText={(v) => updateCustomField(i, 'label', v)} />
            <TextInput style={styles.miniInput} placeholder="Instructions for buyer" placeholderTextColor="#94A3B8" value={f.detail} onChangeText={(v) => updateCustomField(i, 'detail', v)} />
          </View>
        ))}
        <TouchableOpacity style={styles.addBtn} onPress={addCustomField}><Text style={styles.addBtnText}>+ Add Field</Text></TouchableOpacity>

        <Text style={[styles.label, { marginTop: 25 }]}>FAQ</Text>
        <Text style={styles.helperText}>Add Questions & Answers for Your Buyers.</Text>
        {faqs.map((faq, index) => (
          <View key={index} style={styles.customBox}>
            <View style={styles.boxHeader}><Text style={styles.boxTitle}>Question {index + 1}</Text>{faqs.length > 1 && <TouchableOpacity onPress={() => removeFaq(index)}><Text style={styles.removeText}>✕</Text></TouchableOpacity>}</View>
            <TextInput style={styles.miniInput} placeholder="Question..." placeholderTextColor="#94A3B8" value={faq.question} onChangeText={(t) => updateFaq(index, 'question', t)} />
            <TextInput style={[styles.miniInput, { height: 60, textAlignVertical: 'top' }]} placeholder="Answer..." placeholderTextColor="#94A3B8" value={faq.answer} onChangeText={(t) => updateFaq(index, 'answer', t)} multiline />
          </View>
        ))}
        <TouchableOpacity style={styles.addBtn} onPress={addFaq}><Text style={styles.addBtnText}>+ Add FAQ</Text></TouchableOpacity>

        <TouchableOpacity style={styles.mainBtn} onPress={publishService} disabled={loading}>
          {loading ? <ActivityIndicator color="#1E1E1E" /> : <Text style={styles.mainBtnText}>Submit for Review ⚡️</Text>}
        </TouchableOpacity>

        {/* 🎯 物理硬占位，防止底部导航栏遮挡提交按钮 */}
        <View style={{ height: 150, width: '100%' }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  topNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 15, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#E2E8F0' },
  backBtn: { paddingVertical: 4 },
  backTxt: { fontSize: 15, fontWeight: '700', color: '#64748B' },
  headerTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
  scroll: { padding: 20 },
  header: { fontSize: 24, fontWeight: '900', marginBottom: 10, color: '#1E1E1E' },
  label: { fontSize: 14, fontWeight: '800', color: '#1E293B', marginTop: 15, marginBottom: 2 },
  helperText: { fontSize: 11, color: '#94A3B8', marginBottom: 10 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, padding: 12, fontSize: 14, color: '#334155' },
  categoryRow: { flexDirection: 'row', gap: 10 },
  dropdownWrapper: { flex: 1 },
  dropdown: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dropdownTxt: { fontSize: 12, color: '#334155', flex: 1, fontWeight: '600' },
  arrowIcon: { fontSize: 10, color: '#94A3B8', marginLeft: 4 },
  menuScroll: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', marginTop: 4, borderRadius: 8, maxHeight: 220 },
  menuItem: { padding: 14, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  midCategoryHeader: { backgroundColor: '#F8FAFC', paddingHorizontal: 14, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  midCategoryTxt: { fontSize: 11, fontWeight: '900', color: '#475569', textTransform: 'uppercase', letterSpacing: 0.5 },
  subMenuItem: { paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9', paddingLeft: 24 },
  menuItemTxt: { fontSize: 12, color: '#64748B', fontWeight: '500' },
  menuItemTxtActive: { color: '#1E1E1E', fontWeight: '900', backgroundColor: '#FEF9C3', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  row: { flexDirection: 'row', gap: 10 },
  pkgCol: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, padding: 8 },
  pkgTitle: { textAlign: 'center', fontSize: 12, fontWeight: 'bold', color: '#64748B', marginBottom: 5 },
  pInput: { borderBottomWidth: 1, borderColor: '#E2E8F0', textAlign: 'center', padding: 8, fontSize: 14, fontWeight: 'bold', color: '#111' },
  descInput: { height: 60, textAlignVertical: 'top', padding: 8, fontSize: 11, color: '#64748B' },
  customBox: { backgroundColor: '#fff', padding: 15, borderRadius: 8, marginBottom: 10, borderWidth: 1, borderColor: '#E2E8F0' },
  boxHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  boxTitle: { fontWeight: 'bold', color: '#111' },
  removeText: { color: '#E11D48', fontSize: 12, fontWeight: 'bold' },
  miniInput: { borderBottomWidth: 1, borderBottomColor: '#F1F5F9', padding: 8, fontSize: 13, color: '#111', marginBottom: 5 },
  addBtn: { padding: 12, alignItems: 'center', backgroundColor: '#F1F5F9', borderRadius: 8, marginTop: 5, borderWidth: 1, borderColor: '#E2E8F0', borderStyle: 'dashed' },
  addBtnText: { fontWeight: 'bold', color: '#64748B' },
  mainBtn: { backgroundColor: '#FDCB02', padding: 18, borderRadius: 10, alignItems: 'center', marginTop: 30 },
  mainBtnText: { fontWeight: '900', fontSize: 16, color: '#1E1E1E' },
  galleryContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 10 },
  imageBox: { width: 70, height: 70, borderRadius: 8, overflow: 'hidden', position: 'relative' },
  imagePreview: { width: '100%', height: '100%' },
  removeBtn: { position: 'absolute', top: 2, right: 2, backgroundColor: 'rgba(0,0,0,0.5)', width: 16, height: 16, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  addImgBtn: { width: 70, height: 70, borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1', borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center' },
  packageToggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }
});