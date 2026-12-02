import React, { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, Phone, Mail, MapPin, Clock, ShieldAlert } from 'lucide-react';
import { PetNovaLogo } from '../brand/PetNovaLogo';
import { Button } from '../ui/CommonUI';
import { useAuth } from '../../context/AuthContext';
import { getDashboardPath } from '../../lib/utils';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'About Us', to: '/about' },
  { label: 'Services', to: '/services' },
  { label: 'Veterinarians', to: '/veterinarians' },
  { label: 'Contact Us', to: '/contact' },
];

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, hospitalSettings } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#263B46]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#087F78] focus:text-white focus:rounded-lg focus:font-semibold"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#DCEBE8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4 lg:gap-8">
          <Link to="/" aria-label="PetNova Home" className="shrink-0">
            <PetNovaLogo variant="full" />
          </Link>

          <nav aria-label="Primary" className="hidden lg:flex items-center gap-6">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    isActive
                      ? 'text-[#087F78] border-[#087F78]'
                      : 'text-[#263B46] border-transparent hover:text-[#087F78]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            {user ? (
              <>
                <Button
                  type="button"
                  variant="demo"
                  size="sm"
                  onClick={() => navigate('/demo')}
                >
                  Explore Demo
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => navigate(getDashboardPath(user.role))}
                >
                  My Dashboard
                </Button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 text-sm font-semibold text-[#087F78] hover:bg-[#E8F7F4] rounded-lg whitespace-nowrap shrink-0 transition-colors"
                >
                  Log In
                </Link>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => navigate('/signup')}
                >
                  Sign Up
                </Button>
                <Button
                  type="button"
                  variant="demo"
                  size="sm"
                  onClick={() => navigate('/demo')}
                >
                  Explore Demo
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden p-2.5 rounded-lg text-[#263B46] hover:bg-[#E8F7F4] min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {mobileOpen && (
          <div
            id="mobile-nav-drawer"
            className="lg:hidden border-t border-[#DCEBE8] bg-white px-4 py-4 space-y-2 shadow-lg"
          >
            <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `px-3.5 py-3 rounded-lg text-sm font-medium min-h-[44px] flex items-center ${
                      isActive ? 'bg-[#E8F7F4] text-[#087F78] font-semibold' : 'text-[#263B46] hover:bg-[#F7FBFA]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <div className="pt-3 border-t border-[#DCEBE8] flex flex-col gap-2">
              {user ? (
                <Button
                  type="button"
                  variant="primary"
                  className="w-full"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate(getDashboardPath(user.role));
                  }}
                >
                  Go to Dashboard
                </Button>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setMobileOpen(false);
                      navigate('/login');
                    }}
                  >
                    Log In
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => {
                      setMobileOpen(false);
                      navigate('/signup');
                    }}
                  >
                    Sign Up
                  </Button>
                </div>
              )}
              <Button
                type="button"
                variant="demo"
                className="w-full"
                onClick={() => {
                  setMobileOpen(false);
                  navigate('/demo');
                }}
              >
                Explore Demo
              </Button>
            </div>
          </div>
        )}
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <footer className="bg-[#087F78] text-white mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-4">
            <PetNovaLogo variant="white" />
            <p className="text-sm text-[#E8F7F4] leading-relaxed">
              A New Era of Pet Healthcare. Combining evidence-based veterinary medicine with compassionate, low-stress care for every companion.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Hospital Links</h3>
            <ul className="space-y-2 text-sm text-[#E8F7F4]">
              <li><Link to="/" className="hover:text-white hover:underline">Home</Link></li>
              <li><Link to="/about" className="hover:text-white hover:underline">About Us</Link></li>
              <li><Link to="/services" className="hover:text-white hover:underline">Veterinary Services</Link></li>
              <li><Link to="/veterinarians" className="hover:text-white hover:underline">Our Veterinarians</Link></li>
              <li><Link to="/contact" className="hover:text-white hover:underline">Contact Us</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Patient Portals</h3>
            <ul className="space-y-2 text-sm text-[#E8F7F4]">
              <li><Link to="/login" className="hover:text-white hover:underline">Log In</Link></li>
              <li><Link to="/signup" className="hover:text-white hover:underline">Create Pet Owner Account</Link></li>
              <li><Link to="/demo" className="hover:text-white hover:underline">Explore Interactive Demo</Link></li>
              <li><Link to="/forgot-password" className="hover:text-white hover:underline">Reset Password</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Visit &amp; Emergency</h3>
            <ul className="space-y-2.5 text-sm text-[#E8F7F4]">
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{hospitalSettings?.address ?? 'Dhanmondi, Dhaka'}</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="tabular-nums">{hospitalSettings?.phone ?? '01234567895'}</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 text-[#FFD4C9]" aria-hidden="true" />
                <span>24/7 Emergency: <strong className="tabular-nums text-white">{hospitalSettings?.emergency_phone ?? '01765987415'}</strong></span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{hospitalSettings?.email ?? 'carepetnova-clinic@gmail.com'}</span>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{hospitalSettings?.opening_hours ?? 'Mon – Sat: 8:00 AM – 7:00 PM | Emergency Triage: 24/7'}</span>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/15">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#E8F7F4]">
            <p>© {new Date().getFullYear()} PetNova – Pet Care &amp; Veterinary Hospital. All rights reserved.</p>
            <p>Sample clinic details &amp; stock clinician portraits shown for demonstration.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
