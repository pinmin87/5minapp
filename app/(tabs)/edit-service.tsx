// app/(tabs)/edit-service.tsx (15大本地全服务分类 + Carsome 黄统一版)
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Keyboard, SafeAreaView, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../../lib/supabase';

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

export default function EditServiceScreen() {
  const { id } = useLocalSearchParams();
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
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const fetchServiceData = async () => {
      const { data } = await supabase.from('services').select('*').eq('id', id).single();
      if (data) {
        setTitle(data.title || '');
        setDesc(data.description || '');

        if (data.category_name && data.category_name.includes(' / ')) {
          const parts = data.category_name.split(' / ');
          setMajorCat(parts[0].trim());
          setSubCat(parts[1].trim());
        }

        setPLite(data.price_lite?.toString() || '');
        setPPlus(data.price_plus?.toString() || '');
        setPPro(data.price_pro?.toString() || '');
        setDescLite(data.desc_lite || '');
        setDescPlus(data.desc_plus || '');
        setDescPro(data.desc_pro || '');

        if (data.price_plus > 0 || data.price_pro > 0) {
          setIsThreePackages(true);
        }

        setDelivery(data.delivery_days?.toString() || '');
        setRevisions(data.revisions?.toString() || '');

        setVideo(data.video_url || null);
        try {
          const parsedDocs = Array.isArray(data.document_urls) ? data.document_urls : JSON.parse(data.document_urls || '[]');
          setDocuments(parsedDocs.length > 0 ? parsedDocs : []);
        } catch {
          setDocuments([]);
        }

        try {
          const parsedExtras = Array.isArray(data.extra_services) ? data.extra_services : JSON.parse(data.extra_services || '[]');
          setExtraServices(parsedExtras.length > 0 ? parsedExtras.map((ex: any) => ({ ...ex, price: String(ex.price) })) : [{ title: '', description: '', price: '' }]);
        } catch {
          setExtraServices([{ title: '', description: '', price: '' }]);
        }

        try {
          setCustomFields(Array.isArray(data.custom_extras) ? data.custom_extras : JSON.parse(data.custom_extras) || [{ label: '', detail: '' }]);
        } catch {
          setCustomFields([{ label: '', detail: '' }]);
        }
        try {
          setFaqs(Array.isArray(data.faqs) ? data.faqs : JSON.parse(data.faqs) || [{ question: '', answer: '' }]);
        } catch {
          setFaqs([{ question: '', answer: '' }]);
        }
        try {
          setImages(Array.isArray(data.image_urls) ? data.image_urls : JSON.parse(data.image_urls) || []);
        } catch {
          setImages([]);
        }
      }
      setLoading(false);
    };
    fetchServiceData();
  }, [id]);

  const pickImage = async () => {
    if (images.length >= 3) return Alert.alert('Limit Reached', 'Up to 3 images.');
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [16, 9], quality: 0.3, base64: true });
    if (!result.canceled) {
      if (result.assets[0].base64) setImages([...images, `data:image/jpeg;base64,${result.assets[0].base64}`]);
      else setImages([...images, result.assets[0].uri]);
    }
  };
  const removeImage = (index: number) => setImages(images.filter((_, i) => i !== index));

  const pickVideo = async () => {
    if (video) return Alert.alert('Limit Reached', 'Only 1 video is allowed.');
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Videos, allowsEditing: true, quality: 0.5 });
    if (!result.canceled) {
      setVideo(result.assets[0].uri);
    }
  };
  const removeVideo = () => setVideo(null);

  const addDocument = () => {
    if (documents.length >= 2) return Alert.alert('Limit Reached', 'Up to 2 documents.');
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

  const handleUpdate = async () => {
    Keyboard.dismiss();
    const parsedLite = parseFloat(pLite) || 0;
    if (!title || parsedLite <= 0) return Alert.alert('Error', 'Please fill in Title and Lite Price');

    setUpdating(true);
    try {
      const validExtras = extraServices
        .filter(ex => ex.title.trim() && ex.price.trim())
        .map(ex => ({ title: ex.title.trim(), description: ex.description.trim(), price: parseFloat(ex.price) || 0 }));

      const finalPlusPrice = isThreePackages ? (parseFloat(pPlus) || 0) : 0;
      const finalProPrice = isThreePackages ? (parseFloat(pPro) || 0) : 0;
      const finalPlusDesc = isThreePackages ? descPlus : '';
      const finalProDesc = isThreePackages ? descPro : '';

      const { error } = await supabase.from('services').update({
        title,
        description: desc,
        category_name: `${majorCat} / ${subCat}`,
        price_lite: parsedLite,
        price_plus: finalPlusPrice,
        price_pro: finalProPrice,
        desc_lite: descLite,
        desc_plus: finalPlusDesc,
        desc_pro: finalProDesc,
        delivery_days: parseInt(delivery) || 3,
        revisions: parseInt(revisions) || 1,
        extra_services: validExtras,
        video_url: video,
        document_urls: documents.filter(d => d.trim() !== ''),
        custom_extras: customFields.filter(f => f.label && f.detail),
        faqs: faqs.filter(f => f.question && f.answer),
        image_urls: images,
        status: 'pending_approval'
      }).eq('id', id);

      if (error) throw error;
      Alert.alert('Modification Saved', 'Your service has been moved to Pending Approval for review.');

      router.replace('/(tabs)/two');
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleBack = () => {
    router.replace('/(tabs)/two');
  };

  const activeMajorObj = CATEGORY_DATA.find(c => c.label === majorCat) || CATEGORY_DATA[0];

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#FDCB02" /></View>;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topNav}>
        <TouchableOpacity onPress={handleBack}><Text style={styles.backText}>← Back to Menu</Text></TouchableOpacity>
        <Text style={styles.header}>Edit Service ✏️</Text>
        <View style={styles.spacer} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.warningBox}>
          <Text style={styles.warningTxt}>
            ⚠️ Note: Any changes made will automatically change your Service status to <Text style={styles.boldText}>PENDING APPROVAL</Text>.
          </Text>
        </View>

        <Text style={styles.label}>Image Gallery ({images.length}/3)</Text>
        <View style={styles.galleryContainer}>
          {images.map((uri, i) => (
            <View key={i} style={styles.imageBox}>
              <Image source={{ uri }} style={styles.imagePreview} />
              <TouchableOpacity style={styles.removeBtn} onPress={() => removeImage(i)}><Text style={styles.removeIcon}>✕</Text></TouchableOpacity>
            </View>
          ))}
          {images.length < 3 && (<TouchableOpacity style={styles.addImgBtn} onPress={pickImage}><Text style={styles.addImgIcon}>+</Text></TouchableOpacity>)}
        </View>

        <Text style={styles.label}>Video ({video ? 1 : 0}/1)</Text>
        <Text style={styles.helperText}>Please choose a video shorter than 35 seconds and smaller than 25MB.</Text>
        <View style={styles.galleryContainer}>
          {video && (
            <View style={styles.imageBox}>
              <View style={[styles.imagePreview, styles.videoPreviewBox]}>
                <Text style={styles.videoIcon}>🎬</Text>
              </View>
              <TouchableOpacity style={styles.removeBtn} onPress={removeVideo}><Text style={styles.removeIcon}>✕</Text></TouchableOpacity>
            </View>
          )}
          {!video && (<TouchableOpacity style={styles.addImgBtn} onPress={pickVideo}><Text style={styles.addImgIcon}>+</Text></TouchableOpacity>)}
        </View>

        <Text style={styles.label}>Documents ({documents.length}/2)</Text>
        <Text style={styles.helperText}>Show some of the best work you created. Please paste valid PDF links (e.g., Google Drive).</Text>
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

        <Text style={styles.label}>Service Title</Text>
        <TextInput style={styles.input} value={title} onChangeText={setTitle} />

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

        <Text style={styles.label}>Description</Text>
        <TextInput style={[styles.input, styles.textArea]} value={desc} onChangeText={setDesc} multiline textAlignVertical="top" />

        <View style={styles.packageToggleRow}>
          <Text style={styles.label}>Offer 3 Packages (Lite, Plus, Pro)</Text>
          <Switch value={isThreePackages} onValueChange={setIsThreePackages} trackColor={{ false: '#E2E8F0', true: '#FDCB02' }} thumbColor={'#1E1E1E'} />
        </View>

        <View style={styles.row}>
          <View style={styles.pkgCol}>
            <Text style={styles.pkgTitle}>Lite</Text>
            <TextInput style={styles.pInput} value={pLite} onChangeText={setPLite} keyboardType="numeric" />
            <TextInput style={styles.descInput} value={descLite} onChangeText={setDescLite} multiline textAlignVertical="top" />
          </View>

          {isThreePackages && (
            <>
              <View style={styles.pkgCol}>
                <Text style={styles.pkgTitle}>Plus</Text>
                <TextInput style={styles.pInput} value={pPlus} onChangeText={setPPlus} keyboardType="numeric" />
                <TextInput style={styles.descInput} value={descPlus} onChangeText={setDescPlus} multiline textAlignVertical="top" />
              </View>
              <View style={styles.pkgCol}>
                <Text style={styles.pkgTitle}>Pro</Text>
                <TextInput style={styles.pInput} value={pPro} onChangeText={setPPro} keyboardType="numeric" />
                <TextInput style={styles.descInput} value={descPro} onChangeText={setDescPro} multiline textAlignVertical="top" />
              </View>
            </>
          )}
        </View>

        <View style={styles.row}>
          <View style={styles.flexHalf}><Text style={styles.label}>Delivery (Days)</Text><TextInput style={styles.input} value={delivery} onChangeText={setDelivery} keyboardType="numeric" /></View>
          <View style={styles.flexFull}><Text style={styles.label}>Revisions</Text><TextInput style={styles.input} value={revisions} onChangeText={setRevisions} keyboardType="numeric" /></View>
        </View>

        <Text style={styles.marginTopLabel}>Add Extra Services (Up-sells)</Text>
        {extraServices.map((ex, i) => (
          <View key={i} style={styles.customBox}>
            <View style={styles.boxHeader}><Text style={styles.boxTitle}>Extra {i + 1}</Text>{extraServices.length > 1 && <TouchableOpacity onPress={() => removeExtraService(i)}><Text style={styles.removeText}>✕</Text></TouchableOpacity>}</View>
            <TextInput style={styles.miniInput} placeholder="Add-on Title" placeholderTextColor="#94A3B8" value={ex.title} onChangeText={(v) => updateExtraService(i, 'title', v)} />
            <TextInput style={styles.miniInput} placeholder="Short Description..." placeholderTextColor="#94A3B8" value={ex.description} onChangeText={(v) => updateExtraService(i, 'description', v)} />
            <TextInput style={styles.priceInput} placeholder="Price ($)" placeholderTextColor="#94A3B8" value={ex.price} onChangeText={(v) => updateExtraService(i, 'price', v)} keyboardType="numeric" />
          </View>
        ))}
        <TouchableOpacity style={styles.addBtn} onPress={addExtraService}><Text style={styles.addBtnText}>+ Add Extra Service</Text></TouchableOpacity>

        <Text style={styles.marginTopLabel}>Requirements</Text>
        <Text style={styles.helperText}>Add questions to help buyers provide you with exactly what you need to start working on their order.</Text>
        {customFields.map((f, i) => (
          <View key={i} style={styles.customBox}>
            <View style={styles.boxHeader}><Text style={styles.boxTitle}>Item {i + 1}</Text>{customFields.length > 1 && <TouchableOpacity onPress={() => removeCustomField(i)}><Text style={styles.removeText}>✕</Text></TouchableOpacity>}</View>
            <TextInput style={styles.miniInput} value={f.label} onChangeText={(v) => updateCustomField(i, 'label', v)} />
            <TextInput style={styles.miniInput} value={f.detail} onChangeText={(v) => updateCustomField(i, 'detail', v)} />
          </View>
        ))}
        <TouchableOpacity style={styles.addBtn} onPress={addCustomField}><Text style={styles.addBtnText}>+ Add Field</Text></TouchableOpacity>

        <Text style={styles.marginTopLabel}>FAQ</Text>
        <Text style={styles.helperText}>Add Questions & Answers for Your Buyers.</Text>
        {faqs.map((faq, index) => (
          <View key={index} style={styles.customBox}>
            <View style={styles.boxHeader}><Text style={styles.boxTitle}>Question {index + 1}</Text>{faqs.length > 1 && <TouchableOpacity onPress={() => removeFaq(index)}><Text style={styles.removeText}>✕</Text></TouchableOpacity>}</View>
            <TextInput style={styles.miniInput} value={faq.question} onChangeText={(t) => updateFaq(index, 'question', t)} />
            <TextInput style={styles.faqAnswerInput} value={faq.answer} onChangeText={(t) => updateFaq(index, 'answer', t)} multiline />
          </View>
        ))}
        <TouchableOpacity style={styles.addBtn} onPress={addFaq}><Text style={styles.addBtnText}>+ Add FAQ</Text></TouchableOpacity>

        <TouchableOpacity style={styles.mainBtn} onPress={handleUpdate} disabled={updating}>{updating ? <ActivityIndicator color="#1E1E1E" /> : <Text style={styles.mainBtnText}>Save & Submit for Review 🔄</Text>}</TouchableOpacity>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  topNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#E2E8F0' },
  backText: { fontSize: 16, fontWeight: 'bold', color: '#1E1E1E' },
  spacer: { width: 100 },
  scroll: { padding: 20 },
  header: { fontSize: 18, fontWeight: '900', color: '#1E1E1E' },
  warningBox: { backgroundColor: '#FEFCE8', padding: 14, borderRadius: 8, borderWidth: 1, borderColor: '#FDCB02', marginBottom: 20 },
  warningTxt: { fontSize: 13, color: '#854D0E', lineHeight: 20 },
  boldText: { fontWeight: '900' },
  label: { fontSize: 14, fontWeight: '800', color: '#1E293B', marginTop: 15, marginBottom: 2 },
  marginTopLabel: { fontSize: 14, fontWeight: '800', color: '#1E293B', marginTop: 25, marginBottom: 2 },
  helperText: { fontSize: 11, color: '#94A3B8', marginBottom: 10 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, padding: 12, fontSize: 14, color: '#111' },
  textArea: { height: 80 },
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
  priceInput: { borderBottomWidth: 1, borderBottomColor: '#F1F5F9', padding: 8, fontSize: 13, fontWeight: 'bold', color: '#1E1E1E', marginBottom: 5 },
  faqAnswerInput: { borderBottomWidth: 1, borderBottomColor: '#F1F5F9', padding: 8, fontSize: 13, color: '#111', marginBottom: 5, height: 60, textAlignVertical: 'top' },
  addBtn: { padding: 12, alignItems: 'center', backgroundColor: '#F1F5F9', borderRadius: 8, marginTop: 5, borderWidth: 1, borderColor: '#E2E8F0', borderStyle: 'dashed' },
  addBtnText: { fontWeight: 'bold', color: '#64748B' },
  mainBtn: { backgroundColor: '#FDCB02', padding: 18, borderRadius: 10, alignItems: 'center', marginTop: 30 },
  mainBtnText: { fontWeight: '900', fontSize: 16, color: '#1E1E1E' },
  galleryContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 10 },
  imageBox: { width: 70, height: 70, borderRadius: 8, overflow: 'hidden', position: 'relative' },
  imagePreview: { width: '100%', height: '100%' },
  videoPreviewBox: { backgroundColor: '#1E293B', justifyContent: 'center', alignItems: 'center' },
  videoIcon: { color: '#FFF', fontSize: 24 },
  removeBtn: { position: 'absolute', top: 2, right: 2, backgroundColor: 'rgba(0,0,0,0.5)', width: 16, height: 16, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  removeIcon: { color: '#fff', fontSize: 10 },
  addImgBtn: { width: 70, height: 70, borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1', borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center' },
  addImgIcon: { fontSize: 24, color: '#94A3B8' },
  packageToggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  flexHalf: { flex: 1, marginRight: 10 },
  flexFull: { flex: 1 },
  bottomSpacer: { height: 150, width: '100%' }
});