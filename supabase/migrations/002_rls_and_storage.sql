-- PetNova Row Level Security & Storage Policies (002_rls_and_storage.sql)

-- Helper SECURITY DEFINER functions avoid recursive RLS lookups on profiles
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.current_user_is_demo()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE((SELECT is_demo FROM public.profiles WHERE id = auth.uid()), false);
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_role() = 'admin';
$$;

CREATE OR REPLACE FUNCTION public.current_vet_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.veterinarians WHERE profile_id = auth.uid() LIMIT 1;
$$;

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.veterinarians ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vet_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vet_time_off ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vaccinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hospital_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;

-- Profiles: users read/update own profile; admins manage matching is_demo scope
CREATE POLICY profiles_select ON public.profiles FOR SELECT
  USING (id = auth.uid() OR (public.is_admin() AND is_demo = public.current_user_is_demo()));

CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid()
    AND role = public.current_user_role()
    AND is_demo = public.current_user_is_demo()
  );

-- Pets: Owners CRUD own pets; Vets read ONLY pets with whom they have an appointment; Admins manage matching is_demo
CREATE POLICY pets_owner_all ON public.pets FOR ALL
  USING (owner_id = auth.uid() AND is_demo = public.current_user_is_demo())
  WITH CHECK (owner_id = auth.uid() AND is_demo = public.current_user_is_demo());

CREATE POLICY pets_vet_select ON public.pets FOR SELECT
  USING (
    public.current_user_role() = 'vet'
    AND is_demo = public.current_user_is_demo()
    AND EXISTS (
      SELECT 1 FROM public.appointments a
      WHERE a.pet_id = pets.id AND a.vet_id = public.current_vet_id() AND a.is_demo = pets.is_demo
    )
  );

CREATE POLICY pets_admin_all ON public.pets FOR ALL
  USING (public.is_admin() AND is_demo = public.current_user_is_demo())
  WITH CHECK (public.is_admin() AND is_demo = public.current_user_is_demo());

-- Public read-only tables (anon limited to non-demo active rows)
CREATE POLICY services_public_read ON public.services FOR SELECT
  USING ((auth.uid() IS NULL AND is_active = true AND is_demo = false) OR (auth.uid() IS NOT NULL AND is_demo = public.current_user_is_demo()));

CREATE POLICY services_admin_write ON public.services FOR ALL
  USING (public.is_admin() AND is_demo = public.current_user_is_demo())
  WITH CHECK (public.is_admin() AND is_demo = public.current_user_is_demo());

CREATE POLICY vets_public_read ON public.veterinarians FOR SELECT
  USING ((auth.uid() IS NULL AND is_active = true AND is_demo = false) OR (auth.uid() IS NOT NULL AND is_demo = public.current_user_is_demo()));

CREATE POLICY vets_update_own ON public.veterinarians FOR UPDATE
  USING (profile_id = auth.uid() AND is_demo = public.current_user_is_demo())
  WITH CHECK (profile_id = auth.uid() AND is_demo = public.current_user_is_demo());

CREATE POLICY vets_admin_all ON public.veterinarians FOR ALL
  USING (public.is_admin() AND is_demo = public.current_user_is_demo())
  WITH CHECK (public.is_admin() AND is_demo = public.current_user_is_demo());

CREATE POLICY settings_read ON public.hospital_settings FOR SELECT
  USING ((auth.uid() IS NULL AND is_demo = false) OR (auth.uid() IS NOT NULL AND is_demo = public.current_user_is_demo()));

CREATE POLICY settings_admin_write ON public.hospital_settings FOR UPDATE
  USING (public.is_admin() AND is_demo = public.current_user_is_demo())
  WITH CHECK (public.is_admin() AND is_demo = public.current_user_is_demo());

CREATE POLICY testimonials_public_read ON public.testimonials FOR SELECT USING (true);

-- Contact messages: anon can insert only; admin reads/updates matching is_demo
CREATE POLICY contact_anon_insert ON public.contact_messages FOR INSERT
  WITH CHECK (is_demo = false);

CREATE POLICY contact_admin_all ON public.contact_messages FOR ALL
  USING (public.is_admin() AND is_demo = public.current_user_is_demo());

-- Appointments: Owner, assigned Vet, Admin (all isolated by is_demo)
CREATE POLICY appt_owner_select ON public.appointments FOR SELECT
  USING (owner_id = auth.uid() AND is_demo = public.current_user_is_demo());

CREATE POLICY appt_owner_insert ON public.appointments FOR INSERT
  WITH CHECK (owner_id = auth.uid() AND is_demo = public.current_user_is_demo());

CREATE POLICY appt_owner_update ON public.appointments FOR UPDATE
  USING (owner_id = auth.uid() AND is_demo = public.current_user_is_demo())
  WITH CHECK (owner_id = auth.uid() AND is_demo = public.current_user_is_demo());

CREATE POLICY appt_vet_rw ON public.appointments FOR ALL
  USING (vet_id = public.current_vet_id() AND is_demo = public.current_user_is_demo())
  WITH CHECK (vet_id = public.current_vet_id() AND is_demo = public.current_user_is_demo());

CREATE POLICY appt_admin_all ON public.appointments FOR ALL
  USING (public.is_admin() AND is_demo = public.current_user_is_demo())
  WITH CHECK (public.is_admin() AND is_demo = public.current_user_is_demo());

-- Medical Records, Prescriptions, Vaccinations: Owner read-only, Vet assigned-patient write, Admin full (all isolated by is_demo)
CREATE POLICY mr_owner_read ON public.medical_records FOR SELECT
  USING (
    is_demo = public.current_user_is_demo()
    AND EXISTS (SELECT 1 FROM public.pets p WHERE p.id = medical_records.pet_id AND p.owner_id = auth.uid())
  );

CREATE POLICY mr_vet_rw ON public.medical_records FOR ALL
  USING (
    public.current_user_role() = 'vet'
    AND is_demo = public.current_user_is_demo()
    AND EXISTS (SELECT 1 FROM public.appointments a WHERE a.pet_id = medical_records.pet_id AND a.vet_id = public.current_vet_id())
  )
  WITH CHECK (
    vet_id = public.current_vet_id()
    AND is_demo = public.current_user_is_demo()
  );

CREATE POLICY mr_admin_all ON public.medical_records FOR ALL
  USING (public.is_admin() AND is_demo = public.current_user_is_demo());

-- Notifications & Activity Log
CREATE POLICY notif_own ON public.notifications FOR ALL
  USING (user_id = auth.uid() AND is_demo = public.current_user_is_demo());

CREATE POLICY activity_admin ON public.activity_log FOR SELECT
  USING (public.is_admin() AND is_demo = public.current_user_is_demo());

-- Storage Buckets & Policies (pet-photos, avatars)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('pet-photos', 'pet-photos', true, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('avatars', 'avatars', true, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY storage_own_folder_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('pet-photos', 'avatars')
    AND (storage.foldername(name))[1] = CASE WHEN public.current_user_is_demo() THEN 'demo' ELSE auth.uid()::text END
  );
