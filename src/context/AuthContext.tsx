import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiRequest, setAccessToken } from '../lib/api';
import type { HospitalSettings, ServiceItem, Testimonial, UserProfile, UserRole, Veterinarian } from '../types';

interface PublicStats {
  specialists: number;
  servicesCount: number;
  visitsDelivered: number;
  satisfactionRate: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  hospitalSettings: HospitalSettings | null;
  publicServices: ServiceItem[];
  publicVets: Veterinarian[];
  testimonials: Testimonial[];
  publicStats: PublicStats | null;
  needsAdminSetup: boolean;
  refreshUser: () => Promise<void>;
  refreshPublic: () => Promise<void>;
  login: (email: string, password: string, rememberMe: boolean) => Promise<UserProfile>;
  signup: (data: { full_name: string; email: string; phone: string; password: string }) => Promise<UserProfile>;
  demoLogin: (role: UserRole) => Promise<UserProfile>;
  resetDemo: () => Promise<UserProfile>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [hospitalSettings, setHospitalSettings] = useState<HospitalSettings | null>(null);
  const [publicServices, setPublicServices] = useState<ServiceItem[]>([]);
  const [publicVets, setPublicVets] = useState<Veterinarian[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [publicStats, setPublicStats] = useState<PublicStats | null>(null);
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);

  const refreshPublic = useCallback(async () => {
    try {
      const data = await apiRequest<{
        hospitalSettings: HospitalSettings;
        services: ServiceItem[];
        veterinarians: Veterinarian[];
        testimonials: Testimonial[];
        needsAdminSetup: boolean;
        stats: PublicStats;
      }>('/api/public/bootstrap');
      setHospitalSettings((prev) => (user?.is_demo === 1 ? prev : data.hospitalSettings));
      setPublicServices(data.services);
      setPublicVets(data.veterinarians);
      setTestimonials(data.testimonials);
      setNeedsAdminSetup(data.needsAdminSetup);
      setPublicStats(data.stats);
    } catch {
      // Keep graceful UI if public bootstrap briefly fails
    }
  }, [user?.is_demo]);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiRequest<{ user: UserProfile | null; hospitalSettings?: HospitalSettings }>('/api/auth/me');
      setUser(data.user);
      if (data.hospitalSettings) {
        setHospitalSettings(data.hospitalSettings);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
    void refreshPublic();
  }, [refreshUser, refreshPublic]);

  const login = async (email: string, password: string, rememberMe: boolean): Promise<UserProfile> => {
    const data = await apiRequest<{ user: UserProfile; token?: string; hospitalSettings?: HospitalSettings }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, rememberMe }),
    });
    if (data.token) {
      setAccessToken(data.token);
    }
    setUser(data.user);
    if (data.hospitalSettings) {
      setHospitalSettings(data.hospitalSettings);
    }
    setLoading(false);
    return data.user;
  };

  const signup = async (payload: { full_name: string; email: string; phone: string; password: string }): Promise<UserProfile> => {
    const data = await apiRequest<{ user: UserProfile; token?: string; hospitalSettings?: HospitalSettings }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (data.token) {
      setAccessToken(data.token);
    }
    setUser(data.user);
    if (data.hospitalSettings) {
      setHospitalSettings(data.hospitalSettings);
    }
    setLoading(false);
    return data.user;
  };

  const demoLogin = async (role: UserRole): Promise<UserProfile> => {
    const data = await apiRequest<{ user: UserProfile; token?: string; hospitalSettings?: HospitalSettings }>('/api/demo-login', {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
    if (data.token) {
      setAccessToken(data.token);
    }
    setUser(data.user);
    if (data.hospitalSettings) {
      setHospitalSettings(data.hospitalSettings);
    }
    setLoading(false);
    return data.user;
  };

  const resetDemo = async (): Promise<UserProfile> => {
    const data = await apiRequest<{ user: UserProfile; token?: string; hospitalSettings?: HospitalSettings }>('/api/demo/reset', {
      method: 'POST',
    });
    if (data.token) {
      setAccessToken(data.token);
    }
    setUser(data.user);
    if (data.hospitalSettings) {
      setHospitalSettings(data.hospitalSettings);
    }
    setLoading(false);
    return data.user;
  };

  const logout = async (): Promise<void> => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } finally {
      setAccessToken(null);
      setUser(null);
    }
    await refreshPublic();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        hospitalSettings,
        publicServices,
        publicVets,
        testimonials,
        publicStats,
        needsAdminSetup,
        refreshUser,
        refreshPublic,
        login,
        signup,
        demoLogin,
        resetDemo,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
