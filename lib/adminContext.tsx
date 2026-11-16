
import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import { 
  Project, ExperienceItem, Social, Profile, TechItem,
  HeroContent, AboutContent, StatsContent, StatItem, HobbyItem, NavbarSettings, SiteSettings,
  ContactMessage, SectionContent, FooterSettings, NavLinkItem
} from '../types';
import { loadAllData, saveAllData } from './firestore.service';
import { saveContactMessage, getContactMessages, updateContactMessage, deleteContactMessage } from './firestore.service';
import { signInWithGoogle, logOut, onAuthChange } from './firebase';
import { OWNER_FLAG_KEY } from './analytics.service';
import { notifyNewMessage } from './notify';
import { DEFAULT_AVATAR_URL, resolveAvatarUrl } from './profileImage';
import { User } from 'firebase/auth';

// Default Data Constants (Moved from App.tsx)
const DEFAULT_EXPERIENCES: ExperienceItem[] = [
    {
        _id: 'li-oyku',
        role: { EN: 'AI Developer', TR: 'AI Developer' },
        company: 'Öykü Lojistik',
        startDate: '2025-07',
        endDate: '2025-11',
        isCurrent: false,
        description: { EN: 'AI Development Expert focusing on Microsoft SQL Server and SQL integrations.', TR: 'AI Development Expert focusing on Microsoft SQL Server and SQL integrations.' },
        skills: ['AI', 'SQL'],
        type: 'work'
    },
    {
        _id: 'li-outlier',
        role: { EN: 'Freelance AI Data Contributor', TR: 'Freelance AI Data Contributor' },
        company: 'Outlier AI',
        startDate: '2024-09',
        endDate: '2025-10',
        isCurrent: false,
        description: { EN: 'NLP, data validation, and annotation tasks.', TR: 'NLP, data validation, and annotation tasks.' },
        skills: ['NLP', 'Python'],
        type: 'work'
    }
];

const DEFAULT_PROJECTS: Project[] = [
    {
        _id: 'p1',
        title: { EN: 'Autonomous AI Agent', TR: 'Autonomous AI Agent' },
        category: 'AI / Logistics',
        description: { EN: 'An autonomous agent utilizing LLMs to optimize logistics routing.', TR: 'An autonomous agent utilizing LLMs to optimize logistics routing.' },
        size: 'large',
        mainImage: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?q=80&w=2070&auto=format&fit=crop',
        link: '#',
    },
    {
        _id: 'p2',
        title: { EN: 'Portfolio V2', TR: 'Portfolio V2' },
        category: 'Web',
        description: { EN: 'Modern portfolio built with React, Tailwind, and Sanity CMS.', TR: 'Modern portfolio built with React, Tailwind, and Sanity CMS.' },
        size: 'small',
        mainImage: 'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?q=80&w=2069&auto=format&fit=crop',
        link: '#',
    }
];

const DEFAULT_TECH_STACK: TechItem[] = [
    { _id: '1', title: 'Next.js', tech: 'Framework', iconName: 'NextLogo', color: 'text-black dark:text-white' },
    { _id: '2', title: 'React', tech: 'Library', iconName: 'ReactLogo', color: 'text-cyan-400' },
    { _id: '3', title: 'TypeScript', tech: 'Language', iconName: 'TypeScriptLogo', color: 'text-blue-600' },
    { _id: '4', title: 'Tailwind CSS', tech: 'Styling', iconName: 'TailwindLogo', color: 'text-cyan-500' },
    { _id: '5', title: 'Framer Motion', tech: 'Animation', iconName: 'FramerLogo', color: 'text-pink-500' },
    { _id: '6', title: 'Vite', tech: 'Build Tool', iconName: 'ViteLogo', color: 'text-purple-500' },
    { _id: '7', title: 'Sanity CMS', tech: 'Headless CMS', iconName: 'SanityCMSLogo', color: 'text-red-500' },
    { _id: '8', title: 'Python', tech: 'Language', iconName: 'PythonLogo', color: 'text-yellow-500' },
    { _id: '9', title: 'Node.js', tech: 'Runtime', iconName: 'NodeJSLogo', color: 'text-green-600' },
];

const DEFAULT_SOCIALS: Social[] = [
  { _id: '1', platform: 'GitHub', url: 'https://github.com/atakanclskn', username: 'atakanclskn', iconName: 'Github' },
  { _id: '2', platform: 'LinkedIn', url: 'https://linkedin.com/in/atakanclskn', username: 'Atakan Çalışkan', iconName: 'Linkedin' },
];

const DEFAULT_PROFILE: Profile = {
    _id: '1',
    name: 'Atakan Çalışkan',
    titles: ['Software Engineer'],
    bio: 'Software Engineer and Designer specializing in building exceptional digital experiences.',
    status: 'Available for new projects',
    avatarUrl: DEFAULT_AVATAR_URL
};

const DEFAULT_HERO: HeroContent = {
  greeting: { EN: "Hi, I'm", TR: 'Selam, Ben' },
  name: 'Atakan Çalışkan',
  role: { EN: 'Software Engineer & Designer', TR: 'Yazılım Mühendisi & Tasarımcı' },
  bio: { EN: 'I build exceptional digital experiences with modern technologies.', TR: 'Modern teknolojilerle sıra dışı dijital deneyimler geliştiriyorum.' },
  status: { EN: 'Available for new projects', TR: 'Yeni projeler için uygun' },
  ctaText: { EN: 'View My Work', TR: 'Projelerimi Gör' },
  resumeLink: '/resume.pdf',
};

const DEFAULT_ABOUT: AboutContent = {
  whoAmI: { EN: 'Who Am I?', TR: 'Ben Kimim?' },
  subtitle: { EN: 'More Than Just Code', TR: 'Sadece Koddan Fazlası' },
  paragraphs: [
    {
      _id: 'p1',
      type: 'text',
      content: {
        EN: "Beyond the terminal, I'm someone who finds elegance in simplicity and power in thoughtful design. Every line of code I write serves a purpose—whether it's crafting seamless user experiences or architecting scalable systems.",
        TR: "Terminalin ötesinde, sadelikte zarafet ve düşünceli tasarımda güç bulan biriyim. Yazdığım her kod satırı bir amaca hizmet ediyor—ister kusursuz kullanıcı deneyimleri yaratmak, ister ölçeklenebilir sistemler tasarlamak olsun."
      }
    },
    {
      _id: 'p2',
      type: 'text',
      content: {
        EN: "When I'm not deep in a codebase, you'll find me exploring new frameworks, contributing to open source, or experimenting with the latest tech trends. I believe in continuous learning and sharing knowledge with the community.",
        TR: "Kod yazmadığım zamanlarda, yeni framework'ler keşfediyor, açık kaynak projelere katkıda bulunuyor veya en son teknoloji trendleriyle deney yapıyorum. Sürekli öğrenmeye ve bilgiyi toplulukla paylaşmaya inanıyorum."
      }
    },
    {
      _id: 'p3',
      type: 'quote',
      content: {
        EN: "The best code is the code that doesn't need to be written—but when it does, it should be beautiful.",
        TR: "En iyi kod, yazılmasına gerek olmayan koddur—ama yazılması gerektiğinde güzel olmalıdır."
      }
    },
    {
      _id: 'p4',
      type: 'text',
      content: {
        EN: "Beyond code, I'm driven by curiosity and creativity. Whether it's designing pixel-perfect interfaces, optimizing performance, or solving complex problems—I approach every challenge with passion and precision.",
        TR: "Kodun ötesinde, merak ve yaratıcılık beni yönlendiriyor. İster piksel mükemmel arayüzler tasarlamak, ister performans optimize etmek, ister karmaşık problemler çözmek olsun—her zorluğa tutku ve hassasiyetle yaklaşıyorum."
      }
    }
  ]
};

const DEFAULT_STATS: StatsContent = {
  stats: [
    { 
      _id: 's1', 
      type: 'number', 
      count: 5, 
      label: { EN: 'Years Coding', TR: 'Yıl Deneyim' }
    },
    { 
      _id: 's2', 
      type: 'number', 
      count: 10, 
      label: { EN: 'Happy Clients', TR: 'Mutlu Müşteri' }
    },
    { 
      _id: 's3', 
      type: 'text', 
      title: { EN: 'Clean', TR: 'Temiz' },
      description: { EN: 'Code Quality', TR: 'Kod Kalitesi' }
    },
    { 
      _id: 's4', 
      type: 'text', 
      title: { EN: 'Fast', TR: 'Hızlı' },
      description: { EN: 'Performance', TR: 'Performans' }
    },
    { 
      _id: 's5', 
      type: 'text', 
      title: { EN: 'User', TR: 'Kullanıcı' },
      description: { EN: 'First Design', TR: 'Odaklı Tasarım' }
    }
  ]
};

const DEFAULT_HOBBIES: HobbyItem[] = [
  { _id: 'h1', icon: 'Gamepad2', label: { EN: 'Gaming', TR: 'Oyun' } },
  { _id: 'h2', icon: 'Tennis', label: { EN: 'Tennis', TR: 'Tenis' } },
  { _id: 'h3', icon: 'BookOpen', label: { EN: 'Tech Blogs', TR: 'Teknoloji Blogları' } },
  { _id: 'h4', icon: 'Coffee', label: { EN: 'Coffee Enthusiast', TR: 'Kahve Tutkunu' } },
  { _id: 'h5', icon: 'Bike', label: { EN: 'Motorcycling', TR: 'Motosiklet' } },
  { _id: 'h6', icon: 'Rocket', label: { EN: 'Space Tech', TR: 'Uzay Teknolojisi' } },
  { _id: 'h7', icon: 'Music', label: { EN: 'Lo-fi Beats', TR: 'Lo-fi Müzik' } },
  { _id: 'h8', icon: 'Code2', label: { EN: 'Open Source', TR: 'Açık Kaynak' } },
];

const DEFAULT_NAV_LINKS: NavLinkItem[] = [
  { _id: 'nav1', label: { EN: 'About', TR: 'Hakkımda' }, href: '#about', isVisible: true },
  { _id: 'nav2', label: { EN: 'Projects', TR: 'Projeler' }, href: '#projects', isVisible: true },
  { _id: 'nav3', label: { EN: 'Experience', TR: 'Deneyim' }, href: '#experience', isVisible: true },
];

const DEFAULT_NAVBAR: NavbarSettings = {
  logoText: 'AC',
  showLogo: true,
  ctaText: { EN: 'Get in Touch', TR: 'İletişime Geç' },
  ctaLink: '#contact',
  navLinks: DEFAULT_NAV_LINKS
};

const DEFAULT_SETTINGS: SiteSettings = {
  favicon: undefined,
  metaTitle: { EN: 'Atakan Çalışkan | Software Engineer & AI Developer', TR: 'Atakan Çalışkan | Yazılım Mühendisi & Yapay Zekâ Geliştiricisi' },
  metaDescription: { EN: 'Atakan Çalışkan (atakanclskn): software engineer and AI developer from İzmir. Computer vision, machine learning and web projects, experience and contact.', TR: 'Atakan Çalışkan (atakanclskn): Yazılım Mühendisi ve Yapay Zekâ Geliştiricisi. Bilgisayarlı görü, makine öğrenmesi ve web projeleri, deneyim ve iletişim.' },
  metaKeywords: { EN: 'Atakan Çalışkan, Atakan Caliskan, atakanclskn, software engineer, AI developer, computer vision, machine learning, React, TypeScript, Python, İzmir, portfolio', TR: 'Atakan Çalışkan, Atakan Caliskan, atakanclskn, Yazılım Mühendisi, Yapay Zeka Geliştiricisi, Bilgisayarlı Görü, Makine Öğrenmesi, React, TypeScript, Python, İzmir, Portfolyo' },
  ogImage: undefined,
  defaultTheme: 'system',
  techStackSpeed: 0.5
};

const DEFAULT_SECTION_CONTENT: SectionContent = {
  projects: {
    title: { EN: 'Checkout my latest work', TR: 'Son çalışmalarıma göz atın' },
    description: { EN: "A selection of projects I've worked on, ranging from web applications to open source tools.", TR: "Web uygulamalarından açık kaynak araçlara kadar üzerinde çalıştığım projelerden bir seçki." }
  },
  contact: {
    title: { EN: "Let's work together.", TR: "Birlikte çalışalım." },
    description: { EN: 'Have a project in mind or just want to say hi? Fill out the form below or send me an email.', TR: 'Aklınızda bir proje mi var ya da sadece merhaba mı demek istiyorsunuz? Formu doldurun veya bana e-posta gönderin.' },
    emailLabel: 'contact@atakan.dev',
    successMessage: { EN: 'Your message has been sent! I will get back to you soon.', TR: 'Mesajınız gönderildi! En kısa sürede size geri dönüş yapacağım.' },
    findMeText: { EN: 'Find me on', TR: 'Beni şurada bul' }
  },
  experience: {
    title: { EN: 'Timeline', TR: 'Zaman Çizelgesi' },
    description: { EN: 'My professional journey, educational background, and key project milestones.', TR: 'Profesyonel yolculuğum, eğitim geçmişim ve önemli proje kilometre taşlarım.' }
  }
};

const DEFAULT_FOOTER: FooterSettings = {
  copyrightText: { EN: '© {year} Atakan Çalışkan. All rights reserved.', TR: '© {year} Atakan Çalışkan. Tüm hakları saklıdır.' },
  showDesignCredit: true,
  designCreditText: { EN: 'Designed & Built with ❤️', TR: '❤️ ile Tasarlandı & Geliştirildi' },
  showSocialLinks: false,
  additionalLinks: []
};

interface AdminContextType {
  isLoggedIn: boolean;
  currentUser: User | null;
  loginWithGoogle: () => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  isAuthLoading: boolean;
  
  // Data State
  primaryColor: string; // RGB string like "6 182 212"
  setPrimaryColor: (color: string) => void;
  
  profile: Profile;
  updateProfile: (p: Profile) => void;
  
  projects: Project[];
  setProjects: (p: Project[]) => void;
  
  experiences: ExperienceItem[];
  setExperiences: (e: ExperienceItem[]) => void;
  
  techStack: TechItem[];
  setTechStack: (t: TechItem[]) => void;
  
  socials: Social[];
  setSocials: (s: Social[]) => void;

  // New Content Management
  heroContent: HeroContent;
  setHeroContent: (h: HeroContent) => void;

  aboutContent: AboutContent;
  setAboutContent: (a: AboutContent) => void;

  statsContent: StatsContent;
  setStatsContent: (s: StatsContent) => void;

  hobbies: HobbyItem[];
  setHobbies: (h: HobbyItem[]) => void;

  navbarSettings: NavbarSettings;
  setNavbarSettings: (n: NavbarSettings) => void;

  siteSettings: SiteSettings;
  setSiteSettings: (s: SiteSettings) => void;

  // Section Content
  sectionContent: SectionContent;
  setSectionContent: (s: SectionContent) => void;

  // Footer Settings
  footerSettings: FooterSettings;
  setFooterSettings: (f: FooterSettings) => void;

  // Messages System
  messages: ContactMessage[];
  addMessage: (name: string, email: string, message: string) => Promise<boolean>;
  markAsRead: (id: string) => void;
  toggleStar: (id: string) => void;
  archiveMessage: (id: string) => void;
  deleteMessage: (id: string) => void;
  unreadCount: number;

  // Firebase Operations
  saveToFirebase: () => Promise<boolean>;
  discardChanges: () => Promise<boolean>;
  isDirty: boolean;
  isSaving: boolean;
  isLoading: boolean;
  isDataReady: boolean; // true once the initial Firebase load has finished (or failed)
  lastSyncTime: string | null;
}

const AdminContext = createContext<AdminContextType | undefined>(undefined);

export const AdminProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  
  const [primaryColor, setPrimaryColorState] = useState<string>('6 182 212');
  const [profile, setProfileState] = useState<Profile>(DEFAULT_PROFILE);
  const [projects, setProjectsState] = useState<Project[]>(DEFAULT_PROJECTS);
  const [experiences, setExperiencesState] = useState<ExperienceItem[]>(DEFAULT_EXPERIENCES);
  const [techStack, setTechStackState] = useState<TechItem[]>(DEFAULT_TECH_STACK);
  const [socials, setSocialsState] = useState<Social[]>(DEFAULT_SOCIALS);
  const [heroContent, setHeroContentState] = useState<HeroContent>(DEFAULT_HERO);
  const [aboutContent, setAboutContentState] = useState<AboutContent>(DEFAULT_ABOUT);
  const [statsContent, setStatsContentState] = useState<StatsContent>(DEFAULT_STATS);
  const [hobbies, setHobbiesState] = useState<HobbyItem[]>(DEFAULT_HOBBIES);
  const [navbarSettings, setNavbarSettingsState] = useState<NavbarSettings>(DEFAULT_NAVBAR);
  const [siteSettings, setSiteSettingsState] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [sectionContent, setSectionContentState] = useState<SectionContent>(DEFAULT_SECTION_CONTENT);
  const [footerSettings, setFooterSettingsState] = useState<FooterSettings>(DEFAULT_FOOTER);
  const [messages, setMessagesState] = useState<ContactMessage[]>([]);

  // Firebase state
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isDataReady, setIsDataReady] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthChange((user) => {
      setCurrentUser(user);
      setIsLoggedIn(!!user);
      if (user) {
        try { localStorage.setItem(OWNER_FLAG_KEY, '1'); } catch { /* storage unavailable */ }
      }
      setIsAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  type LoadedData = NonNullable<Awaited<ReturnType<typeof loadAllData>>>;

  const applyData = (data: LoadedData) => {
    if (data.profile) {
      const p = data.profile as any;
      setProfileState({ ...p, avatarUrl: resolveAvatarUrl(p.avatarUrl) });
      if (p.heroContent) setHeroContentState(p.heroContent);
      if (p.aboutContent) setAboutContentState(p.aboutContent);
      if (p.statsContent) setStatsContentState(p.statsContent);
      if (p.hobbies) setHobbiesState(p.hobbies);
      if (p.navbarSettings) setNavbarSettingsState(p.navbarSettings);
      if (p.siteSettings) setSiteSettingsState(p.siteSettings);
      if (p.primaryColor) setPrimaryColorState(p.primaryColor);
    }
    if (data.projects && data.projects.length > 0) setProjectsState(data.projects);
    if (data.experiences && data.experiences.length > 0) setExperiencesState(data.experiences);
    if (data.techStack && data.techStack.length > 0) setTechStackState(data.techStack);
    if (data.socials && data.socials.length > 0) setSocialsState(data.socials);
    if (data.sectionContent) setSectionContentState(data.sectionContent);
    if (data.footerSettings) setFooterSettingsState(data.footerSettings);
  };

  // Load from Firebase on mount (PUBLIC DATA)
  useEffect(() => {
    loadAllData()
      .then(data => { if (data) applyData(data); })
      .catch(error => console.error("Error loading from Firebase, using defaults:", error))
      .finally(() => {
        setNeedsBaseline(true);
        setIsDataReady(true);
      });
  }, []);

  // Messages are private: only fetch them once the admin is signed in
  useEffect(() => {
    if (!isLoggedIn) {
      setMessagesState([]);
      return;
    }
    getContactMessages().then(setMessagesState);
  }, [isLoggedIn]);

  // Edits used to be mirrored to localStorage as drafts; clear what older versions left behind
  useEffect(() => {
    ['primaryColor', 'profile', 'projects', 'experiences', 'techStack', 'socials', 'heroContent',
      'aboutContent', 'statsContent', 'hobbies', 'navbarSettings', 'siteSettings', 'sectionContent',
      'footerSettings', 'messages', 'lastSyncTime'].forEach(key => {
      try { localStorage.removeItem(`site_${key}`); } catch { /* storage unavailable */ }
    });
  }, []);

  // Update CSS Variable whenever primaryColor changes
  useEffect(() => {
    document.documentElement.style.setProperty('--primary', primaryColor);
  }, [primaryColor]);

  // Unsaved-changes tracking: compare everything the admin can edit with the last saved/loaded state
  const snapshot = useMemo(() => JSON.stringify({
    primaryColor, profile, projects, experiences, techStack, socials, heroContent, aboutContent,
    statsContent, hobbies, navbarSettings, siteSettings, sectionContent, footerSettings,
  }), [primaryColor, profile, projects, experiences, techStack, socials, heroContent, aboutContent,
    statsContent, hobbies, navbarSettings, siteSettings, sectionContent, footerSettings]);
  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(null);
  const [needsBaseline, setNeedsBaseline] = useState(false);

  // Runs after freshly loaded data has rendered, so the baseline is the loaded state
  useEffect(() => {
    if (!needsBaseline) return;
    setSavedSnapshot(snapshot);
    setNeedsBaseline(false);
  }, [needsBaseline, snapshot]);

  const isDirty = savedSnapshot !== null && snapshot !== savedSnapshot;

  // Unsaved edits live only in memory (also while previewing the site), so warn before a reload or tab close
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const updateProfile = setProfileState;
  const setProjects = setProjectsState;
  const setExperiences = setExperiencesState;
  const setTechStack = setTechStackState;
  const setSocials = setSocialsState;
  const setHeroContent = setHeroContentState;
  const setAboutContent = setAboutContentState;
  const setStatsContent = setStatsContentState;
  const setHobbies = setHobbiesState;
  const setNavbarSettings = setNavbarSettingsState;
  const setSiteSettings = setSiteSettingsState;
  const setSectionContent = setSectionContentState;
  const setFooterSettings = setFooterSettingsState;

  // Messages Functions
  const setMessages = (m: ContactMessage[]) => setMessagesState(m);

  const addMessage = async (name: string, email: string, message: string): Promise<boolean> => {
    const newMessage: ContactMessage = {
      _id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      name,
      email,
      message,
      createdAt: new Date().toISOString(),
      isRead: false,
      isStarred: false,
      isArchived: false,
    };
    const saved = await saveContactMessage(newMessage);
    if (saved) notifyNewMessage({ name, email, message });
    if (saved && isLoggedIn) setMessagesState(prev => [newMessage, ...prev]);
    return saved;
  };

  const markAsRead = (id: string) => {
    setMessages(messages.map(m => m._id === id ? { ...m, isRead: true } : m));
    updateContactMessage(id, { isRead: true }).catch(err => console.error("Error updating message:", err));
  };

  const toggleStar = (id: string) => {
    const msg = messages.find(m => m._id === id);
    if (msg) {
      setMessages(messages.map(m => m._id === id ? { ...m, isStarred: !m.isStarred } : m));
      updateContactMessage(id, { isStarred: !msg.isStarred }).catch(err => console.error("Error updating message:", err));
    }
  };

  const archiveMessage = (id: string) => {
    const msg = messages.find(m => m._id === id);
    if (msg) {
      setMessages(messages.map(m => m._id === id ? { ...m, isArchived: !m.isArchived } : m));
      updateContactMessage(id, { isArchived: !msg.isArchived }).catch(err => console.error("Error updating message:", err));
    }
  };

  const deleteMessage = (id: string) => {
    setMessages(messages.filter(m => m._id !== id));
    deleteContactMessage(id).catch(err => console.error("Error deleting message:", err));
  };

  const unreadCount = messages.filter(m => !m.isRead && !m.isArchived).length;

  // Firebase Operations
  const saveToFirebase = async (): Promise<boolean> => {
    setIsSaving(true);
    const savingSnapshot = snapshot;
    try {
      // Profile'ı Experience formatına dönüştür (Firestore için)
      const profileForFirebase = {
        ...profile,
        heroContent,
        aboutContent,
        statsContent,
        hobbies,
        navbarSettings,
        siteSettings,
        primaryColor,
      };

      const result = await saveAllData({
        profile: profileForFirebase as any,
        projects,
        experiences,
        techStack,
        socials,
        sectionContent,
        footerSettings,
      });

      if (result) {
        setSavedSnapshot(savingSnapshot);
        setLastSyncTime(new Date().toISOString());
      }
      return result;
    } catch (error) {
      console.error('Error saving to Firebase:', error);
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  // Throws away unsaved edits by reloading the saved state from Firebase
  const discardChanges = async (): Promise<boolean> => {
    setIsLoading(true);
    try {
      const data = await loadAllData();
      if (!data) return false;
      applyData(data);
      setNeedsBaseline(true);
      return true;
    } catch (error) {
      console.error('Error loading from Firebase:', error);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async (): Promise<{ success: boolean; error?: string }> => {
    const result = await signInWithGoogle();
    return result;
  };

  const logout = async () => {
    await logOut();
    setCurrentUser(null);
    setIsLoggedIn(false);
  };

  const setPrimaryColor = (color: string) => setPrimaryColorState(color);

  return (
    <AdminContext.Provider value={{
      isLoggedIn, currentUser, loginWithGoogle, logout, isAuthLoading,
      primaryColor, setPrimaryColor,
      profile, updateProfile,
      projects, setProjects,
      experiences, setExperiences,
      techStack, setTechStack,
      socials, setSocials,
      heroContent, setHeroContent,
      aboutContent, setAboutContent,
      statsContent, setStatsContent,
      hobbies, setHobbies,
      navbarSettings, setNavbarSettings,
      siteSettings, setSiteSettings,
      sectionContent, setSectionContent,
      footerSettings, setFooterSettings,
      messages, addMessage, markAsRead, toggleStar, archiveMessage, deleteMessage, unreadCount,
      // Firebase
      saveToFirebase, discardChanges, isDirty, isSaving, isLoading, isDataReady, lastSyncTime
    }}>
      {children}
    </AdminContext.Provider>
  );
};

export const useAdmin = () => {
  const context = useContext(AdminContext);
  if (!context) throw new Error('useAdmin must be used within AdminProvider');
  return context;
};