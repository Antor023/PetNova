# PetNova Information Architecture & Sitemap

```text
PetNova
├── Public Website (No Authentication Required)
│   ├── /                     Home (Hero, Stats, Services, Featured Vets, Why PetNova, How It Works, Testimonials, Emergency, FAQ, Demo Promo)
│   ├── /about                About Us (Mission, Vision, Values, Facilities, Trust Signals)
│   ├── /services             Services Catalog (8 Services, Search, Learn More Modal, Book This Service)
│   ├── /veterinarians        Veterinarians Directory (Clinicians, Availability, Book with this Vet)
│   ├── /contact              Contact Us (Validated Form -> contact_messages, Hospital Info, Map)
│   └── /demo                 Explore Demo Entry (Owner / Vet / Admin 1-Click Server-Side Demo)
│
├── Authentication & System Routes
│   ├── /login                Sign In (Email/Password, Remember Me, Forgot Password link)
│   ├── /signup               Pet Owner Registration (Always creates role='owner')
│   ├── /forgot-password      Password Recovery Request (Blocked for Demo accounts)
│   ├── /reset-password       Password Reset Completion
│   ├── /admin-setup          One-Time Initial Production Admin Claim (Auto-locks)
│   ├── /403                  Not Authorized Page
│   └── *                     Styled 404 Not Found Page
│
├── Pet Owner Dashboard (/dashboard/owner — Role: owner)
│   ├── /dashboard/owner              Overview (Stats, Upcoming Visits, Notifications, Pets Summary)
│   ├── /dashboard/owner/pets         Pet CRUD (Add/View/Edit/Delete + Photo Upload)
│   ├── /dashboard/owner/appointments Booking Wizard, Reschedule & Cancellation Window
│   ├── /dashboard/owner/records      Read-Only Consultations, Prescriptions & Vaccinations
│   └── /dashboard/owner/settings     Profile, Avatar, Password, Preferences, Account Deletion
│
├── Veterinarian Dashboard (/dashboard/vet — Role: vet)
│   ├── /dashboard/vet                Overview & Day/Week/Month Calendar
│   ├── /dashboard/vet/appointments   Assigned Appointments & Consultation Recording
│   ├── /dashboard/vet/patients       Assigned Patients Chart, Notes & Vaccinations
│   ├── /dashboard/vet/availability   Weekly Working Hours & Days Off
│   └── /dashboard/vet/profile        Bio, Qualifications & Portrait
│
└── Administrator Dashboard (/dashboard/admin — Role: admin)
    ├── /dashboard/admin              KPI Analytics, 3 Recharts Visuals & Activity Log
    ├── /dashboard/admin/users        Users & Secure Vet/Admin Provisioning
    ├── /dashboard/admin/pets         Hospital Pet Registry
    ├── /dashboard/admin/veterinarians Clinicians & Soft-Deactivation
    ├── /dashboard/admin/appointments Schedule Oversight & Vet Reassignment
    ├── /dashboard/admin/services     Service Catalog & Soft-Deactivation
    ├── /dashboard/admin/records      Medical Records Audit
    ├── /dashboard/admin/messages     Contact Inquiries Workflow
    └── /dashboard/admin/settings     Hospital Information & Cancellation Window
```
