import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Wrench,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  User,
  Mail,
  Lock,
  Phone,
  MessageSquare,
  Sparkles,
  MapPin,
  Briefcase,
  Star,
  Eye,
  EyeOff,
  ChevronRight,
  TrendingUp,
  Award,
  Check,
  RotateCcw,
  ExternalLink
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import PostTaskModal from '../components/PostTaskModal';
import { AKURE_DISTRICTS, CATEGORIES } from '../data/mockData';
import { signUpArtisanUser } from '../services/authService';

export default function ArtisanSignupPage({
  currentUser,
  onRegisterArtisan,
  onAuthenticate,
  onOpenAuthSelection,
  onSignOut,
  onPublishTask
}) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Workflow Step State: 1 = Sign in with Google, 2 = Personal Information Form
  const [currentStep, setCurrentStep] = useState(1);
  const [isGoogleConnected, setIsGoogleConnected] = useState(false);
  const [googleAccount, setGoogleAccount] = useState(null);
  const [isGoogleChooserOpen, setIsGoogleChooserOpen] = useState(false);

  // Custom Google input within chooser
  const [customGmail, setCustomGmail] = useState('');
  const [customName, setCustomName] = useState('');

  // Form State (Personal & Professional Info)
  const [fullName, setFullName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('GoogleVerified123!');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [sameWhatsapp, setSameWhatsapp] = useState(true);
  const [category, setCategory] = useState('electrical');
  const [experienceYears, setExperienceYears] = useState('5');
  const [startingRate, setStartingRate] = useState('5000');
  const [selectedDistricts, setSelectedDistricts] = useState([
    'Alagbaka (GRA & Extension)',
    'Ijapo Estate'
  ]);
  const [bio, setBio] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [isPostTaskOpen, setIsPostTaskOpen] = useState(false);

  // Check URL query parameters for pre-authorized Google step
  useEffect(() => {
    if (searchParams.get('step') === '2' || searchParams.get('google') === '1') {
      const emailParam = searchParams.get('email') || 'marvellous.artisan@gmail.com';
      const nameParam = searchParams.get('name') || 'Marvellous Adebayo';
      const account = {
        name: nameParam,
        email: emailParam,
        avatar: 'https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=400&auto=format&fit=crop&q=80'
      };
      setGoogleAccount(account);
      setIsGoogleConnected(true);
      setFullName(nameParam);
      setEmail(emailParam);
      setBusinessName(`${nameParam} Pro Services`);
      setCurrentStep(2);
    }
  }, [searchParams]);

  // District multi-selector
  const toggleDistrict = (district) => {
    if (selectedDistricts.includes(district)) {
      if (selectedDistricts.length > 1) {
        setSelectedDistricts(selectedDistricts.filter((d) => d !== district));
      }
    } else {
      setSelectedDistricts([...selectedDistricts, district]);
    }
  };

  // Step 1: Handle Google Sign In / Account selection
  const handleSelectGoogleAccount = (account) => {
    setLoading(true);
    setErrorMsg('');
    setTimeout(() => {
      setGoogleAccount(account);
      setIsGoogleConnected(true);
      setFullName(account.name);
      setEmail(account.email);
      setBusinessName(`${account.name} Pro Services`);
      setLoading(false);
      setIsGoogleChooserOpen(false);
      setCurrentStep(2); // The Personal Information Form follows!
    }, 450);
  };

  const handleCustomGoogleSubmit = (e) => {
    e.preventDefault();
    if (!customGmail.trim() || !customGmail.includes('@')) {
      setErrorMsg('Please enter a valid Gmail address.');
      return;
    }
    const nameToUse = customName.trim() || customGmail.split('@')[0].replace(/[^a-zA-Z0-9]/g, ' ');
    const formattedName = nameToUse.charAt(0).toUpperCase() + nameToUse.slice(1);
    handleSelectGoogleAccount({
      name: formattedName,
      email: customGmail.trim(),
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80'
    });
  };

  // Reset back to Step 1
  const handleSwitchGoogleAccount = () => {
    setCurrentStep(1);
    setIsGoogleChooserOpen(true);
  };

  // Step 2: Form Submission (Personal Information Form)
  const handleSubmitPersonalForm = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!fullName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!phone.trim()) {
      setErrorMsg('Please provide your active phone number for customer calls.');
      return;
    }
    if (!agreeTerms) {
      setErrorMsg('Please confirm your commitment to quality workmanship.');
      return;
    }

    setLoading(true);
    const finalWhatsapp = sameWhatsapp ? phone : whatsapp || phone;
    const cleanWhatsapp = finalWhatsapp.replace(/\+/g, '').replace(/\s+/g, '');

    try {
      const res = await signUpArtisanUser(
        email || `${fullName.toLowerCase().replace(/\s+/g, '')}@gmail.com`,
        password || 'GoogleSecureAuth123!',
        fullName.trim(),
        phone.trim(),
        selectedDistricts[0] || 'Alagbaka (GRA & Extension)',
        businessName.trim() || `${fullName.trim()} Services`,
        category,
        parseInt(experienceYears, 10) || 3,
        parseInt(startingRate, 10) || 5000
      );

      setLoading(false);

      if (!res.success) {
        setErrorMsg(res.error || 'Registration failed. Please check your information.');
        return;
      }

      const newArtisanObj = {
        id: res.user?.id || `art-${Date.now()}`,
        name: fullName.trim(),
        businessName: businessName.trim() || `${fullName.trim()} Pro Services`,
        email: email.trim(),
        role: 'artisan',
        phone: phone.trim(),
        whatsapp: cleanWhatsapp,
        category,
        categoryName: CATEGORIES.find((c) => c.id === category)?.name || 'Skilled Services',
        experienceYears: parseInt(experienceYears, 10) || 5,
        startingRate: parseInt(startingRate, 10) || 5000,
        districts: selectedDistricts,
        bio: bio.trim() || `Professional ${category} artisan providing top-tier service across Akure.`,
        rating: 5.0,
        reviewsCount: 1,
        completedJobs: 1,
        badge: 'Verified Pro in Akure',
        isVerified: true,
        avatar: googleAccount?.avatar || 'https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=400&auto=format&fit=crop&q=80',
        responseTime: '< 15 mins'
      };

      setSuccessMsg('Account verified! Redirecting to your Artisan Pro Dashboard...');

      if (onAuthenticate) {
        onAuthenticate({ user: newArtisanObj, role: 'artisan' });
      } else if (onRegisterArtisan) {
        onRegisterArtisan(newArtisanObj);
      }

      setTimeout(() => {
        navigate('/dashboard');
      }, 900);
    } catch (err) {
      setLoading(false);
      setErrorMsg(err.message || 'An unexpected error occurred during artisan registration.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans w-full">
      <Navbar
        onOpenPostJob={() => setIsPostTaskOpen(true)}
        onOpenBecomePro={() => navigate('/artisan-signup')}
        currentUser={currentUser}
        onOpenAuthSelection={onOpenAuthSelection}
        onSignOut={onSignOut}
      />

      <main className="flex-grow py-8 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Breadcrumb Navigation */}
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-6 font-medium">
            <Link to="/" className="hover:text-[#0F766E] transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <Link to="/artisans" className="hover:text-[#0F766E] transition-colors">Artisans</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[#0F766E] font-bold">Artisan Pro Registration</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* LEFT COLUMN: Benefits & Value for Akure Artisans */}
            <div className="lg:col-span-5 space-y-6">
              
              {/* Header Card */}
              <div className="bg-[#0F766E] text-white rounded-3xl p-6 sm:p-8 shadow-md border border-emerald-800 space-y-4 relative overflow-hidden">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-emerald-100 text-xs font-bold uppercase tracking-wider">
                  <ShieldCheck className="w-4 h-4 text-emerald-200" />
                  <span>Akure Pro Network</span>
                </div>

                <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                  Grow your trade business in Akure with direct client calls
                </h1>

                <p className="text-xs sm:text-sm text-emerald-100 font-normal leading-relaxed">
                  Join hundreds of verified electricians, plumbers, generator mechanics, and carpenters getting daily client leads across Alagbaka, Ijapo, FUTA & Ondo State.
                </p>

                <div className="pt-2 border-t border-white/15 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center shrink-0 mt-0.5">
                      <MessageSquare className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white">Direct WhatsApp & Phone Leads</h4>
                      <p className="text-[11px] text-emerald-100 font-normal">Clients call or message your phone directly. Zero middleman fees.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center shrink-0 mt-0.5">
                      <TrendingUp className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white">Access the Live Task Board</h4>
                      <p className="text-[11px] text-emerald-100 font-normal">Submit price quotes directly for repairs posted by Akure homeowners.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center shrink-0 mt-0.5">
                      <Award className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white">Verified Pro Trust Badge</h4>
                      <p className="text-[11px] text-emerald-100 font-normal">Attract high-paying residential and commercial clients with verified credentials.</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Step Progress Tracker Card */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  Registration Workflow
                </span>

                <div className="space-y-3">
                  {/* Step 1 Indicator */}
                  <div className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between ${
                    currentStep === 1
                      ? 'bg-emerald-50 border-emerald-300 text-[#0F766E]'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}>
                    <div className="flex items-center gap-3">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs ${
                        isGoogleConnected
                          ? 'bg-[#0F766E] text-white'
                          : currentStep === 1
                          ? 'bg-emerald-200 text-emerald-900'
                          : 'bg-slate-200 text-slate-700'
                      }`}>
                        {isGoogleConnected ? '✓' : '1'}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold">Step 1: Sign with Google</h4>
                        <p className="text-[11px] text-slate-500 font-normal">
                          {isGoogleConnected ? `Connected as ${googleAccount?.email}` : 'Quick verification with your Gmail account'}
                        </p>
                      </div>
                    </div>
                    {isGoogleConnected && (
                      <span className="text-[11px] font-bold text-[#0F766E] bg-white px-2 py-0.5 rounded-md border border-emerald-200">
                        Verified
                      </span>
                    )}
                  </div>

                  {/* Step 2 Indicator */}
                  <div className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between ${
                    currentStep === 2
                      ? 'bg-emerald-50 border-emerald-300 text-[#0F766E]'
                      : 'bg-slate-50 border-slate-200 text-slate-400'
                  }`}>
                    <div className="flex items-center gap-3">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs ${
                        currentStep === 2
                          ? 'bg-[#0F766E] text-white'
                          : 'bg-slate-200 text-slate-600'
                      }`}>
                        2
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">Step 2: Personal Information Form</h4>
                        <p className="text-[11px] text-slate-500 font-normal">
                          Phone, trade category, Akure areas & experience
                        </p>
                      </div>
                    </div>
                    {currentStep === 2 && (
                      <span className="text-[11px] font-bold text-[#0F766E] bg-white px-2 py-0.5 rounded-md border border-emerald-200 animate-pulse">
                        In Progress
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Local Success Story Card */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
                <div className="flex items-center gap-1 text-amber-500">
                  <Star className="w-4 h-4 fill-amber-500" />
                  <Star className="w-4 h-4 fill-amber-500" />
                  <Star className="w-4 h-4 fill-amber-500" />
                  <Star className="w-4 h-4 fill-amber-500" />
                  <Star className="w-4 h-4 fill-amber-500" />
                  <span className="text-xs font-bold text-slate-700 ml-1.5">5.0 Star Pro</span>
                </div>

                <p className="text-xs text-slate-600 italic leading-relaxed font-normal">
                  "Signing in with Google was super fast, and once I entered my generator repair shop details and Ijapo coverage, clients started calling me within days."
                </p>

                <div className="flex items-center gap-3 pt-2 border-t border-slate-100">
                  <img
                    src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80"
                    alt="Sunday Ojo"
                    className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                  />
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Sunday "Sumec" Ojo</h4>
                    <p className="text-[11px] text-[#0F766E] font-semibold">Generator & Engine Pro • Fanibi Akure</p>
                    <span className="text-[10px] text-slate-400">Member since 2024 • 48+ Completed Jobs</span>
                  </div>
                </div>
              </div>

            </div>

            {/* RIGHT COLUMN: Two-Step Format Workflow */}
            <div className="lg:col-span-7">
              <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-xl space-y-6">
                
                {/* Error Banner */}
                {errorMsg && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-2xl text-xs font-semibold flex items-center justify-between animate-in fade-in">
                    <span>⚠️ {errorMsg}</span>
                    <button onClick={() => setErrorMsg('')} className="font-bold text-rose-500 hover:text-rose-800 ml-2">✕</button>
                  </div>
                )}

                {/* Success Banner */}
                {successMsg && (
                  <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-in fade-in">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{successMsg}</span>
                  </div>
                )}

                {/* ======================================================== */}
                {/* STEP 1: SIGN IN WITH GOOGLE FIRST */}
                {/* ======================================================== */}
                {currentStep === 1 && (
                  <div className="space-y-6 animate-in fade-in duration-200">
                    <div className="space-y-1.5">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-[#0F766E] border border-emerald-200 text-xs font-bold">
                        <Sparkles className="w-3.5 h-3.5 text-[#0F766E]" />
                        <span>Step 1 of 2: Authenticate with Google</span>
                      </div>
                      <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                        Sign with Google to Begin
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 font-normal leading-relaxed">
                        Sign in with your Google account first. Your personal and trade information form will follow immediately after!
                      </p>
                    </div>

                    {/* Prominent Google Sign-in Button */}
                    <div className="space-y-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsGoogleChooserOpen(true)}
                        disabled={loading}
                        className="w-full py-4 px-5 rounded-2xl border-2 border-slate-200 hover:border-[#0F766E] bg-white hover:bg-emerald-50/30 text-slate-800 font-extrabold text-sm shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-3 cursor-pointer group"
                      >
                        <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                          <path
                            fill="#4285F4"
                            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.15C3.26 21.3 7.31 24 12 24z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.28 14.24c-.25-.72-.38-1.49-.38-2.24s.13-1.52.38-2.24V6.61H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.39l3.99-3.15z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.61l3.99 3.15c.95-2.85 3.6-4.96 6.72-4.96z"
                          />
                        </svg>
                        <span>Continue with Google / Gmail</span>
                        <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F766E] group-hover:translate-x-1 transition-all ml-auto" />
                      </button>

                      <p className="text-[11px] text-slate-400 text-center">
                        🔒 Safe & Secure • We use Google only to verify your email identity
                      </p>
                    </div>

                    {/* Google Account Chooser Modal / Popover */}
                    {isGoogleChooserOpen && (
                      <div className="p-5 bg-slate-50 border border-slate-200 rounded-3xl space-y-4 animate-in fade-in duration-150">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                            <User className="w-4 h-4 text-[#0F766E]" />
                            <span>Select or Enter Your Google Account:</span>
                          </h4>
                          <button
                            type="button"
                            onClick={() => setIsGoogleChooserOpen(false)}
                            className="text-xs text-slate-400 hover:text-slate-700 font-bold"
                          >
                            ✕
                          </button>
                        </div>

                        {/* Quick 1-Click Saved Accounts */}
                        <div className="space-y-2">
                          <button
                            type="button"
                            onClick={() => handleSelectGoogleAccount({
                              name: 'Marvellous Adebayo',
                              email: 'marvellous.artisan@gmail.com',
                              avatar: 'https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=400&auto=format&fit=crop&q=80'
                            })}
                            className="w-full p-3 rounded-2xl bg-white hover:bg-emerald-50 border border-slate-200 hover:border-[#0F766E] flex items-center justify-between text-left transition-all cursor-pointer shadow-2xs"
                          >
                            <div className="flex items-center gap-3">
                              <img
                                src="https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=400&auto=format&fit=crop&q=80"
                                alt="Marvellous"
                                className="w-9 h-9 rounded-full object-cover border border-slate-200"
                              />
                              <div>
                                <p className="text-xs font-bold text-slate-900">Marvellous Adebayo</p>
                                <p className="text-[11px] text-slate-500">marvellous.artisan@gmail.com</p>
                              </div>
                            </div>
                            <span className="text-[11px] font-bold text-[#0F766E]">Select →</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSelectGoogleAccount({
                              name: 'Sunday Ojo',
                              email: 'sunday.ojo@gmail.com',
                              avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80'
                            })}
                            className="w-full p-3 rounded-2xl bg-white hover:bg-emerald-50 border border-slate-200 hover:border-[#0F766E] flex items-center justify-between text-left transition-all cursor-pointer shadow-2xs"
                          >
                            <div className="flex items-center gap-3">
                              <img
                                src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80"
                                alt="Sunday"
                                className="w-9 h-9 rounded-full object-cover border border-slate-200"
                              />
                              <div>
                                <p className="text-xs font-bold text-slate-900">Sunday "Sumec" Ojo</p>
                                <p className="text-[11px] text-slate-500">sunday.ojo@gmail.com</p>
                              </div>
                            </div>
                            <span className="text-[11px] font-bold text-[#0F766E]">Select →</span>
                          </button>
                        </div>

                        {/* Or Enter Custom Gmail */}
                        <form onSubmit={handleCustomGoogleSubmit} className="pt-2 border-t border-slate-200 space-y-2.5">
                          <p className="text-[11px] font-bold text-slate-600">Or use another Gmail address:</p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="text"
                              placeholder="Your Name (e.g. Kolawole)"
                              value={customName}
                              onChange={(e) => setCustomName(e.target.value)}
                              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#0F766E]"
                            />
                            <input
                              type="email"
                              required
                              placeholder="yourname@gmail.com"
                              value={customGmail}
                              onChange={(e) => setCustomGmail(e.target.value)}
                              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#0F766E]"
                            />
                          </div>
                          <button
                            type="submit"
                            className="w-full py-2.5 bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
                          >
                            Sign In with this Google Account & Continue to Form →
                          </button>
                        </form>
                      </div>
                    )}

                    {/* How It Works Notice */}
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs text-slate-600 space-y-1.5">
                      <div className="flex items-center gap-1.5 font-bold text-slate-900">
                        <CheckCircle2 className="w-4 h-4 text-[#0F766E]" />
                        <span>What happens next?</span>
                      </div>
                      <p className="leading-relaxed text-[11px] font-normal text-slate-500">
                        After signing in with Google, you will immediately be taken to the <strong>Personal Information Form</strong> to enter your phone number, business name, trade specialty, and Akure coverage zones.
                      </p>
                    </div>

                    {/* Direct link for existing accounts */}
                    <div className="text-center pt-2 border-t border-slate-100">
                      <p className="text-xs text-slate-500 font-medium">
                        Already have an artisan account?{' '}
                        <button
                          type="button"
                          onClick={() => {
                            if (onOpenAuthSelection) onOpenAuthSelection();
                          }}
                          className="text-[#0F766E] font-bold hover:underline cursor-pointer"
                        >
                          Sign In to Your Dashboard
                        </button>
                      </p>
                    </div>

                  </div>
                )}

                {/* ======================================================== */}
                {/* STEP 2: PERSONAL INFORMATION FORM FOLLOWS! */}
                {/* ======================================================== */}
                {currentStep === 2 && (
                  <div className="space-y-6 animate-in fade-in duration-200">
                    
                    {/* Header */}
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-[#0F766E] border border-emerald-200 text-xs font-bold">
                        <Wrench className="w-3.5 h-3.5 text-[#0F766E]" />
                        <span>Step 2 of 2: Personal Information Form</span>
                      </div>
                      <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                        Complete Your Artisan Profile
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 font-normal">
                        Your Google account is connected. Now fill in your personal contact details, trade category, and location in Akure.
                      </p>
                    </div>

                    {/* Connected Google Account Header Banner */}
                    <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-3.5 flex items-center justify-between gap-3 shadow-2xs">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <img
                            src={googleAccount?.avatar || 'https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=400&auto=format&fit=crop&q=80'}
                            alt={googleAccount?.name || fullName}
                            className="w-10 h-10 rounded-full object-cover border-2 border-emerald-300"
                          />
                          <span className="absolute -bottom-1 -right-1 bg-[#0F766E] text-white p-0.5 rounded-full">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-extrabold text-xs text-slate-900">
                              {googleAccount?.name || fullName}
                            </span>
                            <span className="text-[10px] font-bold bg-[#0F766E] text-white px-1.5 py-0.2 rounded-full">
                              Google Verified
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-600 block">
                            {googleAccount?.email || email}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleSwitchGoogleAccount}
                        className="text-xs font-bold text-[#0F766E] hover:text-[#115E59] flex items-center gap-1 hover:underline cursor-pointer shrink-0"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Change Account</span>
                      </button>
                    </div>

                    {/* The Personal Information Form */}
                    <form onSubmit={handleSubmitPersonalForm} className="space-y-4">
                      
                      {/* SECTION 1: Personal Contact Information */}
                      <div className="space-y-3.5">
                        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-1.5 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-[#0F766E]" />
                          <span>1. Personal & Contact Details</span>
                        </h3>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Your Full Name <span className="text-rose-500">*</span>
                            </label>
                            <div className="relative">
                              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                              <input
                                type="text"
                                required
                                placeholder="e.g. Sunday Ojo"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-[#0F766E] shadow-2xs"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Business / Workshop Name
                            </label>
                            <div className="relative">
                              <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                              <input
                                type="text"
                                placeholder="e.g. Ojo Generator Repair"
                                value={businessName}
                                onChange={(e) => setBusinessName(e.target.value)}
                                className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-[#0F766E] shadow-2xs"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Phone Number (For Voice Calls) <span className="text-rose-500">*</span>
                            </label>
                            <div className="relative">
                              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                              <input
                                type="tel"
                                required
                                placeholder="08031234567"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-[#0F766E] shadow-2xs"
                              />
                            </div>
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="block text-xs font-bold text-slate-700">
                                WhatsApp Number
                              </label>
                              <label className="flex items-center gap-1.5 text-[11px] text-slate-500 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={sameWhatsapp}
                                  onChange={(e) => setSameWhatsapp(e.target.checked)}
                                  className="accent-[#0F766E] rounded"
                                />
                                <span>Same as phone</span>
                              </label>
                            </div>
                            <div className="relative">
                              <MessageSquare className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                              <input
                                type="tel"
                                disabled={sameWhatsapp}
                                placeholder="08031234567"
                                value={sameWhatsapp ? phone : whatsapp}
                                onChange={(e) => setWhatsapp(e.target.value)}
                                className={`w-full bg-white border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-[#0F766E] shadow-2xs ${
                                  sameWhatsapp ? 'opacity-70 bg-slate-50' : ''
                                }`}
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* SECTION 2: Trade Specialization & Pricing */}
                      <div className="space-y-3.5 pt-2">
                        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-1.5 flex items-center gap-1.5">
                          <Wrench className="w-3.5 h-3.5 text-[#0F766E]" />
                          <span>2. Trade Expertise & Pricing</span>
                        </h3>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                          <div className="sm:col-span-1">
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Primary Trade <span className="text-rose-500">*</span>
                            </label>
                            <select
                              value={category}
                              onChange={(e) => setCategory(e.target.value)}
                              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-[#0F766E] shadow-2xs"
                            >
                              {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Years Experience <span className="text-rose-500">*</span>
                            </label>
                            <input
                              type="number"
                              min="1"
                              max="45"
                              required
                              value={experienceYears}
                              onChange={(e) => setExperienceYears(e.target.value)}
                              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-[#0F766E] shadow-2xs"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Starting Fee (₦) <span className="text-rose-500">*</span>
                            </label>
                            <input
                              type="number"
                              min="1000"
                              step="500"
                              required
                              value={startingRate}
                              onChange={(e) => setStartingRate(e.target.value)}
                              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-[#0F766E] shadow-2xs"
                            />
                          </div>
                        </div>
                      </div>

                      {/* SECTION 3: Coverage Areas in Akure */}
                      <div className="space-y-3.5 pt-2">
                        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-1.5 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#0F766E]" />
                          <span>3. Akure Neighborhood Coverage</span>
                        </h3>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Click to select neighborhoods you service in Akure:
                          </label>
                          <div className="flex flex-wrap gap-1.5 p-3 bg-slate-50 border border-slate-200 rounded-2xl max-h-36 overflow-y-auto">
                            {AKURE_DISTRICTS.filter((d) => d !== 'All Akure Areas').map((d, i) => {
                              const isSelected = selectedDistricts.includes(d);
                              return (
                                <button
                                  type="button"
                                  key={i}
                                  onClick={() => toggleDistrict(d)}
                                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                                    isSelected
                                      ? 'bg-[#0F766E] text-white shadow-2xs'
                                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                                  }`}
                                >
                                  <span>{isSelected ? '✓' : '+'}</span>
                                  <span>{d.split(' ')[0]}</span>
                                </button>
                              );
                            })}
                          </div>
                          <span className="text-[11px] text-slate-400 mt-1 block">
                            Selected: {selectedDistricts.length} areas in Akure
                          </span>
                        </div>

                        {/* Bio */}
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Professional Overview / Bio
                          </label>
                          <textarea
                            rows={3}
                            placeholder="State your specialized skills, brands handled, or guarantee (e.g. Certified generator mechanic for Sumec, Firman, Mikano with 8 years experience...)"
                            value={bio}
                            onChange={(e) => setBio(e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-900 font-medium focus:outline-none focus:border-[#0F766E] shadow-2xs placeholder-slate-400"
                          />
                        </div>
                      </div>

                      {/* SECTION 4: Terms */}
                      <div className="pt-2">
                        <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer bg-emerald-50/60 border border-emerald-100 p-3 rounded-xl">
                          <input
                            type="checkbox"
                            checked={agreeTerms}
                            onChange={(e) => setAgreeTerms(e.target.checked)}
                            className="accent-[#0F766E] w-4 h-4 rounded mt-0.5 cursor-pointer shrink-0"
                          />
                          <span>
                            I confirm I am an authentic craftsman in Ondo State. I agree to provide quality workmanship and maintain respectful client interactions.
                          </span>
                        </label>
                      </div>

                      {/* Submit Button */}
                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-4 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-extrabold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer mt-4"
                      >
                        {loading ? (
                          <span>Saving Profile & Launching Dashboard...</span>
                        ) : (
                          <>
                            <span>Complete Registration & Go to Dashboard</span>
                            <ArrowRight className="w-4 h-4" />
                          </>
                        )}
                      </button>

                      {/* Back button */}
                      <div className="text-center pt-1">
                        <button
                          type="button"
                          onClick={() => setCurrentStep(1)}
                          className="text-xs text-slate-500 hover:text-slate-800 font-medium hover:underline cursor-pointer"
                        >
                          ← Back to Step 1
                        </button>
                      </div>

                    </form>

                  </div>
                )}

              </div>
            </div>

          </div>

        </div>
      </main>

      <Footer
        onOpenPostJob={() => setIsPostTaskOpen(true)}
        onOpenBecomePro={() => navigate('/artisan-signup')}
      />

      <PostTaskModal
        isOpen={isPostTaskOpen}
        onClose={() => setIsPostTaskOpen(false)}
        onPublishTask={onPublishTask}
      />
    </div>
  );
}
