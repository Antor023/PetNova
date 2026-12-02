# PetNova QA & Usability Testing Checklist

| Area | Verification Case | Status |
|---|---|---|
| **Public Website** | Home, About, Services, Veterinarians, Contact, and Explore Demo load without authentication | Verified |
| **Public Forms** | Contact form validates inputs (Zod), blocks honeypot spam, and persists to `contact_messages` | Verified |
| **Service & Vet Flows** | "Learn More" opens modal; "Book This Service" & "Book with this Vet" carry preselection through login | Verified |
| **Authentication** | Signup forces `role = 'owner'` and `is_demo = 0`; Remember Me controls persistent vs session cookie | Verified |
| **Route & Role Security** | Unauthenticated `/dashboard/*` redirects to `/login?redirect=...`; cross-role access renders 403 and API returns 403 | Verified |
| **Double-Booking Prevention** | Concurrent `POST /api/owner/appointments` for same vet/date/time rejects duplicate via partial unique index (`409`) | Verified |
| **Cancellation Window** | Cancelling frees slot; cancelling inside configured window is blocked with friendly error | Verified |
| **Vet Isolation** | Veterinarians only view/author records for patients with an appointment assigned to them | Verified |
| **Admin Soft-Deactivation** | Deleting vets/services with historical appointments safely deactivates them to preserve history | Verified |
| **Demo Mode Isolation** | `POST /api/demo-login` signs in server-side with zero passwords in client JS; `is_demo` strictly isolates demo & prod data | Verified |
| **Build & Responsive** | `npm run lint` and `npm run build` succeed cleanly; tested at 360px, 768px, 1024px, and 1440px | Verified |
