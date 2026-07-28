import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, MapPin, Package, Zap, Bike, ShieldCheck, LineChart, ShoppingCart, Store, Lock, Mail, X } from "lucide-react";
import ProjectDunzoLogo from "@/components/ProjectDunzoLogo";
import { AUTH_TESTIDS } from "@/constants/testIds";
import { useAuthStore } from "@/store/authStore";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

export default function LandingPage() {
  const navigate = useNavigate();
  const { loginWithGoogle, loginAsAdmin, loginWithEmail } = useAuthStore();
  
  // Auth Modal State
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [selectedRole, setSelectedRole] = useState("customer");
  
  // Google Loading State
  const [loadingRole, setLoadingRole] = useState(null);
  
  // Email/Password Form State
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailLoading, setEmailLoading] = useState(false);

  const openAuthModal = (role) => {
    setSelectedRole(role);
    setShowAuthModal(true);
    // Reset form
    setEmail("admin@projectdunzo.co");
    setPassword("ProjectDunzo.Mesa");
  };

  const handleGoogleLogin = async () => {
    setLoadingRole(selectedRole);
    try {
      const user = await loginWithGoogle(selectedRole);
      if (!user) return;
      toast.success(`Signed in with Google as ${user.name}`);
      routeUser(selectedRole);
    } catch (e) {
      console.error(e);
      toast.error("Google sign in failed. Please try again.");
    } finally {
      setLoadingRole(null);
      setShowAuthModal(false);
    }
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setEmailLoading(true);
    try {
      let user;
      if (selectedRole === "admin") {
         user = await loginAsAdmin(email, password);
      } else {
         user = await loginWithEmail(email, password, selectedRole);
      }
      toast.success(`Signed in successfully as ${user.name}`);
      setShowAuthModal(false);
      routeUser(selectedRole);
    } catch (e) {
      toast.error("Invalid email or password. Use admin@projectdunzo.co / ProjectDunzo.Mesa");
    } finally {
      setEmailLoading(false);
    }
  };

  const routeUser = (role) => {
    if (role === "admin") navigate("/admin");
    else if (role === "merchant") navigate("/merchant");
    else if (role === "concierge") navigate("/concierge");
    else navigate("/customer");
  };

  const roleLabels = {
    customer: "Customer",
    merchant: "Merchant Portal",
    concierge: "Delivery Partner",
    admin: "Admin",
  };

  return (
    <div className="min-h-screen bg-[#F5F5F5] text-neutral-900">
      {/* Nav */}
      <header className="sticky top-0 z-40 bg-black text-white border-b-2 border-black">
        <div className="max-w-[1400px] mx-auto px-6 lg:px-10 h-24 flex items-center justify-between">
          <ProjectDunzoLogo size={96} />
          <div className="flex items-center gap-3">
            <button
              onClick={() => openAuthModal("customer")}
              className="dz-btn-brand inline-flex items-center gap-2 !text-xs sm:!text-sm"
            >
              Sign In
            </button>
            <button
              onClick={() => openAuthModal("admin")}
              className="dz-btn-dark inline-flex items-center gap-2 !text-xs sm:!text-sm"
            >
              <Lock className="w-3.5 h-3.5" /> Admin Portal
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section data-testid={AUTH_TESTIDS.landingHero} className="relative overflow-hidden">
        <div className="max-w-[1400px] mx-auto px-6 lg:px-10 pt-16 pb-24 lg:pt-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <div className="inline-flex items-center gap-2 dz-chip mb-6">
                  <span className="w-2 h-2 rounded-full bg-[#00E181] animate-pulse" />
                  <span>India&apos;s Neo Errand Network · Google Authenticated</span>
                </div>
                <h1 className="font-display font-black text-5xl sm:text-6xl lg:text-7xl leading-[0.9] mb-6">
                  Move it. <br />
                  Track it. <br />
                  <span className="bg-[#00E181] px-3 border-2 border-black inline-block" style={{ boxShadow: "6px 6px 0px rgba(0,0,0,1)" }}>
                    DUNZO IT.
                  </span>
                </h1>
                <p className="text-lg text-neutral-700 max-w-xl mb-8 font-medium leading-relaxed">
                  A real-time logistics network directly connecting customers, local merchants, and delivery partners. Experience frictionless, transparent last-mile fulfillment for on-demand groceries, secure couriers, and bespoke concierge dispatches.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    data-testid={AUTH_TESTIDS.landingCtaBtn}
                    onClick={() => openAuthModal("customer")}
                    className="dz-btn-brand inline-flex items-center gap-2 !text-sm !py-3 !px-5"
                  >
                    Launch Customer App <ArrowRight className="w-4 h-4" strokeWidth={3} />
                  </button>
                  <button
                    onClick={() => openAuthModal("merchant")}
                    className="dz-btn-emerald inline-flex items-center gap-2 !text-sm !py-3 !px-5"
                  >
                    Merchant Portal <Store className="w-4 h-4" strokeWidth={2.5} />
                  </button>
                  <button
                    onClick={() => openAuthModal("concierge")}
                    className="dz-btn-amber inline-flex items-center gap-2 !text-sm !py-3 !px-5"
                  >
                    Delivery Partner <Bike className="w-4 h-4" strokeWidth={2.5} />
                  </button>
                  <button
                    onClick={() => openAuthModal("admin")}
                    className="dz-btn-dark inline-flex items-center gap-2 !text-sm !py-3 !px-5"
                  >
                    Admin <Lock className="w-4 h-4" strokeWidth={2.5} />
                  </button>
                </div>

                <div className="mt-10 flex flex-wrap items-center gap-2">
                  <span className="dz-chip dz-chip-brand">Google OAuth 2.0</span>
                  <span className="dz-chip dz-chip-amber">Live Map Tracking</span>
                  <span className="dz-chip dz-chip-dark">Secure Admin Creds</span>
                </div>
              </motion.div>
            </div>

            <div className="lg:col-span-5">
              <motion.div
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
                className="relative"
              >
                <div className="dz-card p-6 relative rotate-[1.5deg]">
                  <div className="flex items-center justify-between mb-4">
                    <span className="dz-chip dz-chip-brand">Order · ER-847</span>
                    <span className="text-xs font-mono">14:32:11</span>
                  </div>
                  <div className="space-y-3 mb-4">
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-[#00E181] border-2 border-black flex items-center justify-center text-xs font-black">A</div>
                      <div>
                        <div className="text-[10px] uppercase font-black text-neutral-500">Pickup</div>
                        <div className="font-bold text-sm">Project Dunzo · Indiranagar</div>
                      </div>
                    </div>
                    <div className="ml-3 border-l-2 border-dashed border-black h-6" />
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-[#EF4444] border-2 border-black flex items-center justify-center text-xs font-black text-white">B</div>
                      <div>
                        <div className="text-[10px] uppercase font-black text-neutral-500">Drop</div>
                        <div className="font-bold text-sm">Koramangala 4th Block</div>
                      </div>
                    </div>
                  </div>
                  <div className="border-t-2 border-black pt-3 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] uppercase font-black text-neutral-500">Est. Payout</div>
                      <div className="font-display text-2xl font-black">₹180</div>
                    </div>
                    <button className="dz-btn-brand !py-2 !text-xs">Active</button>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Unified Auth Modal */}
      <AnimatePresence>
        {showAuthModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="dz-card bg-white max-w-md w-full p-6 shadow-2xl relative"
            >
              <button
                onClick={() => setShowAuthModal(false)}
                className="absolute top-4 right-4 p-1 rounded-lg hover:bg-neutral-100"
              >
                <X className="w-5 h-5" />
              </button>
              
              <div className="flex items-center gap-3 mb-6">
                <div className={`w-10 h-10 rounded-xl bg-black flex items-center justify-center font-black ${selectedRole === 'admin' ? 'text-[#00E181]' : 'text-white'}`}>
                  {selectedRole === 'admin' ? <ShieldCheck className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
                </div>
                <div>
                  <h3 className="font-display font-black text-xl">
                    {roleLabels[selectedRole]} Login
                  </h3>
                  <p className="text-xs text-neutral-500">Choose your authentication method</p>
                </div>
              </div>

              {/* Google Login Option */}
              <button
                onClick={handleGoogleLogin}
                disabled={loadingRole !== null || emailLoading}
                className="dz-btn w-full mb-6 !bg-white !text-black flex items-center justify-center gap-3 border-2 border-black !py-3 hover:bg-neutral-50"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                {loadingRole === selectedRole ? "Connecting to Google..." : "Sign in with Google"}
              </button>

              <div className="relative mb-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-neutral-300"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="bg-white px-2 text-neutral-500 font-bold">OR</span>
                </div>
              </div>

              {/* Email/Password Form */}
              <form onSubmit={handleEmailSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-black uppercase text-neutral-600 mb-1">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 w-4 h-4 text-neutral-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full pl-10 pr-3 py-2.5 border-2 border-black rounded-lg font-mono text-sm focus:outline-none focus:bg-neutral-50"
                      placeholder="admin@projectdunzo.co"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-neutral-600 mb-1">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 w-4 h-4 text-neutral-400" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="w-full pl-10 pr-3 py-2.5 border-2 border-black rounded-lg font-mono text-sm focus:outline-none focus:bg-neutral-50"
                      placeholder="ProjectDunzo.Mesa"
                    />
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={emailLoading || loadingRole !== null}
                    className="dz-btn-dark w-full !text-sm !py-3 inline-flex items-center justify-center gap-2"
                  >
                    {emailLoading ? "Authenticating..." : `Sign In via Credentials`}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
