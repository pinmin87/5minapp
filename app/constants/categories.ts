// app/constants/categories.ts
// 🚨 5minute 平台官方 100% 满血全量分类树（绝无任何删减与省略）

export const ALL_CATEGORY_DATA: Record<string, { name: string; items: string[] }[]> = {
  // ==========================================
  // 1. Graphics & Design
  // ==========================================
  'Graphics & Design': [
    {
      name: 'Logo & Brand Identity',
      items: ['Logo Design', 'Brand Style Guides', 'Business Cards & Stationery', 'Fonts & Typography', 'Art Direction NEW']
    },
    {
      name: 'Art & Illustration',
      items: ['Illustration', 'AI Artists', 'AI Avatar Design NEW', 'Portraits & Caricatures', 'Comic Illustration NEW', 'Cartoon Illustration', 'Storyboards', 'Album Cover Design', 'Pattern Design', 'Tattoo Design']
    },
    {
      name: 'Web & App Design',
      items: ['Website Design', 'App Design', 'UX Design', 'Landing Page Design', 'Icon Design']
    },
    {
      name: 'Product & Gaming',
      items: ['Industrial & Product Design', 'Character Modeling', 'Game Art', 'Graphics for Streamers']
    },
    {
      name: 'Print Design',
      items: ['Brochure Design', 'Flyer Design', 'Packaging & Label Design', 'Poster Design', 'Catalog Design', 'Menu Design']
    },
    {
      name: 'Books & eBooks',
      items: ['Book Design', 'Book Covers', 'Book Layout Design & Typesetting', "Children's Book Illustration", 'Comic Book Illustration NEW']
    },
    {
      name: 'Visual Design',
      items: ['Image Editing', 'AI Image Editing NEW', 'Presentation Design', 'Resume Design', 'Virtual Backgrounds', 'Infographic Design', 'Vector Tracing']
    },
    {
      name: 'Marketing Design',
      items: ['Social Media Design', 'Email Design', 'Web Banners', 'Signage Design']
    },
    {
      name: 'Architecture & Building Design',
      items: ['Architecture & Interior Design', 'Landscape Design', 'Building Engineering', 'Lighting Design']
    },
    {
      name: 'Fashion & Merchandise',
      items: ['T-Shirts & Merchandise', 'Fashion Design', 'Jewelry Design']
    },
    {
      name: '3D Design',
      items: ['3D Architecture', '3D Industrial Design', '3D Fashion & Garment', '3D Printing Characters', '3D Landscape', '3D Game Art', '3D Jewelry Design']
    },
    {
      name: 'Miscellaneous',
      items: ['Design Consultation']
    }
  ],

  // ==========================================
  // 2. Programming & Tech
  // ==========================================
  'Programming & Tech': [
    {
      name: 'Website Development',
      items: ['Business Websites', 'E-Commerce Development', 'Custom Websites', 'Landing Pages', 'Dropshipping Websites']
    },
    {
      name: 'Website Platforms',
      items: ['WordPress', 'Shopify', 'Wix', 'Webflow', 'Bubble']
    },
    {
      name: 'Website Maintenance',
      items: ['Website Customization', 'Bug Fixes', 'Backup & Migration', 'Speed Optimization']
    },
    {
      name: 'AI Development',
      items: ['AI Websites & Software NEW', 'AI Mobile Apps NEW', 'AI Integrations', 'AI Agents', 'AI Technology Consulting NEW']
    },
    {
      name: 'Vibe Coding',
      items: ['Development & MVP NEW', 'Troubleshooting & Improvements NEW', 'Deployments & DevOps NEW']
    },
    {
      name: 'Mobile App Development',
      items: ['Cross-platform Development', 'Android App Development', 'iOS App Development', 'Mobile App Maintenance']
    },
    {
      name: 'Chatbot Development',
      items: ['AI Chatbot', 'Rules Based Chatbot']
    },
    {
      name: 'Game Development',
      items: ['Unreal Engine', 'Unity Developers', 'Roblox', 'Fivem']
    },
    {
      name: 'Cloud & Cybersecurity',
      items: ['Cloud Computing', 'DevOps Engineering', 'Cybersecurity']
    },
    {
      name: 'Software Development',
      items: ['Full Stack Web Apps', 'Automations & Agents', 'APIs & Integrations', 'Databases', 'QA & Review', 'User Testing']
    },
    {
      name: 'Blockchain & Cryptocurrency',
      items: ['Decentralized Apps (dApps)', 'Cryptocurrencies & Tokens']
    },
    {
      name: 'Miscellaneous',
      items: ['Electronics Engineering', 'Support & IT', 'Machine Learning', 'Data Tagging & Annotation', 'Convert Files']
    }
  ],

  // ==========================================
  // 3. Digital Marketing
  // ==========================================
  'Digital Marketing': [
    {
      name: 'Search',
      items: ['Search Engine Optimization (SEO)', 'Generative Engine Optimization (GEO) NEW', 'Search Engine Marketing (SEM)', 'Local SEO', 'E-Commerce SEO', 'Video SEO']
    },
    {
      name: 'Social',
      items: ['Social Media Marketing', 'Paid Social Media', 'Social Commerce', 'Influencer Marketing', 'Online Communities']
    },
    {
      name: 'Channel Specific',
      items: ['TikTok Shop', 'Facebook Ads Campaign', 'Instagram Marketing', 'YouTube Promotion', 'Google SEM', 'Shopify Marketing']
    },
    {
      name: 'Methods & Techniques',
      items: ['Video Marketing', 'E-Commerce Marketing', 'Email Marketing', 'Email Automations', 'Marketing Automation', 'Guest Posting', 'Affiliate Marketing', 'Display Advertising', 'Public Relations', 'Crowdfunding', 'Text Message Marketing']
    },
    {
      name: 'Scale Your Marketing With AI',
      items: ['AI Marketing Prompt Strategy', 'Brand Personality Design', 'Email Marketing Personalization', 'AI-Powered Campaign Management', 'AI-Powered Ad Bidding & Automation']
    },
    {
      name: 'Analytics & Strategy',
      items: ['Marketing Strategy', 'Marketing Consultation', 'Marketing Concepts & Ideation', 'Conversion Rate Optimization (CRO)', 'Conscious Branding & Marketing', 'Web Analytics']
    },
    {
      name: 'Industry & Purpose-Specific',
      items: ['Music Promotion', 'Podcast Marketing', 'Mobile App Marketing', 'Book & eBook Marketing']
    }
  ],

  // ==========================================
  // 4. Video & Animation
  // ==========================================
  'Video & Animation': [
    {
      name: 'Editing & Post-Production',
      items: ['Video Editing', 'Visual Effects', 'Intro & Outro Videos', 'Video Repurposing', 'Video Templates Editing', 'Subtitles & Captions']
    },
    {
      name: 'Social & Marketing Videos',
      items: ['Video Ads & Commercials', 'Social Media Videos', 'Music Videos', 'Slideshow Videos']
    },
    {
      name: 'Presenter Videos',
      items: ['UGC Videos', 'TikTok UGC Videos', 'Instagram UGC Videos', 'Spokesperson Videos']
    },
    {
      name: 'Motion Graphics',
      items: ['Logo Animation', 'Lottie & Web Animation', 'Text Animation', 'Video Art Creation']
    },
    {
      name: 'Animation',
      items: ['Character Animation', 'Animated GIFs', 'Animation for Kids', 'Animation for Streamers', 'Rigging', 'NFT Animation']
    },
    {
      name: 'Filmed Video Production',
      items: ['Videographers', 'Drone Videography', 'Filmed Video Production']
    },
    {
      name: 'Explainer Videos',
      items: ['Animated Explainers', 'Live Action Explainers', 'Screencasting Videos', 'eLearning Video Production', 'Crowdfunding Videos']
    },
    {
      name: 'Product Videos',
      items: ['3D Product Animation', 'E-Commerce Product Videos', 'Corporate Videos', 'App & Website Previews']
    },
    {
      name: 'AI Video',
      items: ['AI UGC', 'AI Videography NEW', 'AI Music Videos', 'AI Video Avatars']
    },
    {
      name: 'Miscellaneous',
      items: ['Virtual & Streaming Avatars', 'Article to Video', 'Game Trailers', 'Game Recordings & Guides', 'Meditation Videos', 'Real Estate Promos', 'Book Trailers', 'Video Consultation', 'Other']
    }
  ],

  // ==========================================
  // 5. Writing & Translation
  // ==========================================
  'Writing & Translation': [
    {
      name: 'Content Writing',
      items: ['Articles & Blog Posts', 'Content Strategy NEW', 'Website Content', 'Scriptwriting', 'Creative Writing', 'Podcast Writing', 'Speechwriting', 'Research & Summaries']
    },
    {
      name: 'Editing & Critique',
      items: ['Proofreading & Editing', 'Academic Support NEW', 'AI Content Editing', 'Writing Advice']
    },
    {
      name: 'Book & eBook Publishing',
      items: ['Book & eBook Writing', 'Book Editing', 'Developmental Editing', 'Line Editing', 'Beta Reading', 'Books & literature translation']
    },
    {
      name: 'Career Writing',
      items: ['Resume Writing', 'Cover Letters', 'LinkedIn Profiles', 'Job Descriptions']
    },
    {
      name: 'Business & Marketing Copy',
      items: ['Brand Voice & Tone', 'Business Names & Slogans', 'Case Studies', 'Product Descriptions', 'Ad Copy', 'Sales Copy', 'Email Copy', 'Social Media Copywriting', 'Press Releases']
    },
    {
      name: 'Miscellaneous',
      items: ['UX Writing', 'eLearning Content Development', 'Technical Writing', 'Handwriting NEW']
    },
    {
      name: 'Translation & Transcription',
      items: ['Translation', 'Localization NEW', 'Transcription', 'Interpretation NEW']
    },
    {
      name: 'Industry Specific Content NEW',
      items: ['Business, Finance & Law', 'Health & Medical', 'Internet & Technology', 'News & Politics', 'Marketing', 'Real Estate']
    }
  ],

  // ==========================================
  // 6. Music & Audio
  // ==========================================
  'Music & Audio': [
    {
      name: 'Music Production & Writing',
      items: ['Music Producers', 'Composers', 'Singers & Vocalists', 'Session Musicians', 'Songwriting', 'Jingles & Intros', 'Custom Songs NEW']
    },
    {
      name: 'Voice Over & Narration',
      items: ['24hr Turnaround', 'Female Voice Over', 'Male Voice Over', 'French Voice Over', 'German Voice Over']
    },
    {
      name: 'Audio Engineering & Post Production',
      items: ['Mixing & Mastering', 'Audio Editing', 'Vocal Tuning']
    },
    {
      name: 'Streaming & Audio',
      items: ['Podcast Production', 'Audiobook Production', 'Audio Ads Production', 'Voice Synthesis & AI']
    },
    {
      name: 'DJing',
      items: ['DJ Drops & Tags', 'DJ Mixing', 'Remixing']
    },
    {
      name: 'Sound Design',
      items: ['Sound Design', 'Meditation Music', 'Audio Logo & Sonic Branding', 'Custom Patches & Samples', 'Audio Plugin Development']
    },
    {
      name: 'Lessons & Transcriptions',
      items: ['Online Music Lessons', 'Music Transcription', 'Music & Audio Consultation']
    }
  ],

  // ==========================================
  // 7. Business
  // ==========================================
  'Business': [
    {
      name: 'Business Formation & Consulting',
      items: ['LLC Registration', 'Business Formation & Registration NEW', 'Market Research', 'Business Plans', 'Business Consulting', 'HR Consulting', 'AI Consulting']
    },
    {
      name: 'Operations & Management',
      items: ['Virtual Assistant', 'Project Management', 'Software Management', 'E-Commerce Management', 'Supply Chain Management', 'Customs & Tariff Advisory NEW', 'Event Management', 'Product Management']
    },
    {
      name: 'Legal Services',
      items: ['Intellectual Property Management NEW', 'Legal Documents & Contracts', 'Legal Research', 'General Legal Advice']
    },
    {
      name: 'Sales & Customer Care',
      items: ['Sales', 'Customer Experience Management (CXM) NEW', 'Lead Generation', 'GTM Engineering NEW', 'Customer Care']
    },
    {
      name: 'Data & Business Intelligence',
      items: ['Data Visualization', 'Data Analytics', 'Data Scraping']
    },
    {
      name: 'Miscellaneous',
      items: ['Presentations', 'Online Investigations', 'Sustainability Consulting', 'Game Concept Design', 'Other']
    }
  ],

  // ==========================================
  // 8. Finance
  // ==========================================
  'Finance': [
    {
      name: 'Accounting Services',
      items: ['Fractional CFO Services', 'Financial Reporting', 'Bookkeeping', 'Payroll Management']
    },
    {
      name: 'Corporate Finance',
      items: ['Due Diligence', 'Valuation', 'Mergers & Acquisitions Advisory', 'Corporate Finance Strategy']
    },
    {
      name: 'Tax Consulting',
      items: ['Tax Returns', 'Tax Identification Services', 'Tax Planning', 'Tax Compliance', 'Tax Exemptions']
    },
    {
      name: 'Financial Planning & Analysis',
      items: ['Budgeting and Forecasting', 'Financial Modeling', 'Cost Analysis', 'Stock Analysis']
    },
    {
      name: 'Personal Finance & Wealth Management',
      items: ['Personal Budget Management', 'Investments Advisory', 'Online Trading Lessons', 'Retirement advisory', 'Financial Coaching', 'Insurance Advisory']
    },
    {
      name: 'Fundraising',
      items: ['Investors Sourcing', 'Funding Pitch Presentations', 'Fundraising Consultation']
    },
    {
      name: 'Banking',
      items: ['Mortgage Advisory', 'Loan Advisory', 'Credit Score Advisory', 'Bank Account Opening']
    }
  ],

  // ==========================================
  // 9. AI Services
  // ==========================================
  'AI Services': [
    {
      name: 'AI Mobile Development',
      items: ['AI Mobile Apps NEW', 'AI Websites & Software NEW', 'AI Chatbot', 'AI Integrations', 'AI Agents', 'AI Fine-Tuning', 'AI Technology Consulting NEW']
    },
    {
      name: 'Data',
      items: ['Data Science & ML', 'Data Analytics', 'Data Visualization']
    },
    {
      name: 'AI Artists',
      items: ['AI Avatar Design NEW', 'ComfyUI Workflow Creation', 'AI Image Editing NEW', 'Midjourney Artists', 'Stable Diffusion Artists', 'All AI Art Services']
    },
    {
      name: 'AI for Businesses',
      items: ['AI Consulting', 'AI Strategy', 'AI Lessons']
    },
    {
      name: 'AI Video',
      items: ['AI Music Videos', 'AI Video Avatars', 'AI UGC']
    },
    {
      name: 'AI Audio',
      items: ['Voice Synthesis & AI', 'Text to Speech']
    },
    {
      name: 'AI Content',
      items: ['AI Content Editing', 'Custom Writing Prompts']
    }
  ],

  // ==========================================
  // 10. Personal Growth
  // ==========================================
  'Personal Growth': [
    {
      name: 'Self Improvement',
      items: ['Career Counseling', 'Life Coaching', 'Online Tutoring', 'Language Lessons', 'Generative AI Lessons']
    },
    {
      name: 'Leisure & Hobbies',
      items: ['Astrology & Psychics', 'Arts & Crafts', 'Tabletop Games NEW', 'Puzzle & Game Creation', 'Cosplay Creation NEW', 'Traveling', 'Collectibles']
    },
    {
      name: 'Fashion & Style',
      items: ['Modeling & Acting', 'Styling & Beauty', 'Trend Forecasting NEW']
    },
    {
      name: 'Wellness & Fitness',
      items: ['Fitness', 'Nutrition', 'Wellness']
    },
    {
      name: 'Gaming',
      items: ['Game Coaching', 'Marvel Rivals Coaching NEW', 'eSports Management & Strategy', 'Game Matchmaking NEW', 'Ingame Creation', 'Gameplay Experience & Feedback NEW', 'Game Recordings & Guides']
    },
    {
      name: 'Miscellaneous',
      items: ['Family & Genealogy', 'Cosmetics Formulation', 'Greeting Cards & Videos', 'Embroidery Digitizing NEW', 'Other']
    }
  ],

  // ==========================================
  // 11. Consulting
  // ==========================================
  'Consulting': [
    {
      name: 'Business Consultants',
      items: ['Legal Consulting', 'Business Consulting', 'HR Consulting', 'AI Consulting', 'Business Plans', 'E-commerce Consulting']
    },
    {
      name: 'Marketing Strategy',
      items: ['Marketing Strategy', 'Content Strategy', 'Social Media Strategy', 'Influencers Strategy', 'Video Marketing Consulting', 'SEM Strategy', 'PR Strategy']
    },
    {
      name: 'Data Consulting',
      items: ['Data Analytics Consulting', 'Databases Consulting', 'Data Visualization Consulting']
    },
    {
      name: 'Coaching & Advice',
      items: ['Career Counseling', 'Life Coaching', 'Game Coaching', 'Styling & Beauty Advice', 'Travel Advice', 'Nutrition Coaching NEW', 'Mindfulness Coaching NEW', 'Traveling']
    },
    {
      name: 'Tech Consulting',
      items: ['AI Technology Consulting NEW', 'Website Consulting', 'Mobile App Consulting', 'Game Development Consulting', 'Software Development Consulting', 'Cybersecurity Consulting']
    },
    {
      name: 'Mentorship',
      items: ['Marketing Mentorship', 'Design Mentorship', 'Writing Mentorship', 'Video Mentorship', 'Music Mentorship']
    }
  ],

  // ==========================================
  // 12. Data
  // ==========================================
  'Data': [
    {
      name: 'Data Science & ML',
      items: ['Machine Learning NEW', 'Computer Vision', 'NLP', 'Deep Learning', 'Generative Models', 'Time Series Analysis']
    },
    {
      name: 'Data Analysis & Visualization',
      items: ['Data Analytics', 'Data Visualization', 'Data Tagging & Annotation', 'Dashboards']
    },
    {
      name: 'Data Collection',
      items: ['Data Entry', 'Data Typing', 'Data Scraping', 'Data Formatting', 'Data Cleaning', 'Data Enrichment NEW']
    },
    {
      name: 'Data Processing & Management',
      items: ['Data Processing', 'Data Governance & Protection']
    },
    {
      name: 'Databases & Engineering',
      items: ['Databases', 'Data Engineering']
    }
  ],

  // ==========================================
  // 13. Photography
  // ==========================================
  'Photography': [
    {
      name: 'Products & Lifestyle',
      items: ['Product Photographers', 'Food Photographers', 'Lifestyle & Fashion Photographers']
    },
    {
      name: 'People & Scenes',
      items: ['Portrait Photographers', 'Event Photographers', 'Real Estate Photographers', 'Scenic Photographers', 'Drone Photographers NEW']
    },
    {
      name: 'Local Photography',
      items: ['All Cities']
    },
    {
      name: 'Miscellaneous',
      items: ['Photography Classes', 'Photo Preset Creation NEW', 'Other']
    }
  ]
};