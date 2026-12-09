import { useState, useEffect, useMemo } from 'react';
import type { DestinationSummary } from './types';
import { api } from './lib/api';
import { DestinationCard } from './components/destinations/DestinationCard';
import { DestinationMap } from './components/destinations/DestinationMap';
import { BiodiversityPanel } from './components/destinations/BiodiversityPanel';
import { EcoImpactTwin } from './components/twin/EcoImpactTwin';
import { LocalDirectory } from './components/directory/LocalDirectory';
import { ImpactPassport } from './components/passport/ImpactPassport';
import { SavedTripsList } from './components/trips/SavedTripsList';
import { MethodologyPage } from './components/methodology/MethodologyPage';
import { AICopilotModal } from './components/copilot/AICopilotModal';
import { AuthModal } from './components/auth/AuthModal';
import { LoginPage } from './components/auth/LoginPage';
import { EcoRouteMark } from './components/ui/brand-mark';
import { Hero3DStage } from './components/ui/hero-3d-stage';
import { NearbyWalk } from './components/ui/nearby-walk-menu';
import { PlaceSearchInput, type PlaceOption } from './components/ui/place-search-input';
import { useScrollReveal } from './lib/useScrollReveal';
import {
  Compass, Map, Award, Search, Store, Menu, X, BookOpen, Bookmark,
  ArrowRight, ArrowLeftRight, LogIn, Sun, Moon, Train, Car,
  User
} from 'lucide-react';

// Authentic Indian Destination Photography Slideshow (100vh Hero)
const HERO_SLIDES = [
  {
    id: 1,
    location: "Hampi, Karnataka",
    co2Saved: "72% lower CO₂ vs flying via Electric Rail",
    imageUrl: "https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=1920&q=80",
    alt: "Hampi boulder temple architecture and Tungabhadra river valley"
  },
  {
    id: 2,
    location: "Alleppey Backwaters, Kerala",
    co2Saved: "64% lower CO₂ vs domestic flight",
    imageUrl: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1920&q=80",
    alt: "Kerala serene waterways and coconut groves"
  },
  {
    id: 3,
    location: "Spiti Valley, Himachal Pradesh",
    co2Saved: "59% lower CO₂ vs private SUV transit",
    imageUrl: "https://images.unsplash.com/photo-1588714477688-cf28a50e94f7?auto=format&fit=crop&w=1920&q=80",
    alt: "High-altitude trans-Himalayan valley and historic monastery"
  },
  {
    id: 4,
    location: "Chand Baori Stepwell, Rajasthan",
    co2Saved: "Historic subterranean water heritage",
    imageUrl: "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1920&q=80",
    alt: "Intricate subterranean geometric stepwell in Rajasthan"
  },
  {
    id: 5,
    location: "Nilgiri Biosphere, Tamil Nadu",
    co2Saved: "81% lower CO₂ via UNESCO Mountain Rail",
    imageUrl: "https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=1920&q=80",
    alt: "Nilgiri tea plantations and mountain railway corridor"
  }
];

const DEPARTURE_HUBS: Record<string, { name: string; lat: number; lng: number }> = {
  "bengaluru": { name: "Bengaluru (Southern Hub)", lat: 12.9716, lng: 77.5946 },
  "delhi": { name: "Delhi NCR (Northern Hub)", lat: 28.6139, lng: 77.2090 },
  "mumbai": { name: "Mumbai (Western Hub)", lat: 19.0760, lng: 72.8777 },
  "kolkata": { name: "Kolkata (Eastern Hub)", lat: 22.5726, lng: 88.3639 },
  "chennai": { name: "Chennai (Coromandel Hub)", lat: 13.0827, lng: 80.2707 },
  "hyderabad": { name: "Hyderabad (Deccan Hub)", lat: 17.3850, lng: 78.4867 },
  "pune": { name: "Pune (Sahyadri Hub)", lat: 18.5204, lng: 73.8567 },
  "kochi": { name: "Kochi (Malabar Hub)", lat: 9.9312, lng: 76.2673 },
  "jaipur": { name: "Jaipur (Aravalli Hub)", lat: 26.9124, lng: 75.7873 },
  "chandigarh": { name: "Chandigarh (Foothills Hub)", lat: 30.7333, lng: 76.7794 },
  "guwahati": { name: "Guwahati (North-East Hub)", lat: 26.1445, lng: 91.7362 }
};

export function App() {
  const [activeTab, setActiveTab] = useState<'home' | 'explore' | 'planner' | 'saved' | 'passport' | 'directory' | 'methodology' | 'login'>('home');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('ecoroute_theme') as 'light' | 'dark') || 'light';
  });

  const [destinations, setDestinations] = useState<DestinationSummary[]>([]);
  const [selectedZone, setSelectedZone] = useState<string>('all');
  const [filteredCategory, setFilteredCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [accessibleOnly, setAccessibleOnly] = useState<boolean>(false);
  const [originPlace, setOriginPlace] = useState<{ name: string; lat: number; lng: number }>({
    name: DEPARTURE_HUBS['bengaluru'].name,
    lat: DEPARTURE_HUBS['bengaluru'].lat,
    lng: DEPARTURE_HUBS['bengaluru'].lng,
  });
  const [selectedDestination, setSelectedDestination] = useState<DestinationSummary | null>(null);
  const [plannerDestination, setPlannerDestination] = useState<DestinationSummary | null>(null);
  const [inspectModalDest, setInspectModalDest] = useState<DestinationSummary | null>(null);
  const [isCopilotOpen, setIsCopilotOpen] = useState<boolean>(false);
  const [copilotInitialPrompt, setCopilotInitialPrompt] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [isNavScrolled, setIsNavScrolled] = useState<boolean>(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  // Slideshow State
  const [currentSlideIndex, setCurrentSlideIndex] = useState<number>(0);

  // Authentication State
  const [currentUser, setCurrentUser] = useState<any | null>(() => {
    try {
      const saved = localStorage.getItem('ecoroute_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);

  // Apply Theme Token
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('ecoroute_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  // Immediate scroll-to-top on tab changes
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [activeTab]);

  useScrollReveal(activeTab);

  const navigateTo = (tab: 'home' | 'explore' | 'planner' | 'saved' | 'passport' | 'directory' | 'methodology' | 'login') => {
    setActiveTab(tab);
    setIsMobileMenuOpen(false);
    setIsUserMenuOpen(false);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  // Nav Scroll Listener
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 40) {
        setIsNavScrolled(true);
      } else {
        setIsNavScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Slide Auto-Transition Timer (Ken Burns)
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 7000);
    return () => clearInterval(timer);
  }, []);

  // Telemetry Route State
  const [routeData, setRouteData] = useState<{
    distanceKm?: number;
    durationMins?: number;
    routeCoords?: [number, number][];
    isRoadVerified?: boolean;
  }>({});
  const [exploreRouteFilter, setExploreRouteFilter] = useState<'all' | 'fastest' | 'economical' | 'greenest'>('all');

  // Load destinations from backend registry
  const loadDestinations = async () => {
    setLoading(true);
    try {
      const cat = filteredCategory === 'all' ? undefined : filteredCategory;
      const data = await api.getDestinations(cat, searchQuery || undefined, accessibleOnly);
      setDestinations(data);
      if (data.length > 0 && !selectedDestination) {
        setSelectedDestination(data[0]);
      }
    } catch (err) {
      console.error("Error loading destinations:", err);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadDestinations();
  }, [filteredCategory, accessibleOnly]);

  // Fetch OpenRouteService road coordinates
  useEffect(() => {
    const currentDest = selectedDestination;
    if (!currentDest) return;

    async function fetchLiveRoute() {
      if (!currentDest) return;
      try {
        const est = await api.estimateRoute({
          origin_name: originPlace.name,
          dest_name: currentDest.name,
          origin_lat: originPlace.lat,
          origin_lng: originPlace.lng,
          dest_lat: currentDest.latitude,
          dest_lng: currentDest.longitude,
          mode: 'petrol_car',
          is_return: false
        });
        setRouteData({
          distanceKm: est.distance_km,
          durationMins: est.duration_minutes,
          routeCoords: (est.route_coordinates as [number, number][]) || [],
          isRoadVerified: est.is_road_network_route
        });
      } catch (e) {
        console.error("Failed to estimate road route:", e);
      }
    }

    fetchLiveRoute();
  }, [selectedDestination, originPlace]);

  const handlePlanTrip = (dest: DestinationSummary) => {
    setPlannerDestination(dest);
    setActiveTab('planner');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLaunchCopilot = (customPrompt?: string) => {
    setCopilotInitialPrompt(customPrompt || '');
    setIsCopilotOpen(true);
  };

  const isInZone = (stateRaw: string, zone: string) => {
    const state = stateRaw.toLowerCase();
    if (zone === 'north') return ['uttarakhand', 'himachal pradesh', 'ladakh', 'jammu & kashmir'].includes(state);
    if (zone === 'south') return ['karnataka', 'kerala', 'tamil nadu', 'goa', 'andhra pradesh'].includes(state);
    if (zone === 'central') return ['madhya pradesh', 'rajasthan', 'maharashtra', 'gujarat'].includes(state);
    if (zone === 'east') return ['assam', 'meghalaya', 'west bengal', 'sikkim', 'arunachal pradesh', 'odisha'].includes(state);
    return true;
  };

  const displayedDestinations = destinations.filter(d => {
    if (selectedZone !== 'all' && !isInZone(d.state, selectedZone)) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return (
        d.name.toLowerCase().includes(q) ||
        d.state.toLowerCase().includes(q) ||
        d.region.toLowerCase().includes(q) ||
        d.primary_category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const currentHub = originPlace;
  const stableHubCoords = useMemo<[number, number]>(
    () => [currentHub.lat, currentHub.lng],
    [currentHub.lat, currentHub.lng]
  );
  const quickHubOptions: PlaceOption[] = useMemo(
    () =>
      Object.values(DEPARTURE_HUBS).map((h) => ({
        name: h.name,
        subtitle: 'India Transit Hub',
        lat: h.lat,
        lng: h.lng,
        source: 'hub',
      })),
    []
  );
  const quickDestOptions: PlaceOption[] = useMemo(
    () =>
      destinations.map((d) => ({
        name: d.name,
        subtitle: `${d.state} · ${d.primary_category}`,
        lat: d.latitude,
        lng: d.longitude,
        source: 'destination',
        destination_id: d.id,
      })),
    [destinations]
  );

  return (
    <div className="app-shell">
      {/* 64px Slim Top Bar: Transparent over hero, solid after scroll or on feature pages */}
      <header className={`top-nav ${isNavScrolled || activeTab !== 'home' ? 'nav-scrolled' : ''}`}>
        <div className="nav-container">
          {/* Left: Wordmark + Small Leaf Icon */}
          <a
            href="#"
            onClick={(e) => { e.preventDefault(); navigateTo('home'); }}
            className="nav-brand"
          >
            <EcoRouteMark className="nav-brand-leaf" size={24} />
            <span>EcoRoute</span>
          </a>

          {/* Centre: Text Links Only with 2px Active Underline */}
          <nav className="nav-menu">
            <button
              onClick={() => navigateTo('explore')}
              className={`nav-item-btn ${activeTab === 'explore' ? 'active' : ''}`}
            >
              Explore
            </button>
            <button
              onClick={() => navigateTo('planner')}
              className={`nav-item-btn ${activeTab === 'planner' ? 'active' : ''}`}
            >
              Simulator
            </button>
            <button
              onClick={() => navigateTo('passport')}
              className={`nav-item-btn ${activeTab === 'passport' ? 'active' : ''}`}
            >
              Passport
            </button>
            <button
              onClick={() => navigateTo('directory')}
              className={`nav-item-btn ${activeTab === 'directory' ? 'active' : ''}`}
            >
              Directory
            </button>
            <button
              onClick={() => navigateTo('methodology')}
              className={`nav-item-btn ${activeTab === 'methodology' ? 'active' : ''}`}
            >
              Methodology
            </button>
          </nav>

          {/* Right Action Suite: Theme Toggle, Outlined Trip Assistant, Single Primary CTA, Account */}
          <div className="nav-actions">
            {/* Sun / Moon Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="theme-toggle-btn"
              title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
              aria-label="Toggle Theme"
            >
              {theme === 'light' ? <Moon size={18} strokeWidth={1.5} /> : <Sun size={18} strokeWidth={1.5} />}
            </button>

            {/* Outlined Plan My Trip Button (Desktop/Tablet) */}
            <button
              onClick={() => navigateTo('planner')}
              className="btn-outline-nav nav-plan-btn"
              style={{ height: '44px', padding: '0 18px', fontSize: '0.86rem' }}
            >
              Plan my trip
            </button>

            {/* User Profile / Login Link */}
            {currentUser ? (
              <div style={{ position: 'relative' }}>
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--color-ink)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.88rem',
                    fontWeight: 600
                  }}
                  aria-label="Account Menu"
                >
                  {currentUser.full_name ? currentUser.full_name[0].toUpperCase() : <User size={18} strokeWidth={1.5} />}
                </button>

                {isUserMenuOpen && (
                  <div
                    className="editorial-card"
                    style={{
                      position: 'absolute',
                      top: '48px',
                      right: 0,
                      width: '240px',
                      padding: '16px',
                      zIndex: 200,
                      backgroundColor: 'var(--bg-surface)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--color-ink)' }}>{currentUser.full_name}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--color-ink-muted)' }}>{currentUser.email}</div>
                      {currentUser.is_admin && (
                        <span style={{
                          display: 'inline-block',
                          marginTop: '6px',
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          letterSpacing: '0.04em',
                          textTransform: 'uppercase',
                          backgroundColor: 'var(--color-primary-tint)',
                          color: 'var(--color-primary)',
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-sm)'
                        }}>
                          Admin Access
                        </span>
                      )}
                    </div>
                    <div style={{ borderTop: '1px solid var(--border-hairline)', paddingTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <button
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          setActiveTab('saved');
                        }}
                        className="btn-tertiary"
                        style={{ height: '34px', justifyContent: 'flex-start', padding: '0 8px', fontSize: '0.84rem' }}
                      >
                        Saved Itineraries
                      </button>
                      <button
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          setActiveTab('login');
                        }}
                        className="btn-tertiary"
                        style={{ height: '34px', justifyContent: 'flex-start', padding: '0 8px', fontSize: '0.84rem' }}
                      >
                        Profile Account
                      </button>
                      <button
                        onClick={() => {
                          localStorage.removeItem('ecoroute_token');
                          localStorage.removeItem('ecoroute_user');
                          setCurrentUser(null);
                          setIsUserMenuOpen(false);
                        }}
                        className="btn-tertiary"
                        style={{ height: '34px', justifyContent: 'flex-start', padding: '0 8px', fontSize: '0.84rem', color: 'var(--color-terracotta)' }}
                      >
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={() => navigateTo('login')}
                className="btn-secondary"
                style={{ height: '44px', padding: '0 14px', fontSize: '0.86rem' }}
              >
                <LogIn size={15} strokeWidth={1.5} />
                <span>Sign In</span>
              </button>
            )}

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="theme-toggle-btn mobile-menu-trigger"
              aria-label="Open navigation menu"
            >
              <Menu size={18} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Router */}
      <main className={`main-content ${activeTab !== 'home' ? 'page-offset' : ''}`}>
        {/* =========================================================================
            1. HOME / CINEMATIC FULLSCREEN LANDING PAGE
            ========================================================================= */}
        {activeTab === 'home' && (
          <div>
            {/* HERO: 3D Depth Stage with Pointer Tilt, Scroll Parallax & Word-by-Word Rise */}
            <Hero3DStage
              slides={HERO_SLIDES}
              currentSlideIndex={currentSlideIndex}
              onSelectSlide={setCurrentSlideIndex}
              onPlanTrip={() => {
                setActiveTab('planner');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onScrollToIntro={() => {
                const el = document.getElementById('editorial-intro');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
            />

            {/* 1. INTRO: Centered Statement */}
            <section id="editorial-intro" className="editorial-section">
              <div className="content-container">
                <div data-reveal="" style={{ maxWidth: '820px', margin: '0 auto', textAlign: 'center' }}>
                  <span className="eyebrow">A Considered Approach</span>
                  <h2 style={{ fontSize: 'clamp(2.2rem, 4vw, 3.2rem)', margin: '16px 0 20px', lineHeight: 1.2 }}>
                    Every journey has a footprint - we make it <span className="italic-accent">visible</span>
                  </h2>
                  <p style={{ fontSize: '1.1rem', lineHeight: 1.7, margin: '0 auto', maxWidth: '62ch' }}>
                    India's rail network is one of the world's most extensive electrified transit systems. By pairing empirical highway geometries with verified Central Electricity Authority grid factors, EcoRoute provides transparent carbon accounting for conscious travellers.
                  </p>
                </div>
              </div>
            </section>

            {/* 1B. INTERACTIVE SCROLL-ANIMATED CORRIDOR WALK */}
            <NearbyWalk
              key={theme}
              origin="EcoRoute"
              hint="Plan anywhere using EcoRoute"
              defaultTheme={theme === 'dark' ? 'night' : 'classic'}
              places={[
                { id: 'botanical', name: 'Monuments', km: 1.2, walkMinutes: 15 },
                { id: 'rail', name: 'Museums', km: 2.4, walkMinutes: 28 },
                { id: 'checkpost', name: 'Temples', km: 3.1, walkMinutes: 36 },
                { id: 'homestay', name: 'Homestays', km: 4.0, walkMinutes: 48 },
                { id: 'ridge', name: 'Scenery', km: 5.2, walkMinutes: 60 },
              ]}
            />

            {/* 2. FEATURES: 3 Alternating Editorial Feature Blocks (Photo on one side, text on the other) */}
            <section className="editorial-section" style={{ backgroundColor: 'var(--bg-surface-warm)' }}>
              <div className="content-container">
                {/* Feature 1: Eco-Twin Simulator (Photo Left, Text Right) */}
                <div className="feature-alternating-row" data-reveal="">
                  <div className="feature-alternating-photo">
                    <img
                      src="https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=1000&q=80"
                      alt="Nilgiri Mountain Railway corridor"
                      loading="lazy"
                    />
                  </div>
                  <div className="feature-alternating-content">
                    <span className="eyebrow">Simulation Engine</span>
                    <h2 style={{ fontSize: 'clamp(1.8rem, 3vw, 2.4rem)' }}>
                      Compare train, bus and flight <span className="italic-accent">emissions</span>
                    </h2>
                    <p style={{ fontSize: '1.02rem', lineHeight: 1.65 }}>
                      Model empirical transit emissions for popular journeys and substitute high-disturbance destinations with verified ecological twins.
                    </p>
                    <p style={{ fontSize: '0.95rem', color: 'var(--color-ink-muted)' }}>
                      Our dual pkm and vkm calculation engine reveals real-world carbon reductions of up to 81% when traveling by electrified rail.
                    </p>
                    <div style={{ marginTop: '8px' }}>
                      <button
                        onClick={() => {
                          setActiveTab('planner');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="btn-secondary"
                      >
                        <span>Launch Simulator</span>
                        <ArrowRight size={14} strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Feature 2: Impact Passport (Text Left, Photo Right) */}
                <div className="feature-alternating-row" data-reveal="">
                  <div className="feature-alternating-content">
                    <span className="eyebrow">Participation Ledger</span>
                    <h2 style={{ fontSize: 'clamp(1.8rem, 3vw, 2.4rem)' }}>
                      A verified record of responsible <span className="italic-accent">travel choices</span>
                    </h2>
                    <p style={{ fontSize: '1.02rem', lineHeight: 1.65 }}>
                      Log verifiable electric train tickets, clean water refills, and certified community homestay stays in your digital field passport.
                    </p>
                    <p style={{ fontSize: '0.95rem', color: 'var(--color-ink-muted)' }}>
                      Participation points recognize mindful travel practices without inflating claims into purchased carbon offset credits.
                    </p>
                    <div style={{ marginTop: '8px' }}>
                      <button
                        onClick={() => {
                          setActiveTab('passport');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="btn-secondary"
                      >
                        <span>Explore Impact Passport</span>
                        <ArrowRight size={14} strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                  <div className="feature-alternating-photo">
                    <img
                      src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1000&q=80"
                      alt="Refillable water point and mountain trail"
                      loading="lazy"
                    />
                  </div>
                </div>

                {/* Feature 3: Local Directory (Photo Left, Text Right) */}
                <div className="feature-alternating-row" data-reveal="">
                  <div className="feature-alternating-photo">
                    <img
                      src="https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=80"
                      alt="Local organic farm homestay"
                      loading="lazy"
                    />
                  </div>
                  <div className="feature-alternating-content">
                    <span className="eyebrow">Grassroots Economy</span>
                    <h2 style={{ fontSize: 'clamp(1.8rem, 3vw, 2.4rem)' }}>
                      Verified local stays and <span className="italic-accent">cafés</span>
                    </h2>
                    <p style={{ fontSize: '1.02rem', lineHeight: 1.65 }}>
                      Direct tourism expenditure to indigenous guides, family-operated organic homestays, and free water refill points.
                    </p>
                    <p style={{ fontSize: '0.95rem', color: 'var(--color-ink-muted)' }}>
                      Every listed enterprise is audited for verified plastic reduction, solar water heating, and direct community wage retention.
                    </p>
                    <div style={{ marginTop: '8px' }}>
                      <button
                        onClick={() => {
                          setActiveTab('directory');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="btn-secondary"
                      >
                        <span>Browse Directory</span>
                        <ArrowRight size={14} strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 3. FEATURED JOURNEYS: 4 Tall Destination Cards with Route Mode Icons */}
            <section className="editorial-section">
              <div className="content-container">
                <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px' }}>
                  <div>
                    <span className="eyebrow">Curated Subcontinent Routes</span>
                    <h2 className="section-title">
                      Featured low-carbon <span className="italic-accent">journeys</span>
                    </h2>
                  </div>
                  <button
                    onClick={() => {
                      setActiveTab('explore');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="btn-tertiary"
                  >
                    <span>Browse all destinations</span>
                    <ArrowRight size={14} strokeWidth={1.5} />
                  </button>
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '24px'
                }}>
                  {/* Journey 1 */}
                  <div className="editorial-card" style={{ display: 'flex', flexDirection: 'column' }}>
                    <div style={{ height: '280px', overflow: 'hidden' }}>
                      <img
                        src="https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=800&q=80"
                        alt="Nilgiri Mountain Rail"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        loading="lazy"
                      />
                    </div>
                    <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="co2-comparison-chip">
                          <Train size={12} strokeWidth={1.5} /> -81% CO₂ vs flight
                        </span>
                        <span style={{ fontSize: '0.78rem', color: 'var(--color-ink-muted)' }}>Tamil Nadu</span>
                      </div>
                      <h3 style={{ fontSize: '1.2rem' }}>Nilgiri Heritage Mountain Rail</h3>
                      <p style={{ fontSize: '0.86rem', color: 'var(--color-ink-muted)', lineHeight: 1.5 }}>
                        Ascend through UNESCO mountain rail tracks into high-elevation tea plantations with zero wildlife disturbance.
                      </p>
                      <button
                        onClick={() => {
                          const found = destinations.find(d => d.name.includes("Ooty"));
                          if (found) handlePlanTrip(found);
                          else handleLaunchCopilot("3 day trip to ooty via electric rail");
                        }}
                        className="btn-secondary"
                        style={{ marginTop: 'auto', height: '36px', fontSize: '0.82rem' }}
                      >
                        Plan Journey
                      </button>
                    </div>
                  </div>

                  {/* Journey 2 */}
                  <div className="editorial-card" style={{ display: 'flex', flexDirection: 'column' }}>
                    <div style={{ height: '280px', overflow: 'hidden' }}>
                      <img
                        src="https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=800&q=80"
                        alt="Hampi Stone Monoliths"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        loading="lazy"
                      />
                    </div>
                    <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="co2-comparison-chip">
                          <Train size={12} strokeWidth={1.5} /> -72% CO₂ vs flight
                        </span>
                        <span style={{ fontSize: '0.78rem', color: 'var(--color-ink-muted)' }}>Karnataka</span>
                      </div>
                      <h3 style={{ fontSize: '1.2rem' }}>Hampi Vijayanagara Corridor</h3>
                      <p style={{ fontSize: '0.86rem', color: 'var(--color-ink-muted)', lineHeight: 1.5 }}>
                        Direct overnight electric express from Bengaluru. Explore boulder valleys on cycle paths.
                      </p>
                      <button
                        onClick={() => {
                          const found = destinations.find(d => d.name.includes("Hampi"));
                          if (found) handlePlanTrip(found);
                          else handleLaunchCopilot("Trip to Hampi via South Western Railway");
                        }}
                        className="btn-secondary"
                        style={{ marginTop: 'auto', height: '36px', fontSize: '0.82rem' }}
                      >
                        Plan Journey
                      </button>
                    </div>
                  </div>

                  {/* Journey 3 */}
                  <div className="editorial-card" style={{ display: 'flex', flexDirection: 'column' }}>
                    <div style={{ height: '280px', overflow: 'hidden' }}>
                      <img
                        src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80"
                        alt="Kaas Plateau"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        loading="lazy"
                      />
                    </div>
                    <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="co2-comparison-chip">
                          <Car size={12} strokeWidth={1.5} /> -65% CO₂ via Carpool EV
                        </span>
                        <span style={{ fontSize: '0.78rem', color: 'var(--color-ink-muted)' }}>Maharashtra</span>
                      </div>
                      <h3 style={{ fontSize: '1.2rem' }}>Kaas UNESCO Plateau of Flowers</h3>
                      <p style={{ fontSize: '0.86rem', color: 'var(--color-ink-muted)', lineHeight: 1.5 }}>
                        Seasonal wildflower ecosystem with strict daily visitor quotas and solar charging hubs along the Sahyadri route.
                      </p>
                      <button
                        onClick={() => {
                          const found = destinations.find(d => d.name.includes("Kaas"));
                          if (found) handlePlanTrip(found);
                          else handleLaunchCopilot("Weekend trip to Kaas Plateau via carpool EV");
                        }}
                        className="btn-secondary"
                        style={{ marginTop: 'auto', height: '36px', fontSize: '0.82rem' }}
                      >
                        Plan Journey
                      </button>
                    </div>
                  </div>

                  {/* Journey 4 */}
                  <div className="editorial-card" style={{ display: 'flex', flexDirection: 'column' }}>
                    <div style={{ height: '280px', overflow: 'hidden' }}>
                      <img
                        src="https://images.unsplash.com/photo-1588714477688-cf28a50e94f7?auto=format&fit=crop&w=800&q=80"
                        alt="Spiti Valley"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        loading="lazy"
                      />
                    </div>
                    <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="co2-comparison-chip">
                          <Train size={12} strokeWidth={1.5} /> -59% CO₂ via Coach
                        </span>
                        <span style={{ fontSize: '0.78rem', color: 'var(--color-ink-muted)' }}>Himachal</span>
                      </div>
                      <h3 style={{ fontSize: '1.2rem' }}>Spiti Trans-Himalayan Valley</h3>
                      <p style={{ fontSize: '0.86rem', color: 'var(--color-ink-muted)', lineHeight: 1.5 }}>
                        High-altitude cold desert journey supporting traditional mud-brick homestays and zero plastic bottles.
                      </p>
                      <button
                        onClick={() => {
                          const found = destinations.find(d => d.name.includes("Spiti"));
                          if (found) handlePlanTrip(found);
                          else handleLaunchCopilot("Trekking and nature trip to Spiti Valley");
                        }}
                        className="btn-secondary"
                        style={{ marginTop: 'auto', height: '36px', fontSize: '0.82rem' }}
                      >
                        Plan Journey
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 4. TRUST: Two-Column Block "Honest numbers, no greenwashing" */}
            <section className="editorial-section" style={{ backgroundColor: 'var(--bg-surface-warm)' }}>
              <div className="content-container">
                <div className="home-twin-teaser-grid">
                  <div>
                    <span className="eyebrow">Scientific Rigor</span>
                    <h2 style={{ fontSize: 'clamp(2rem, 3.5vw, 2.8rem)', marginBottom: '16px' }}>
                      Honest numbers, <br />
                      <span className="italic-accent">no greenwashing</span>
                    </h2>
                    <p style={{ fontSize: '1.02rem', lineHeight: 1.65, marginBottom: '24px' }}>
                      We do not invent statistics, fabricate traveler counts, or sell paper carbon offsets. Every transit estimate is reproducible from public grid data and highway graphs.
                    </p>
                    <button
                      onClick={() => navigateTo('methodology')}
                      className="btn-secondary"
                    >
                      <span>Read our methodology</span>
                      <ArrowRight size={14} strokeWidth={1.5} />
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    <div className="editorial-card" style={{ padding: '24px' }}>
                      <h4 style={{ fontSize: '1.1rem', marginBottom: '6px' }}>
                        1. OpenRouteService Highway Graphs
                      </h4>
                      <p style={{ fontSize: '0.88rem', color: 'var(--color-ink-muted)', lineHeight: 1.6 }}>
                        True turn-by-turn road distance across national highways, mountain passes, and ghat curves, eliminating straight-line detour guesswork.
                      </p>
                    </div>

                    <div className="editorial-card" style={{ padding: '24px' }}>
                      <h4 style={{ fontSize: '1.1rem', marginBottom: '6px' }}>
                        2. Central Electricity Authority Baseline v19.0
                      </h4>
                      <p style={{ fontSize: '0.88rem', color: 'var(--color-ink-muted)', lineHeight: 1.6 }}>
                        Indian electric rail and EV charging factors correspond to the audited 0.716 kg CO₂/kWh national grid emission factor.
                      </p>
                    </div>

                    <div className="editorial-card" style={{ padding: '24px' }}>
                      <h4 style={{ fontSize: '1.1rem', marginBottom: '6px' }}>
                        3. Wildlife Institute of India Sanctuary Buffers
                      </h4>
                      <p style={{ fontSize: '0.88rem', color: 'var(--color-ink-muted)', lineHeight: 1.6 }}>
                        Routes through 104 National Parks and tiger corridor buffer zones are checked for night-traffic curfews and conservation advisories.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 5. CLOSING CTA: Full-Width Photo Band */}
            <section
              className="closing-cta-band"
              style={{
                backgroundImage: "url('https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1920&q=85')"
              }}
            >
              <div className="closing-cta-overlay" />
              <div className="closing-cta-content">
                <span className="eyebrow" style={{ color: '#8FB59A', margin: 0 }}>
                  A REFINED TRAVEL COMPANION
                </span>
                <h2 style={{ fontSize: 'clamp(2.4rem, 4.5vw, 3.4rem)', color: '#FFFFFF', lineHeight: 1.15 }}>
                  Your next trip, <span className="italic-accent" style={{ color: '#8FB59A' }}>a little lighter</span>
                </h2>
                <p style={{ color: '#E4DDD0', fontSize: '1.05rem', lineHeight: 1.65 }}>
                  Plan low-carbon itineraries across the Indian subcontinent around electric rail corridors, protected sanctuaries, and verified local stays.
                </p>
                <button
                  onClick={() => {
                    setActiveTab('planner');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="btn-primary"
                  style={{ height: '48px', padding: '0 28px', fontSize: '0.96rem', marginTop: '8px' }}
                >
                  <span>Plan my trip</span>
                  <ArrowRight size={16} strokeWidth={1.5} />
                </button>
              </div>
            </section>
          </div>
        )}

        {/* =========================================================================
            2. DEDICATED EXPLORE INDIA PAGE (Registry Browser & Interactive Map)
            ========================================================================= */}
        {activeTab === 'explore' && (
          <div className="content-container page-section-pad">
            {/* Header */}
            <div style={{ marginBottom: '32px' }}>
              <span className="eyebrow">Verified Subcontinent Registry</span>
              <h1 style={{ fontSize: 'clamp(2.2rem, 4vw, 3.2rem)' }}>
                Explore India's <span className="italic-accent">Eco-Destinations</span>
              </h1>
              <p style={{ marginTop: '8px', fontSize: '1.05rem' }}>
                Search any Indian city or explore {destinations.length} verified eco-destinations. Compare Fastest, Economical, and Greenest routes live.
              </p>
            </div>

            {/* Google Maps / MakeMyTrip Style From -> To Search Bar */}
            <div
              className="editorial-card"
              style={{ padding: '20px 24px', marginBottom: '32px', overflow: 'visible', position: 'relative', zIndex: 50 }}
            >
              <div className="route-search-bar">
                <PlaceSearchInput
                  label="From (Origin City or Station)"
                  value={originPlace.name}
                  placeholder="Search origin city (e.g. Pune, Jaipur, Kochi)"
                  quickPlaces={quickHubOptions}
                  icon="origin"
                  onSelect={(p) => setOriginPlace({ name: p.name, lat: p.lat, lng: p.lng })}
                />

                <button
                  type="button"
                  title="Swap origin and destination"
                  aria-label="Swap origin and destination"
                  className="btn-secondary"
                  style={{ width: '44px', padding: 0, height: '44px' }}
                  onClick={() => {
                    if (!selectedDestination) return;
                    const prevOrigin = originPlace;
                    setOriginPlace({
                      name: selectedDestination.name,
                      lat: selectedDestination.latitude,
                      lng: selectedDestination.longitude,
                    });
                    setSearchQuery(prevOrigin.name);
                  }}
                >
                  <ArrowLeftRight size={15} strokeWidth={1.6} />
                </button>

                <PlaceSearchInput
                  label="To (Search Any Place or Destination)"
                  value={searchQuery}
                  placeholder="e.g. Ooty, Ziro, Alleppey, Udaipur..."
                  quickPlaces={quickDestOptions}
                  icon="dest"
                  onTextChange={(val) => setSearchQuery(val)}
                  onSelect={(p) => {
                    if (p.destination_id) {
                      const matched = destinations.find((d) => d.id === p.destination_id);
                      if (matched) {
                        setSelectedDestination(matched);
                        setSearchQuery('');
                        return;
                      }
                    }
                    setSearchQuery(p.name);
                    setSelectedDestination({
                      id: -1,
                      name: p.name,
                      slug: 'custom-place',
                      state: 'India',
                      region: p.subtitle,
                      latitude: p.lat,
                      longitude: p.lng,
                      short_description: `Custom route point: ${p.subtitle}`,
                      primary_category: 'Custom Route',
                      estimated_entry_cost_inr: null,
                      accessibility_features: 'Standard transit access',
                      is_accessible: true,
                      is_closed: false,
                      closure_reason: null,
                      image_url: null,
                      image_attribution: null,
                      verification_status: 'Live Map Geocoded',
                    });
                  }}
                />

                {/* Wheelchair / Gentle Gradient Switch */}
                <div style={{ display: 'flex', alignItems: 'center', height: '44px', paddingLeft: '6px' }}>
                  <label
                    className="field-switch-wrap"
                    onClick={() => setAccessibleOnly(!accessibleOnly)}
                  >
                    <div className={`field-switch ${accessibleOnly ? 'active' : ''}`}>
                      <div className="field-switch-thumb" />
                    </div>
                    <span style={{ fontSize: '0.84rem', fontWeight: 500, color: 'var(--color-ink)' }}>
                      Accessible
                    </span>
                  </label>
                </div>
              </div>

              {/* Geographic Zone Buttons */}
              <div style={{ marginTop: '18px', paddingTop: '16px', borderTop: '1px solid var(--border-hairline)' }}>
                <label className="field-label" style={{ marginBottom: '8px', display: 'block' }}>
                  Subcontinent Geographic Region
                </label>
                <div className="segmented-control" style={{ overflowX: 'auto', width: '100%' }}>
                  {[
                    { id: 'all', label: `All India (${destinations.length})` },
                    { id: 'north', label: `Himalayas & North (${destinations.filter(d => isInZone(d.state, 'north')).length})` },
                    { id: 'south', label: `Western Ghats & South (${destinations.filter(d => isInZone(d.state, 'south')).length})` },
                    { id: 'central', label: `Central Corridors (${destinations.filter(d => isInZone(d.state, 'central')).length})` },
                    { id: 'east', label: `East & Delta (${destinations.filter(d => isInZone(d.state, 'east')).length})` }
                  ].map(zone => (
                    <button
                      key={zone.id}
                      onClick={() => setSelectedZone(zone.id)}
                      className={`segmented-btn ${selectedZone === zone.id ? 'active' : ''}`}
                    >
                      {zone.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Landscape Category Filter */}
              <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid var(--border-hairline)' }}>
                <label className="field-label" style={{ marginBottom: '8px', display: 'block' }}>
                  Landscape Terrain Category
                </label>
                <div className="segmented-control" style={{ overflowX: 'auto', width: '100%' }}>
                  {[
                    { id: 'all', label: 'All Terrains' },
                    { id: 'Nature', label: 'Rainforest & Nature' },
                    { id: 'Trekking', label: 'Mountain Trails' },
                    { id: 'Wildlife', label: 'Wildlife Corridors' },
                    { id: 'Cultural heritage', label: 'Heritage' },
                    { id: 'Waterfalls', label: 'Waterways & Lakes' }
                  ].map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => setFilteredCategory(cat.id)}
                      className={`segmented-btn ${filteredCategory === cat.id ? 'active' : ''}`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Split View: Left Destination Cards Grid, Right Interactive Sticky Map */}
            <div className="explore-split-grid">
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--color-ink)' }}>
                    {displayedDestinations.length} Verified Destinations
                  </span>
                  <span style={{ fontSize: '0.78rem', color: 'var(--color-primary)', fontWeight: 600 }}>
                    ● OpenRouteService Road Verified
                  </span>
                </div>

                {loading ? (
                  <div className="editorial-card" style={{ padding: '60px', textAlign: 'center', color: 'var(--color-ink-muted)' }}>
                    Retrieving verified pan-India destinations...
                  </div>
                ) : displayedDestinations.length === 0 ? (
                  <div className="editorial-card" style={{ padding: '48px', textAlign: 'center' }}>
                    <h3>No destinations matched your criteria</h3>
                    <p style={{ marginTop: '8px' }}>
                      Try clearing the search query or switching to "All India".
                    </p>
                  </div>
                ) : (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
                    gap: '20px'
                  }}>
                    {displayedDestinations.map(dest => (
                      <DestinationCard
                        key={dest.id}
                        destination={dest}
                        onSelect={(d) => {
                          setSelectedDestination(d);
                          setInspectModalDest(d);
                        }}
                        onPlanTrip={handlePlanTrip}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Right Column: Sticky Interactive Leaflet Map */}
              <div style={{ position: 'sticky', top: '88px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="editorial-card" style={{ padding: '4px', overflow: 'hidden' }}>
                  <DestinationMap
                    destinations={displayedDestinations}
                    selectedDestination={selectedDestination}
                    onSelectDestination={(d) => setSelectedDestination(d)}
                    destName={selectedDestination?.name}
                    distanceKm={routeData.distanceKm}
                    roadDurationMins={routeData.durationMins}
                    originName={currentHub.name}
                    originCoords={stableHubCoords}
                    routeCoords={routeData.routeCoords}
                    isRoadVerified={routeData.isRoadVerified}
                    activeRouteType={exploreRouteFilter}
                    onRouteChange={(r) => setExploreRouteFilter(r)}
                  />
                </div>

                {selectedDestination && (
                  <div className="editorial-card" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--color-primary)', fontWeight: 600 }}>
                        Active Corridor • from {currentHub.name.split(' ')[0]}
                      </div>
                      <h4 style={{ fontSize: '1.05rem', margin: '2px 0' }}>{selectedDestination.name}</h4>
                      <span style={{ fontSize: '0.8rem', color: 'var(--color-ink-muted)' }}>
                        {selectedDestination.region}, {selectedDestination.state} • {routeData.distanceKm ? `${routeData.distanceKm} km` : 'Computing...'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => setInspectModalDest(selectedDestination)}
                        className="btn-secondary"
                        style={{ height: '36px', padding: '0 12px', fontSize: '0.8rem' }}
                      >
                        Guards
                      </button>
                      <button
                        onClick={() => handlePlanTrip(selectedDestination)}
                        className="btn-primary"
                        style={{ height: '36px', padding: '0 14px', fontSize: '0.8rem' }}
                      >
                        Plan Trip
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            3. DEDICATED ECO-TWIN SIMULATOR PAGE
            ========================================================================= */}
        {activeTab === 'planner' && (
          <EcoImpactTwin
            destinations={destinations}
            initialDestination={plannerDestination}
            onTripSaved={() => {}}
          />
        )}

        {/* =========================================================================
            4. DEDICATED IMPACT PASSPORT PAGE
            ========================================================================= */}
        {activeTab === 'passport' && (
          <ImpactPassport />
        )}

        {/* =========================================================================
            5. DEDICATED LOCAL DIRECTORY PAGE
            ========================================================================= */}
        {activeTab === 'directory' && (
          <LocalDirectory />
        )}

        {/* =========================================================================
            6. DEDICATED METHODOLOGY PAGE
            ========================================================================= */}
        {activeTab === 'methodology' && (
          <MethodologyPage />
        )}

        {/* =========================================================================
            7. DEDICATED LOGIN & AUTHENTICATION PAGE
            ========================================================================= */}
        {activeTab === 'login' && (
          <LoginPage
            currentUser={currentUser}
            onLoginSuccess={(user) => setCurrentUser(user)}
            onLogout={() => {
              localStorage.removeItem('ecoroute_token');
              localStorage.removeItem('ecoroute_user');
              setCurrentUser(null);
            }}
            onNavigateHome={() => setActiveTab('home')}
          />
        )}

        {/* =========================================================================
            8. DEDICATED SAVED TRIPS PAGE
            ========================================================================= */}
        {activeTab === 'saved' && (
          <div className="content-container page-section-pad">
            <SavedTripsList onPlanNew={() => setActiveTab('planner')} />
          </div>
        )}
      </main>

      {/* Environmental Guard Modal */}
      {inspectModalDest && (
        <BiodiversityPanel
          destination={inspectModalDest}
          onClose={() => setInspectModalDest(null)}
          onPlanTrip={(d) => {
            setInspectModalDest(null);
            handlePlanTrip(d);
          }}
        />
      )}

      {/* Trip Assistant Slide-Over Drawer */}
      <AICopilotModal
        isOpen={isCopilotOpen}
        onClose={() => setIsCopilotOpen(false)}
        initialPrompt={copilotInitialPrompt}
        onApplyToPlanner={(destName, _mode) => {
          const found = destinations.find(d => d.name.toLowerCase().includes(destName.toLowerCase()));
          if (found) {
            handlePlanTrip(found);
          }
        }}
      />

      {/* Auth Modal for Quick Popups */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        currentUser={currentUser}
        onLoginSuccess={(user) => {
          setCurrentUser(user);
        }}
        onLogout={() => {
          localStorage.removeItem('ecoroute_token');
          localStorage.removeItem('ecoroute_user');
          setCurrentUser(null);
        }}
      />

      {/* Editorial Slim Footer */}
      <footer className="editorial-footer">
        <div className="content-container">
          <div className="footer-grid">
            <div className="footer-col">
              <div className="nav-brand" style={{ marginBottom: '12px' }}>
                <svg
                  className="nav-brand-leaf"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                  <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
                </svg>
                <span>EcoRoute</span>
              </div>
              <p style={{ fontSize: '0.86rem', maxWidth: '40ch', marginBottom: '16px' }}>
                A pan-India, low-carbon travel planning engine prioritizing empirical rail corridors, protected corridor guards, and verified local businesses.
              </p>
              <span style={{ fontSize: '0.78rem', color: 'var(--color-moss)' }}>
                Field Journal Editorial System • Built for India
              </span>
            </div>

            <div className="footer-col">
              <h5>Navigation</h5>
              <ul className="footer-links">
                <li><button onClick={() => navigateTo('home')} className="footer-link">Home</button></li>
                <li><button onClick={() => navigateTo('explore')} className="footer-link">Explore Destinations</button></li>
                <li><button onClick={() => navigateTo('planner')} className="footer-link">Eco-Twin Simulator</button></li>
                <li><button onClick={() => navigateTo('passport')} className="footer-link">Impact Passport</button></li>
                <li><button onClick={() => navigateTo('directory')} className="footer-link">Local Directory</button></li>
                <li><button onClick={() => navigateTo('methodology')} className="footer-link">Methodology & Standards</button></li>
                <li><button onClick={() => navigateTo('login')} className="footer-link">Sign In / Demo</button></li>
              </ul>
            </div>

            <div className="footer-col">
              <h5>Data Sources</h5>
              <ul className="footer-links">
                <li><span className="footer-link">OpenRouteService Highway Graphs</span></li>
                <li><span className="footer-link">CEA India Grid Baseline v19.0</span></li>
                <li><span className="footer-link">WII Wildlife Sanctuary Buffers</span></li>
                <li><span className="footer-link">Open-Meteo Climate Vectors</span></li>
              </ul>
            </div>

            <div className="footer-col">
              <h5>Honesty & Integrity</h5>
              <ul className="footer-links">
                <li><span className="footer-link">No Purchased Carbon Offsets</span></li>
                <li><span className="footer-link">No Fabricated Reviews</span></li>
                <li><span className="footer-link">Pkm / Vkm Accounting Integrity</span></li>
                <li><span className="footer-link">Zero Greenwashing Guarantee</span></li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© 2026 EcoRoute AI. All rights reserved.</span>
            <span>Indian destination photography curated via Unsplash (Hampi, Kerala, Spiti, Nilgiris, Rajasthan). Hand-crafted with restrained typography.</span>
          </div>
        </div>
      </footer>

      {/* Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div className="slide-drawer-backdrop" onClick={() => setIsMobileMenuOpen(false)}>
          <nav
            className="mobile-drawer-panel"
            aria-label="Mobile navigation"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="slide-drawer-header">
              <div className="nav-brand" style={{ color: 'var(--color-ink)' }}>
                <EcoRouteMark className="nav-brand-leaf" size={22} />
                <span>EcoRoute</span>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                className="theme-toggle-btn"
                aria-label="Close navigation menu"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>
            <div className="slide-drawer-body" style={{ gap: '8px' }}>
              {[
                { id: 'home' as const, label: 'Home', icon: <Compass size={18} strokeWidth={1.5} /> },
                { id: 'explore' as const, label: 'Explore Destinations', icon: <Search size={18} strokeWidth={1.5} /> },
                { id: 'planner' as const, label: 'Eco-Twin Simulator', icon: <Map size={18} strokeWidth={1.5} /> },
                { id: 'passport' as const, label: 'Impact Passport', icon: <Award size={18} strokeWidth={1.5} /> },
                { id: 'directory' as const, label: 'Local Directory', icon: <Store size={18} strokeWidth={1.5} /> },
                { id: 'methodology' as const, label: 'Methodology & Standards', icon: <BookOpen size={18} strokeWidth={1.5} /> },
                { id: 'saved' as const, label: 'Saved Itineraries', icon: <Bookmark size={18} strokeWidth={1.5} /> },
                { id: 'login' as const, label: currentUser ? 'Profile Account' : 'Sign In / Demo', icon: <User size={18} strokeWidth={1.5} /> },
              ].map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      width: '100%',
                      minHeight: '46px',
                      padding: '0 14px',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: isActive ? 'var(--color-primary-tint)' : 'transparent',
                      color: isActive ? 'var(--color-primary)' : 'var(--color-ink)',
                      fontWeight: isActive ? 600 : 500,
                      fontSize: '0.95rem',
                      textAlign: 'left',
                      border: isActive ? '1px solid var(--border-hairline)' : '1px solid transparent'
                    }}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="slide-drawer-footer" style={{ justifyContent: 'stretch' }}>
              <button
                type="button"
                onClick={() => navigateTo('planner')}
                className="btn-primary"
                style={{ width: '100%' }}
              >
                <span>Plan my trip</span>
                <ArrowRight size={16} strokeWidth={1.5} />
              </button>
            </div>
          </nav>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav className="mobile-nav-bar" aria-label="Primary mobile navigation">
        <button
          type="button"
          onClick={() => navigateTo('home')}
          className={`mobile-nav-item ${activeTab === 'home' ? 'active' : ''}`}
          aria-current={activeTab === 'home' ? 'page' : undefined}
        >
          <Compass size={18} strokeWidth={1.5} />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTo('explore')}
          className={`mobile-nav-item ${activeTab === 'explore' ? 'active' : ''}`}
          aria-current={activeTab === 'explore' ? 'page' : undefined}
        >
          <Search size={18} strokeWidth={1.5} />
          <span>Explore</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTo('planner')}
          className={`mobile-nav-item ${activeTab === 'planner' ? 'active' : ''}`}
          aria-current={activeTab === 'planner' ? 'page' : undefined}
        >
          <Map size={18} strokeWidth={1.5} />
          <span>Simulator</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTo('passport')}
          className={`mobile-nav-item ${activeTab === 'passport' ? 'active' : ''}`}
          aria-current={activeTab === 'passport' ? 'page' : undefined}
        >
          <Award size={18} strokeWidth={1.5} />
          <span>Passport</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTo('directory')}
          className={`mobile-nav-item ${activeTab === 'directory' ? 'active' : ''}`}
          aria-current={activeTab === 'directory' ? 'page' : undefined}
        >
          <Store size={18} strokeWidth={1.5} />
          <span>Directory</span>
        </button>
      </nav>
    </div>
  );
}

export default App;
