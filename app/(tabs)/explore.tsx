// app/(tabs)/explore.tsx (终极物理防遮挡版：底部硬占位 150px)
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Keyboard, SafeAreaView, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../../lib/supabase';

// 🎯 13个顶级大厂分类全家桶字典
const CATEGORY_DATA = [
  {
    label: 'Graphics & Design',
    groups: [
      { title: 'Logo & Brand Identity', items: ['Logo Design', 'Brand Style Guides', 'Business Cards & Stationery', 'Fonts & Typography', 'Art Direction NEW'] },
      { title: 'Art & Illustration', items: ['Illustration', 'AI Artists', 'AI Avatar Design NEW', 'Portraits & Caricatures', 'Comic Illustration NEW', 'Cartoon Illustration', 'Storyboards', 'Album Cover Design', 'Pattern Design', 'Tattoo Design'] },
      { title: 'Miscellaneous', items: ['Design Consultation', 'Web & App Design', 'Website Design', 'App Design', 'UX Design', 'Landing Page Design', 'Icon Design'] },
      { title: 'Product & Gaming', items: ['Industrial & Product Design', 'Character Modeling', 'Game Art', 'Graphics for Streamers'] },
      { title: 'Print Design', items: ['Brochure Design', 'Flyer Design', 'Packaging & Label Design', 'Poster Design', 'Catalog Design', 'Menu Design'] },
      { title: 'Books & eBooks', items: ['Book Design', 'Book Covers', 'Book Layout Design & Typesetting', "Children's Book Illustration", 'Comic Book Illustration NEW'] },
      { title: 'Visual Design', items: ['Image Editing', 'AI Image Editing NEW', 'Presentation Design', 'Resume Design', 'Virtual Backgrounds', 'Infographic Design', 'Vector Tracing'] },
      { title: 'Marketing Design', items: ['Social Media Design', 'Email Design', 'Web Banners', 'Signage Design'] },
      { title: 'Architecture & Building Design', items: ['Architecture & Interior Design', 'Landscape Design', 'Building Engineering', 'Lighting Design'] },
      { title: 'Fashion & Merchandise', items: ['T-Shirts & Merchandise', 'Fashion Design', 'Jewelry Design'] },
      { title: '3D Design', items: ['3D Architecture', '3D Industrial Design', '3D Fashion & Garment', '3D Printing Characters', '3D Landscape', '3D Game Art', '3D Jewelry Design'] }
    ]
  },
  {
    label: 'Programming & Tech',
    groups: [
      { title: 'Website Development', items: ['Business Websites', 'E-Commerce Development', 'Custom Websites', 'Landing Pages', 'Dropshipping Websites'] },
      { title: 'Website Platforms', items: ['WordPress', 'Shopify', 'Wix', 'Webflow', 'Bubble'] },
      { title: 'Website Maintenance', items: ['Website Customization', 'Bug Fixes', 'Backup & Migration', 'Speed Optimization'] },
      { title: 'AI Development', items: ['AI Websites & Software NEW', 'AI Mobile Apps NEW', 'AI Integrations', 'AI Agents', 'AI Technology Consulting NEW'] },
      { title: 'Vibe Coding', items: ['Development & MVP NEW', 'Troubleshooting & Improvements NEW', 'Deployments & DevOps NEW'] },
      { title: 'Mobile App Development', items: ['Cross-platform Development', 'Android App Development', 'iOS App Development', 'Mobile App Maintenance'] },
      { title: 'Chatbot Development', items: ['AI Chatbot', 'Rules Based Chatbot'] },
      { title: 'Game Development', items: ['Unreal Engine', 'Unity Developers', 'Roblox', 'Fivem'] },
      { title: 'Cloud & Cybersecurity', items: ['Cloud Computing', 'DevOps Engineering', 'Cybersecurity'] },
      { title: 'Software Development', items: ['Full Stack Web Apps', 'Automations & Agents', 'APIs & Integrations', 'Databases', 'QA & Review', 'User Testing'] },
      { title: 'Blockchain & Cryptocurrency', items: ['Decentralized Apps (dApps)', 'Cryptocurrencies & Tokens'] },
      { title: 'Miscellaneous', items: ['Electronics Engineering', 'Support & IT', 'Machine Learning', 'Data Tagging & Annotation', 'Convert Files'] }
    ]
  },
  {
    label: 'Digital Marketing',
    groups: [
      { title: 'Search', items: ['Search Engine Optimization (SEO)', 'Generative Engine Optimization (GEO) NEW', 'Search Engine Marketing (SEM)', 'Local SEO', 'E-Commerce SEO', 'Video SEO'] },
      { title: 'Social', items: ['Social Media Marketing', 'Paid Social Media', 'Social Commerce', 'Influencer Marketing', 'Online Communities'] },
      { title: 'Channel Specific', items: ['TikTok Shop', 'Facebook Ads Campaign', 'Instagram Marketing', 'YouTube Promotion', 'Google SEM', 'Shopify Marketing'] },
      { title: 'Methods & Techniques', items: ['Video Marketing', 'E-Commerce Marketing', 'Email Marketing', 'Email Automations', 'Marketing Automation', 'Guest Posting', 'Affiliate Marketing', 'Display Advertising', 'Public Relations', 'Crowdfunding', 'Text Message Marketing'] },
      { title: 'Scale Your Marketing With AI', items: ['AI Marketing Prompt Strategy', 'Brand Personality Design', 'Email Marketing Personalization', 'AI-Powered Campaign Management', 'AI-Powered Ad Bidding & Automation'] },
      { title: 'Analytics & Strategy', items: ['Marketing Strategy', 'Marketing Consultation', 'Marketing Concepts & Ideation', 'Conversion Rate Optimization (CRO)', 'Conscious Branding & Marketing', 'Web Analytics'] },
      { title: 'Industry & Purpose-Specific', items: ['Music Promotion', 'Podcast Marketing', 'Mobile App Marketing', 'Book & eBook Marketing'] }
    ]
  },
  {
    label: 'Video & Animation',
    groups: [
      { title: 'Editing & Post-Production', items: ['Video Editing', 'Visual Effects', 'Intro & Outro Videos', 'Video Repurposing', 'Video Templates Editing', 'Subtitles & Captions'] },
      { title: 'Social & Marketing Videos', items: ['Video Ads & Commercials', 'Social Media Videos', 'Music Videos', 'Slideshow Videos'] },
      { title: 'Presenter Videos', items: ['UGC Videos', 'TikTok UGC Videos', 'Instagram UGC Videos', 'Spokesperson Videos'] },
      { title: 'Motion Graphics', items: ['Logo Animation', 'Lottie & Web Animation', 'Text Animation', 'Video Art Creation'] },
      { title: 'Animation', items: ['Character Animation', 'Animated GIFs', 'Animation for Kids', 'Animation for Streamers', 'Rigging', 'NFT Animation'] },
      { title: 'Filmed Video Production', items: ['Videographers', 'Drone Videography', 'Filmed Video Production'] },
      { title: 'Explainer Videos', items: ['Animated Explainers', 'Live Action Explainers', 'Screencasting Videos', 'eLearning Video Production', 'Crowdfunding Videos'] },
      { title: 'Product Videos', items: ['3D Product Animation', 'E-Commerce Product Videos', 'Corporate Videos', 'App & Website Previews'] },
      { title: 'AI Video', items: ['AI UGC', 'AI Videography NEW', 'AI Music Videos', 'AI Video Avatars'] },
      { title: 'Miscellaneous', items: ['Virtual & Streaming Avatars', 'Article to Video', 'Game Trailers', 'Game Recordings & Guides', 'Meditation Videos', 'Real Estate Promos', 'Book Trailers', 'Video Consultation', 'Other'] }
    ]
  },
  {
    label: 'Writing & Translation',
    groups: [
      { title: 'Content Writing', items: ['Articles & Blog Posts', 'Content Strategy NEW', 'Website Content', 'Scriptwriting', 'Creative Writing', 'Podcast Writing', 'Speechwriting', 'Research & Summaries'] },
      { title: 'Editing & Critique', items: ['Proofreading & Editing', 'Academic Support NEW', 'AI Content Editing', 'Writing Advice'] },
      { title: 'Book & eBook Publishing', items: ['Book & eBook Writing', 'Book Editing', 'Developmental Editing', 'Line Editing', 'Beta Reading', 'Books & literature translation'] },
      { title: 'Career Writing', items: ['Resume Writing', 'Cover Letters', 'LinkedIn Profiles', 'Job Descriptions'] },
      { title: 'Business & Marketing Copy', items: ['Brand Voice & Tone', 'Business Names & Slogans', 'Case Studies', 'Product Descriptions', 'Ad Copy', 'Sales Copy', 'Email Copy', 'Social Media Copywriting', 'Press Releases', 'UX Writing'] },
      { title: 'Miscellaneous', items: ['eLearning Content Development', 'Technical Writing', 'Handwriting NEW'] },
      { title: 'Translation & Transcription', items: ['Translation', 'Localization NEW', 'Transcription', 'Interpretation NEW'] },
      { title: 'Industry Specific Content NEW', items: ['Business, Finance & Law', 'Health & Medical', 'Internet & Technology', 'News & Politics', 'Marketing', 'Real Estate'] }
    ]
  },
  {
    label: 'Music & Audio',
    groups: [
      { title: 'Music Production & Writing', items: ['Music Producers', 'Composers', 'Singers & Vocalists', 'Session Musicians', 'Songwriting', 'Jingles & Intros', 'Custom Songs NEW'] },
      { title: 'Voice Over & Narration', items: ['24hr Turnaround', 'Female Voice Over', 'Male Voice Over', 'French Voice Over', 'German Voice Over'] },
      { title: 'Audio Engineering & Post Production', items: ['Mixing & Mastering', 'Audio Editing', 'Vocal Tuning'] },
      { title: 'Streaming & Audio', items: ['Podcast Production', 'Audiobook Production', 'Audio Ads Production', 'Voice Synthesis & AI'] },
      { title: 'DJing', items: ['DJ Drops & Tags', 'DJ Mixing', 'Remixing'] },
      { title: 'Sound Design', items: ['Sound Design', 'Meditation Music', 'Audio Logo & Sonic Branding', 'Custom Patches & Samples', 'Audio Plugin Development'] },
      { title: 'Lessons & Transcriptions', items: ['Online Music Lessons', 'Music Transcription', 'Music & Audio Consultation'] }
    ]
  },
  {
    label: 'Business',
    groups: [
      { title: 'Business Formation & Consulting', items: ['LLC Registration', 'Business Formation & Registration NEW', 'Market Research', 'Business Plans', 'Business Consulting', 'HR Consulting', 'AI Consulting'] },
      { title: 'Operations & Management', items: ['Virtual Assistant', 'Project Management', 'Software Management', 'E-Commerce Management', 'Supply Chain Management', 'Customs & Tariff Advisory NEW', 'Event Management', 'Product Management'] },
      { title: 'Legal Services', items: ['Intellectual Property Management NEW', 'Legal Documents & Contracts', 'Legal Research', 'General Legal Advice'] },
      { title: 'Sales & Customer Care', items: ['Sales', 'Customer Experience Management (CXM) NEW', 'Lead Generation', 'GTM Engineering NEW', 'Customer Care'] },
      { title: 'Data & Business Intelligence', items: ['Data Visualization', 'Data Analytics', 'Data Scraping'] },
      { title: 'Miscellaneous', items: ['Presentations', 'Online Investigations', 'Sustainability Consulting', 'Game Concept Design', 'Other'] }
    ]
  },
  {
    label: 'Finance',
    groups: [
      { title: 'Accounting Services', items: ['Fractional CFO Services', 'Financial Reporting', 'Bookkeeping', 'Payroll Management'] },
      { title: 'Corporate Finance', items: ['Due Diligence', 'Valuation', 'Mergers & Acquisitions Advisory', 'Corporate Finance Strategy'] },
      { title: 'Tax Consulting', items: ['Tax Returns', 'Tax Identification Services', 'Tax Planning', 'Tax Compliance', 'Tax Exemptions'] },
      { title: 'Financial Planning & Analysis', items: ['Budgeting and Forecasting', 'Financial Modeling', 'Cost Analysis', 'Stock Analysis'] },
      { title: 'Personal Finance & Wealth Management', items: ['Personal Budget Management', 'Investments Advisory', 'Online Trading Lessons', 'Retirement advisory', 'Financial Coaching', 'Insurance Advisory'] },
      { title: 'Fundraising', items: ['Investors Sourcing', 'Funding Pitch Presentations', 'Fundraising Consultation'] },
      { title: 'Banking', items: ['Mortgage Advisory', 'Loan Advisory', 'Credit Score Advisory', 'Bank Account Opening'] }
    ]
  },
  {
    label: 'AI Services',
    groups: [
      { title: 'AI Mobile Development', items: ['AI Mobile Apps NEW', 'AI Websites & Software NEW', 'AI Chatbot', 'AI Integrations', 'AI Agents', 'AI Fine-Tuning', 'AI Technology Consulting NEW'] },
      { title: 'Data', items: ['Data Science & ML', 'Data Analytics', 'Data Visualization'] },
      { title: 'AI Artists', items: ['AI Avatar Design NEW', 'ComfyUI Workflow Creation', 'AI Image Editing NEW', 'Midjourney Artists', 'Stable Diffusion Artists', 'All AI Art Services'] },
      { title: 'AI for Businesses', items: ['AI Consulting', 'AI Strategy', 'AI Lessons'] },
      { title: 'AI Video', items: ['AI Music Videos', 'AI Video Avatars', 'AI UGC'] },
      { title: 'AI Audio', items: ['Voice Synthesis & AI', 'Text to Speech'] },
      { title: 'AI Content', items: ['AI Content Editing', 'Custom Writing Prompts'] }
    ]
  },
  {
    label: 'Personal Growth',
    groups: [
      { title: 'Self Improvement', items: ['Career Counseling', 'Life Coaching', 'Online Tutoring', 'Language Lessons', 'Generative AI Lessons'] },
      { title: 'Leisure & Hobbies', items: ['Astrology & Psychics', 'Arts & Crafts', 'Tabletop Games NEW', 'Puzzle & Game Creation', 'Cosplay Creation NEW', 'Traveling', 'Collectibles'] },
      { title: 'Fashion & Style', items: ['Modeling & Acting', 'Styling & Beauty', 'Trend Forecasting'] },
      { title: 'Wellness & Fitness', items: ['Fitness', 'Nutrition', 'Wellness'] },
      { title: 'Gaming', items: ['Game Coaching', 'Marvel Rivals Coaching', 'eSports Management & Strategy', 'Game Matchmaking NEW', 'Ingame Creation', 'Gameplay Experience & Feedback', 'Game Recordings & Guides'] },
      { title: 'Miscellaneous', items: ['Family & Genealogy', 'Cosmetics Formulation', 'Greeting Cards & Videos', 'Embroidery Digitizing NEW', 'Other'] }
    ]
  },
  {
    label: 'Consulting',
    groups: [
      { title: 'Business Consultants', items: ['Legal Consulting', 'Business Consulting', 'HR Consulting', 'AI Consulting', 'Business Plans', 'E-commerce Consulting'] },
      { title: 'Marketing Strategy', items: ['Marketing Strategy', 'Content Strategy', 'Social Media Strategy', 'Influencers Strategy', 'Video Marketing Consulting', 'SEM Strategy', 'PR Strategy'] },
      { title: 'Data Consulting', items: ['Data Analytics Consulting', 'Databases Consulting', 'Data Visualization Consulting'] },
      { title: 'Coaching & Advice', items: ['Career Counseling', 'Life Coaching', 'Game Coaching', 'Styling & Beauty Advice', 'Travel Advice', 'Nutrition Coaching NEW', 'Mindfulness Coaching NEW', 'Traveling'] },
      { title: 'Tech Consulting', items: ['AI Technology Consulting', 'Website Consulting', 'Mobile App Consulting', 'Game Development Consulting', 'Software Development Consulting', 'Cybersecurity Consulting'] },
      { title: 'Mentorship', items: ['Marketing Mentorship', 'Design Mentorship', 'Writing Mentorship', 'Video Mentorship', 'Music Mentorship'] }
    ]
  },
  {
    label: 'Data',
    groups: [
      { title: 'Data Science & ML', items: ['Machine Learning NEW', 'Computer Vision', 'NLP', 'Deep Learning', 'Generative Models', 'Time Series Analysis'] },
      { title: 'Data Analysis & Visualization', items: ['Data Analytics', 'Data Visualization', 'Data Tagging & Annotation', 'Dashboards'] },
      { title: 'Data Collection', items: ['Data Entry', 'Data Typing', 'Data Scraping', 'Data Formatting', 'Data Cleaning', 'Data Enrichment'] },
      { title: 'Data Processing & Management', items: ['Data Processing', 'Data Governance & Protection'] },
      { title: 'Databases & Engineering', items: ['Databases', 'Data Engineering'] }
    ]
  },
  {
    label: 'Photography',
    groups: [
      { title: 'Products & Lifestyle', items: ['Product Photographers', 'Food Photographers', 'Lifestyle & Fashion Photographers'] },
      { title: 'People & Scenes', items: ['Portrait Photographers', 'Event Photographers', 'Real Estate Photographers', 'Scenic Photographers', 'Drone Photographers'] },
      { title: 'Local Photography', items: ['All Cities'] },
      { title: 'Miscellaneous', items: ['Photography Classes', 'Photo Preset Creation', 'Other'] }
    ]
  }
];

export default function CreateServiceScreen() {
  const [isPublishUnlocked, setIsPublishUnlocked] = useState(false);
  const [isStrengthChecking, setIsStrengthChecking] = useState(true);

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

  useEffect(() => {
    async function checkProfile() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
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
    const next = [...documents]; next[index] = val; setDocuments(next);
  };
  const removeDocument = (index: number) => setDocuments(documents.filter((_, i) => i !== index));
  
  const addExtraService = () => setExtraServices([...extraServices, { title: '', description: '', price: '' }]);
  const updateExtraService = (index: number, field: 'title'|'description'|'price', val: string) => { 
    const next = [...extraServices]; next[index][field] = val; setExtraServices(next); 
  };
  const removeExtraService = (index: number) => setExtraServices(extraServices.filter((_, i) => i !== index));

  const addCustomField = () => setCustomFields([...customFields, { label: '', detail: '' }]);
  const updateCustomField = (index: number, field: 'label'|'detail', val: string) => { const next = [...customFields]; next[index][field] = val; setCustomFields(next); };
  const removeCustomField = (index: number) => setCustomFields(customFields.filter((_, i) => i !== index));
  
  const addFaq = () => setFaqs([...faqs, { question: '', answer: '' }]);
  const updateFaq = (index: number, field: 'question'|'answer', val: string) => { const next = [...faqs]; next[index][field] = val; setFaqs(next); };
  const removeFaq = (index: number) => setFaqs(faqs.filter((_, i) => i !== index));

  const publishService = async () => {
    Keyboard.dismiss();
    const parsedLite = parseFloat(pLite) || 0;
    if (!title || parsedLite <= 0) return Alert.alert('Error', 'Title and Lite Price are required.');
    
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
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
        seller_id: session?.user.id,
        title: title, 
        description: desc, 
        category_name: `${majorCat} / ${subCat}`, 
        price_lite: parsedLite, 
        price_plus: finalPlusPrice, 
        price_pro: finalProPrice,
        desc_lite: descLite, 
        desc_plus: finalPlusDesc, 
        desc_pro: finalProDesc,
        delivery_days: parseInt(delivery) || 3, revisions: parseInt(revisions) || 1,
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
      Alert.alert('Submitted!', 'Your service has been created and is now Pending Approval.');
      router.replace('/(tabs)/two');
    } catch (e: any) { Alert.alert('Error', e.message); } finally { setLoading(false); }
  };

  const handleForceBack = () => router.replace('/(tabs)/two');

  if (isStrengthChecking) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#FFD100" />
      </SafeAreaView>
    );
  }

  if (!isStrengthChecking && !isPublishUnlocked) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.topNav}>
          <TouchableOpacity onPress={handleForceBack} style={styles.backBtn}><Text style={styles.backTxt}>← Back</Text></TouchableOpacity>
          <Text style={styles.headerTitle}>Notice</Text>
          <View style={{width: 60}} />
        </View>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <Text style={{ fontSize: 60, marginBottom: 20 }}>🔒</Text>
          <Text style={{ fontSize: 20, fontWeight: '900', color: '#1E293B', marginBottom: 12, textAlign: 'center' }}>Publishing Feature Locked</Text>
          <Text style={{ fontSize: 13, color: '#94A3B8', textAlign: 'center', marginBottom: 30, lineHeight: 22, paddingHorizontal: 15 }}>To maintain market quality, you must complete filling out your <Text style={{fontWeight:'bold', color:'#111'}}>Country</Text>, <Text style={{fontWeight:'bold', color:'#111'}}>About (Bio)</Text>, and <Text style={{fontWeight:'bold', color:'#111'}}>Skills and Expertise</Text> before posting live gigs.</Text>
          <TouchableOpacity style={{ backgroundColor: '#111', paddingVertical: 16, paddingHorizontal: 30, borderRadius: 12 }} onPress={() => router.push('/become-seller')}>
            <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '800' }}>Complete Profile Requirements 👉</Text>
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
        <View style={{width: 60}} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.header}>Create New Service 🚀</Text>

        <Text style={styles.label}>Image Gallery ({images.length}/3)</Text>
        <View style={styles.galleryContainer}>
          {images.map((uri, i) => (
             <View key={i} style={styles.imageBox}>
               <Image source={{ uri }} style={styles.imagePreview} />
               <TouchableOpacity style={styles.removeBtn} onPress={() => removeImage(i)}><Text style={{color:'#fff', fontSize:10}}>✕</Text></TouchableOpacity>
             </View>
          ))}
          {images.length < 3 && (<TouchableOpacity style={styles.addImgBtn} onPress={pickImage}><Text style={{fontSize:24, color:'#94A3B8'}}>+</Text></TouchableOpacity>)}
        </View>

        <Text style={styles.label}>Video ({video ? 1 : 0}/1)</Text>
        <Text style={styles.helperText}>Please choose a video shorter than 35 seconds and smaller than 25MB.</Text>
        <View style={styles.galleryContainer}>
          {video && (
            <View style={styles.imageBox}>
              <View style={[styles.imagePreview, { backgroundColor: '#1E293B', justifyContent: 'center', alignItems: 'center' }]}>
                <Text style={{ color: '#FFF', fontSize: 24 }}>🎬</Text>
              </View>
              <TouchableOpacity style={styles.removeBtn} onPress={removeVideo}><Text style={{color:'#fff', fontSize:10}}>✕</Text></TouchableOpacity>
            </View>
          )}
          {!video && (<TouchableOpacity style={styles.addImgBtn} onPress={pickVideo}><Text style={{fontSize:24, color:'#94A3B8'}}>+</Text></TouchableOpacity>)}
        </View>

        <Text style={styles.label}>Documents ({documents.length}/2)</Text>
        <Text style={styles.helperText}>Show some of the best work you created. Please paste valid PDF links (e.g., Google Drive).</Text>
        {documents.map((doc, i) => (
          <View key={i} style={styles.customBox}>
            <View style={styles.boxHeader}>
              <Text style={styles.boxTitle}>Document {i+1}</Text>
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
        <TextInput style={styles.input} placeholderTextColor="#CBD5E1" placeholder="e.g. I will design..." value={title} onChangeText={setTitle} />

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
                  <TouchableOpacity key={cat.label} style={styles.menuItem} onPress={() => { setMajorCat(cat.label); setSubCat(cat.groups[0].items[0]); setIsMajorOpen(false); }}>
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
                {CATEGORY_DATA.find(c => c.label === majorCat)?.groups.map((group, gIdx) => (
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
        <TextInput style={[styles.input, {height: 80}]} placeholderTextColor="#CBD5E1" value={desc} onChangeText={setDesc} multiline textAlignVertical="top" />

        <View style={styles.packageToggleRow}>
          <Text style={styles.label}>Offer 3 Packages (Lite, Plus, Pro)</Text>
          <Switch value={isThreePackages} onValueChange={setIsThreePackages} trackColor={{ false: '#E2E8F0', true: '#FFD100' }} thumbColor={'#FFF'} />
        </View>

        <View style={styles.row}>
          <View style={styles.pkgCol}>
            <Text style={styles.pkgTitle}>Lite</Text>
            <TextInput style={styles.pInput} placeholder="Price ($)" placeholderTextColor="#CBD5E1" value={pLite} onChangeText={setPLite} keyboardType="numeric" />
            <TextInput style={styles.descInput} placeholder="Lite includes..." placeholderTextColor="#CBD5E1" value={descLite} onChangeText={setDescLite} multiline textAlignVertical="top" />
          </View>
          
          {isThreePackages && (
            <>
              <View style={styles.pkgCol}>
                <Text style={styles.pkgTitle}>Plus</Text>
                <TextInput style={styles.pInput} placeholder="Price ($)" placeholderTextColor="#CBD5E1" value={pPlus} onChangeText={setPPlus} keyboardType="numeric" />
                <TextInput style={styles.descInput} placeholder="Plus includes..." placeholderTextColor="#CBD5E1" value={descPlus} onChangeText={setDescPlus} multiline textAlignVertical="top" />
              </View>
              <View style={styles.pkgCol}>
                <Text style={styles.pkgTitle}>Pro</Text>
                <TextInput style={styles.pInput} placeholder="Price ($)" placeholderTextColor="#CBD5E1" value={pPro} onChangeText={setPPro} keyboardType="numeric" />
                <TextInput style={styles.descInput} placeholder="Pro includes..." placeholderTextColor="#CBD5E1" value={descPro} onChangeText={setDescPro} multiline textAlignVertical="top" />
              </View>
            </>
          )}
        </View>

        <View style={styles.row}>
          <View style={{flex:1, marginRight:10}}><Text style={styles.label}>Delivery (Days)</Text><TextInput style={styles.input} value={delivery} onChangeText={setDelivery} keyboardType="numeric" /></View>
          <View style={{flex:1}}><Text style={styles.label}>Revisions</Text><TextInput style={styles.input} value={revisions} onChangeText={setRevisions} keyboardType="numeric" /></View>
        </View>

        <Text style={[styles.label, {marginTop: 25}]}>Add Extra Services (Up-sells)</Text>
        <Text style={styles.helperText}>Offer add-ons to increase your order value. Buyers can select these during checkout.</Text>
        {extraServices.map((ex, i) => (
          <View key={i} style={styles.customBox}>
            <View style={styles.boxHeader}><Text style={styles.boxTitle}>Extra {i+1}</Text>{extraServices.length > 1 && <TouchableOpacity onPress={() => removeExtraService(i)}><Text style={styles.removeText}>✕</Text></TouchableOpacity>}</View>
            <TextInput style={styles.miniInput} placeholder="Add-on Title" placeholderTextColor="#94A3B8" value={ex.title} onChangeText={(v) => updateExtraService(i, 'title', v)} />
            <TextInput style={styles.miniInput} placeholder="Short Description..." placeholderTextColor="#94A3B8" value={ex.description} onChangeText={(v) => updateExtraService(i, 'description', v)} />
            <TextInput style={[styles.miniInput, {fontWeight: 'bold', color: '#10B981'}]} placeholder="Price ($)" placeholderTextColor="#94A3B8" value={ex.price} onChangeText={(v) => updateExtraService(i, 'price', v)} keyboardType="numeric" />
          </View>
        ))}
        <TouchableOpacity style={styles.addBtn} onPress={addExtraService}><Text style={styles.addBtnText}>+ Add Extra Service</Text></TouchableOpacity>

        <Text style={[styles.label, {marginTop: 25}]}>Requirements</Text>
        <Text style={styles.helperText}>Add questions to help buyers provide you with exactly what you need to start working on their order.</Text>
        {customFields.map((f, i) => (
          <View key={i} style={styles.customBox}>
            <View style={styles.boxHeader}><Text style={styles.boxTitle}>Item {i + 1}</Text>{customFields.length > 1 && <TouchableOpacity onPress={() => removeCustomField(i)}><Text style={styles.removeText}>✕</Text></TouchableOpacity>}</View>
            <TextInput style={styles.miniInput} placeholder="Title" value={f.label} onChangeText={(v) => updateCustomField(i, 'label', v)} />
            <TextInput style={styles.miniInput} placeholder="Content" value={f.detail} onChangeText={(v) => updateCustomField(i, 'detail', v)} />
          </View>
        ))}
        <TouchableOpacity style={styles.addBtn} onPress={addCustomField}><Text style={styles.addBtnText}>+ Add Field</Text></TouchableOpacity>

        <Text style={[styles.label, {marginTop: 25}]}>FAQ</Text>
        <Text style={styles.helperText}>Add Questions & Answers for Your Buyers.</Text>
        {faqs.map((faq, index) => (
          <View key={index} style={styles.customBox}>
            <View style={styles.boxHeader}><Text style={styles.boxTitle}>Question {index + 1}</Text>{faqs.length > 1 && <TouchableOpacity onPress={() => removeFaq(index)}><Text style={styles.removeText}>✕</Text></TouchableOpacity>}</View>
            <TextInput style={styles.miniInput} placeholder="Question..." value={faq.question} onChangeText={(t) => updateFaq(index, 'question', t)} />
            <TextInput style={[styles.miniInput, {height: 60, textAlignVertical: 'top'}]} placeholder="Answer..." value={faq.answer} onChangeText={(t) => updateFaq(index, 'answer', t)} multiline />
          </View>
        ))}
        <TouchableOpacity style={styles.addBtn} onPress={addFaq}><Text style={styles.addBtnText}>+ Add FAQ</Text></TouchableOpacity>

        <TouchableOpacity style={styles.mainBtn} onPress={publishService} disabled={loading}>
          {loading ? <ActivityIndicator color="#000" /> : <Text style={styles.mainBtnText}>Submit for Review ⚡</Text>}
        </TouchableOpacity>

        {/* 🎯 终极防线：绝对硬体占位符，这块高度 150 的隐形砖块将无视任何 CSS 冲突，死死托住黄色按钮！ */}
        <View style={{ height: 150, width: '100%' }} />

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  topNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 15, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#E2E8F0' },
  backBtn: { paddingVertical: 4 }, backTxt: { fontSize: 15, fontWeight: '700', color: '#64748B' },
  headerTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
  
  // 🎯 清理：恢复基础滚动内补白，真正撑起空间的任务交给上面那个 150px 的物理占位块
  scroll: { padding: 20 }, 
  
  header: { fontSize: 24, fontWeight: '900', marginBottom: 10, color: '#111' },
  label: { fontSize: 14, fontWeight: '800', color: '#1E293B', marginTop: 15, marginBottom: 2 },
  helperText: { fontSize: 11, color: '#94A3B8', marginBottom: 10 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, padding: 12, fontSize: 14, color: '#334155' },
  categoryRow: { flexDirection: 'row', gap: 10 }, dropdownWrapper: { flex: 1 },
  dropdown: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dropdownTxt: { fontSize: 12, color: '#334155', flex: 1, fontWeight: '600' }, arrowIcon: { fontSize: 10, color: '#94A3B8', marginLeft: 4 },
  menuScroll: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', marginTop: 4, borderRadius: 8, maxHeight: 220 },
  menuItem: { padding: 14, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  midCategoryHeader: { backgroundColor: '#F8FAFC', paddingHorizontal: 14, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  midCategoryTxt: { fontSize: 11, fontWeight: '900', color: '#475569', textTransform: 'uppercase', letterSpacing: 0.5 },
  subMenuItem: { paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9', paddingLeft: 24 },
  menuItemTxt: { fontSize: 12, color: '#64748B', fontWeight: '500' }, menuItemTxtActive: { color: '#10B981', fontWeight: '800' },
  row: { flexDirection: 'row', gap: 10 }, pkgCol: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, padding: 8 },
  pkgTitle: { textAlign: 'center', fontSize: 12, fontWeight: 'bold', color: '#64748B', marginBottom: 5 },
  pInput: { borderBottomWidth: 1, borderColor: '#E2E8F0', textAlign: 'center', padding: 8, fontSize: 14, fontWeight: 'bold', color: '#111' },
  descInput: { height: 60, textAlignVertical: 'top', padding: 8, fontSize: 11, color: '#64748B' },
  customBox: { backgroundColor: '#fff', padding: 15, borderRadius: 8, marginBottom: 10, borderWidth: 1, borderColor: '#E2E8F0' },
  boxHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  boxTitle: { fontWeight: 'bold', color: '#111' }, removeText: { color: '#E11D48', fontSize: 12, fontWeight: 'bold' },
  miniInput: { borderBottomWidth: 1, borderBottomColor: '#F1F5F9', padding: 8, fontSize: 13, color: '#111', marginBottom: 5 },
  addBtn: { padding: 12, alignItems: 'center', backgroundColor: '#F1F5F9', borderRadius: 8, marginTop: 5, borderWidth: 1, borderColor: '#E2E8F0', borderStyle: 'dashed' },
  addBtnText: { fontWeight: 'bold', color: '#64748B' },
  mainBtn: { backgroundColor: '#FFD100', padding: 18, borderRadius: 10, alignItems: 'center', marginTop: 30 },
  mainBtnText: { fontWeight: '900', fontSize: 16, color: '#111' },
  galleryContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 10 },
  imageBox: { width: 70, height: 70, borderRadius: 8, overflow: 'hidden', position: 'relative' },
  imagePreview: { width: '100%', height: '100%' },
  removeBtn: { position: 'absolute', top: 2, right: 2, backgroundColor: 'rgba(0,0,0,0.5)', width: 16, height: 16, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  addImgBtn: { width: 70, height: 70, borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1', borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center' },
  packageToggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }
});