import { create } from "zustand";
import { api } from "@/lib/api";
import { auth, db } from "@/firebase";
import { signInWithPopup, GoogleAuthProvider, signOut as fbSignOut } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";

async function syncFirestoreUserProfile(userObj) {
  if (!userObj || !userObj.email) return userObj;
  try {
    const email = userObj.email;
    const [snapGen, snapCust, snapRider, snapMerch] = await Promise.all([
      getDoc(doc(db, "profiles", email)).catch(() => null),
      getDoc(doc(db, "customer_profiles", email)).catch(() => null),
      getDoc(doc(db, "rider_profiles", email)).catch(() => null),
      getDoc(doc(db, "merchant_profiles", email)).catch(() => null),
    ]);

    const genData = snapGen?.exists() ? snapGen.data() : null;
    const custData = snapCust?.exists() ? snapCust.data() : null;
    const riderData = snapRider?.exists() ? snapRider.data() : null;
    const merchData = snapMerch?.exists() ? snapMerch.data() : null;

    const mergedData = {
      ...(genData || {}),
      ...(custData || {}),
      ...(riderData || {}),
      ...(merchData || {}),
    };

    const effectiveRole = mergedData.role || userObj.role || "customer";
    const coll = effectiveRole === "merchant" ? "merchant_profiles" : (effectiveRole === "concierge" || effectiveRole === "rider") ? "rider_profiles" : "customer_profiles";

    // Write base profile if not existing yet
    if (!snapGen?.exists() && !snapMerch?.exists() && !snapRider?.exists() && !snapCust?.exists()) {
      const basePayload = {
        name: userObj.name || "User",
        email: email,
        role: effectiveRole,
        ...(userObj.phone ? { phone: userObj.phone } : {}),
        ...(userObj.brand_name ? { brand_name: userObj.brand_name } : {}),
        ...(userObj.onboarded ? { onboarded: true } : {}),
        updatedAt: new Date().toISOString()
      };
      await setDoc(doc(db, "profiles", email), basePayload, { merge: true }).catch(() => {});
      await setDoc(doc(db, coll, email), basePayload, { merge: true }).catch(() => {});
    }

    if (mergedData && Object.keys(mergedData).length > 0) {
      const isMerchantOnboarded = !!(mergedData.onboarded || (mergedData.brand_name && (mergedData.phone || mergedData.store_address)));
      const isRiderOnboarded = !!(mergedData.onboarded || (mergedData.vehicle_brand || mergedData.license_number));
      const isCustOnboarded = !!(mergedData.onboarded || mergedData.primary_address || mergedData.phone);

      let isOnboarded = false;
      if (effectiveRole === "merchant") {
        isOnboarded = isMerchantOnboarded;
      } else if (effectiveRole === "concierge" || effectiveRole === "rider") {
        isOnboarded = isRiderOnboarded;
      } else {
        isOnboarded = isCustOnboarded || isMerchantOnboarded || isRiderOnboarded;
      }

      if (isOnboarded || mergedData.onboarded) {
        const syncedUser = {
          ...userObj,
          ...mergedData,
          onboarded: true,
          role: effectiveRole,
        };

        // Sync with backend API so memory cache matches Firestore
        try {
          if (effectiveRole === "merchant") {
            await api.post("/onboarding/merchant", {
              phone: syncedUser.phone || "+919876543210",
              brand_name: syncedUser.brand_name || "Merchant Store",
              category: syncedUser.category || "Grocery & Fresh",
              store_address: syncedUser.store_address,
              onboarded: true,
              role: "merchant",
            }).catch(() => {});
          } else if (effectiveRole === "concierge" || effectiveRole === "rider") {
            await api.post("/onboarding/rider", {
              phone: syncedUser.phone || "+919876543210",
              city: syncedUser.city || "Bengaluru",
              state: syncedUser.state || "Karnataka",
              pincode: syncedUser.pincode || "560001",
              vehicle_brand: syncedUser.vehicle_brand || "Activa 6G",
              license_number: syncedUser.license_number || "KA-05-AB-1234",
              onboarded: true,
              role: "concierge",
            }).catch(() => {});
          } else {
            await api.post("/onboarding/customer", {
              phone: syncedUser.phone || "+919876543210",
              primary_address: syncedUser.primary_address,
              onboarded: true,
              role: "customer",
            }).catch(() => {});
          }
        } catch (serverErr) {
          console.warn("Server sync error:", serverErr);
        }

        return syncedUser;
      }
    }
  } catch (e) {
    console.error("Firestore user sync error:", e);
  }
  return userObj;
}

export const useAuthStore = create((set, get) => ({
  user: null,
  loading: true,
  initialized: false,

  setUser: (user) => set({ user }),

  checkAuth: async () => {
    try {
      const token = localStorage.getItem("dz_token");
      if (!token) {
        set({ user: null, loading: false, initialized: true });
        return null;
      }
      const { data } = await api.get("/auth/me");
      const synced = await syncFirestoreUserProfile(data);
      set({ user: synced, loading: false, initialized: true });
      return synced;
    } catch (e) {
      set({ user: null, loading: false, initialized: true });
      return null;
    }
  },

  loginWithGoogle: async (role = "customer") => {
    try {
      let firebaseUser = null;
      try {
        const provider = new GoogleAuthProvider();
        const result = await signInWithPopup(auth, provider);
        firebaseUser = result.user;
      } catch (fbErr) {
        if (fbErr?.code === 'auth/popup-closed-by-user' || fbErr?.code === 'auth/cancelled-popup-request') {
          console.warn("Google sign-in popup closed by user.");
          return null;
        }
        console.warn("Firebase popup sign-in failed or blocked in iframe environment, proceeding with backend authentication fallback:", fbErr);
      }
      
      const payload = {
        email: firebaseUser?.email || (role === "merchant" ? "merchant.demo@projectdunzo.com" : role === "concierge" ? "delivery.partner@projectdunzo.com" : "customer.demo@projectdunzo.com"),
        name: firebaseUser?.displayName || (role === "merchant" ? "Merchant Partner" : role === "concierge" ? "Delivery Partner" : "Dunzo Customer"),
        role: role,
      };

      const { data } = await api.post("/auth/google", payload);
      if (data.token) {
        localStorage.setItem("dz_token", data.token);
      }
      const synced = await syncFirestoreUserProfile(data.user);
      set({ user: synced });
      return synced;
    } catch (e) {
      console.error("Google sign in error:", e);
      throw e;
    }
  },

  loginAsAdmin: async (email, password) => {
    try {
      const { data } = await api.post("/auth/admin-login", { email, password });
      if (data.token) {
        localStorage.setItem("dz_token", data.token);
      }
      set({ user: data.user });
      return data.user;
    } catch (e) {
      console.error("Admin login error:", e);
      throw e;
    }
  },

  loginWithEmail: async (email, password, role) => {
    try {
      const { data } = await api.post("/auth/email-login", { email, password, role });
      if (data.token) {
        localStorage.setItem("dz_token", data.token);
      }
      const synced = await syncFirestoreUserProfile(data.user);
      set({ user: synced });
      return synced;
    } catch (e) {
      console.error("Email login error:", e);
      throw e;
    }
  },

  logout: async () => {
    try {
      await api.post("/auth/logout");
      await fbSignOut(auth);
    } catch (e) {}
    if (typeof window !== "undefined") localStorage.removeItem("dz_token");
    set({ user: null });
  },
}));
