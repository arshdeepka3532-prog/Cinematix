import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, getToken, setToken } from "./api.js";

const AuthContext = createContext(null);

const normalizeUser = (u) => {
  if (!u) return null;
  return {
    id: u.id || u._id,
    name: u.name,
    email: u.email,
    role: u.role || "customer",
    phone: u.phone || "",
    approvalStatus: u.approvalStatus || "approved",
    city: u.city || "",
    theatreName: u.theatreName || "",
    createdAt: u.createdAt || null
  };
};

export const getDefaultRouteForRole = (role) => {
  if (role === "admin") return "/admin";
  if (role === "owner") return "/owner";
  return "/";
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken()));

  // Location hierarchy state
  const [selectedState, setSelectedState] = useState(
    localStorage.getItem("cinematix_state") || "All States"
  );
  const [selectedDistrict, setSelectedDistrict] = useState(
    localStorage.getItem("cinematix_district") || "All Districts"
  );
  const [selectedCity, setSelectedCity] = useState(
    localStorage.getItem("cinematix_city") || "All Cities"
  );

  // Loaded from MongoDB /api/locations/all
  const [locationsHierarchy, setLocationsHierarchy] = useState([]);

  // Fetch full location database on mount
  useEffect(() => {
    api("/locations/all")
      .then((data) => {
        if (data && data.locations) {
          setLocationsHierarchy(data.locations);
        }
      })
      .catch((err) => {
        console.warn("Could not load locations hierarchy:", err.message);
      });
  }, []);

  const changeState = (state) => {
    setSelectedState(state);
    localStorage.setItem("cinematix_state", state);
    setSelectedDistrict("All Districts");
    localStorage.setItem("cinematix_district", "All Districts");
    setSelectedCity("All Cities");
    localStorage.setItem("cinematix_city", "All Cities");
  };

  const changeDistrict = (district) => {
    setSelectedDistrict(district);
    localStorage.setItem("cinematix_district", district);
    setSelectedCity("All Cities");
    localStorage.setItem("cinematix_city", "All Cities");
  };

  const changeCity = (city) => {
    setSelectedCity(city);
    localStorage.setItem("cinematix_city", city);
  };

  const changeLocation = ({ state, district, city }) => {
    if (state !== undefined) {
      setSelectedState(state);
      localStorage.setItem("cinematix_state", state);
    }
    if (district !== undefined) {
      setSelectedDistrict(district);
      localStorage.setItem("cinematix_district", district);
    }
    if (city !== undefined) {
      setSelectedCity(city);
      localStorage.setItem("cinematix_city", city);
    }
  };

  // Verify JWT token against backend (/auth/me) and synchronize user + role
  const verifySession = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      const data = await api("/auth/me");
      const normalized = normalizeUser(data.user);
      setUser(normalized);
      return normalized;
    } catch (err) {
      // Clear token only when backend explicitly rejects it (401/403), not on transient network/cold-start errors
      if (err.status === 401 || err.status === 403) {
        setToken(null);
        setUser(null);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // Verify session on mount
  useEffect(() => {
    verifySession();
  }, [verifySession]);

  // Synchronize auth state across tabs (storage event) and 401 expiry events
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === "cinematix_token") {
        setLoading(true);
        verifySession();
      }
    };

    const handleAuthExpired = () => {
      setToken(null);
      setUser(null);
      setLoading(false);
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("cinematix-auth-expired", handleAuthExpired);
    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("cinematix-auth-expired", handleAuthExpired);
    };
  }, [verifySession]);

  const login = async (email, password) => {
    const data = await api("/auth/login", {
      method: "POST",
      body: { email, password }
    });

    setToken(data.token);
    const normalized = normalizeUser(data.user);
    setUser(normalized);
    setLoading(false);
    return normalized;
  };

  const register = async (registerData) => {
    const data = await api("/auth/register", {
      method: "POST",
      body: registerData
    });

    if (data.token) {
      setToken(data.token);
      const normalized = normalizeUser(data.user);
      setUser(normalized);
      setLoading(false);
      return { user: normalized, requiresApproval: false };
    }

    return { user: data.user, requiresApproval: Boolean(data.requiresApproval) };
  };

  const updateProfile = async (profileData) => {
    const data = await api("/auth/profile", {
      method: "PUT",
      body: profileData
    });
    const normalized = normalizeUser(data.user);
    setUser(normalized);
    return normalized;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setLoading(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        updateProfile,
        logout,
        verifySession,
        selectedState,
        selectedDistrict,
        selectedCity,
        changeState,
        changeDistrict,
        changeCity,
        changeLocation,
        locationsHierarchy
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
