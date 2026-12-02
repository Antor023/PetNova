-- PetNova Triggers, RPC Slot Functions & Catalog Seed (003_functions_and_seed.sql)

-- Automatically create a Pet Owner profile on signup; clients can NEVER pass a privileged role
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone, role, is_demo)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'Pet Owner'),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    'owner',
    COALESCE((NEW.raw_app_meta_data->>'is_demo')::boolean, false)
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Compute available time slots for a vet and date
CREATE OR REPLACE FUNCTION public.get_available_slots(p_vet_id UUID, p_date DATE)
RETURNS TABLE(slot_time TIME)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_dow SMALLINT := EXTRACT(DOW FROM p_date);
  v_start TIME;
  v_end TIME;
  v_step INT;
  v_active BOOLEAN;
  v_curr TIME;
BEGIN
  IF p_date < CURRENT_DATE THEN
    RETURN;
  END IF;

  IF EXISTS (SELECT 1 FROM public.vet_time_off WHERE vet_id = p_vet_id AND off_date = p_date) THEN
    RETURN;
  END IF;

  SELECT start_time, end_time, slot_minutes, is_active
    INTO v_start, v_end, v_step, v_active
    FROM public.vet_availability
    WHERE vet_id = p_vet_id AND day_of_week = v_dow;

  IF NOT FOUND OR NOT v_active THEN
    RETURN;
  END IF;

  v_curr := v_start;
  WHILE (v_curr + make_interval(mins => v_step)) <= v_end LOOP
    IF NOT (p_date = CURRENT_DATE AND v_curr <= LOCALTIME)
       AND NOT EXISTS (
         SELECT 1 FROM public.appointments a
         WHERE a.vet_id = p_vet_id
           AND a.appointment_date = p_date
           AND a.start_time = v_curr
           AND a.status <> 'cancelled'
       ) THEN
      slot_time := v_curr;
      RETURN NEXT;
    END IF;
    v_curr := v_curr + make_interval(mins => v_step);
  END LOOP;
END;
$$;

-- Transactional appointment booking preventing race-condition double-booking
CREATE OR REPLACE FUNCTION public.book_appointment(
  p_pet_id UUID,
  p_vet_id UUID,
  p_service_id UUID,
  p_date DATE,
  p_start_time TIME,
  p_reason TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_owner_id UUID := auth.uid();
  v_is_demo BOOLEAN := public.current_user_is_demo();
  v_appt_id UUID;
BEGIN
  IF p_date < CURRENT_DATE THEN
    RAISE EXCEPTION 'Cannot book appointments in the past.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.pets WHERE id = p_pet_id AND owner_id = v_owner_id AND is_demo = v_is_demo) THEN
    RAISE EXCEPTION 'Pet not found for your account.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.get_available_slots(p_vet_id, p_date) WHERE slot_time = p_start_time) THEN
    RAISE EXCEPTION 'Selected slot is unavailable.';
  END IF;

  INSERT INTO public.appointments (pet_id, owner_id, vet_id, service_id, appointment_date, start_time, end_time, reason, status, is_demo)
  VALUES (p_pet_id, v_owner_id, p_vet_id, p_service_id, p_date, p_start_time, p_start_time + interval '30 minutes', p_reason, 'pending', v_is_demo)
  RETURNING id INTO v_appt_id;

  RETURN v_appt_id;
EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'This slot was just booked by another patient. Please select another open time.';
END;
$$;
