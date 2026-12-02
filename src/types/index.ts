export type UserRole = 'owner' | 'vet' | 'admin';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  avatar_url: string;
  role: UserRole;
  is_demo: number;
  is_active: number;
  notify_appointments: number;
  notify_reminders: number;
  vet_id?: string | null;
  created_at?: string;
}

export interface HospitalSettings {
  id: string;
  is_demo: number;
  hospital_name: string;
  tagline: string;
  address: string;
  phone: string;
  emergency_phone: string;
  email: string;
  opening_hours: string;
  cancellation_window_hours: number;
}

export interface ServiceItem {
  id: string;
  slug: string;
  name: string;
  short_description: string;
  full_description: string;
  what_to_expect: string;
  prep_tips: string;
  price_min: number;
  price_max: number;
  duration_minutes: number;
  icon_name: string;
  is_active: number;
}

export interface VetAvailabilityDay {
  id?: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  slot_minutes: number;
  is_active: number;
}

export interface Veterinarian {
  id: string;
  profile_id: string | null;
  full_name: string;
  specialization: string;
  experience_years: number;
  qualifications: string;
  bio: string;
  photo_url: string;
  is_sample_photo: number;
  consultation_fee: number;
  is_active: number;
  availability?: VetAvailabilityDay[];
}

export interface Testimonial {
  id: string;
  author_name: string;
  pet_info: string;
  rating: number;
  quote: string;
  is_sample: number;
}

export interface Pet {
  id: string;
  owner_id: string;
  owner_name?: string;
  owner_email?: string;
  owner_phone?: string;
  name: string;
  species: string;
  breed: string;
  date_of_birth: string;
  gender: 'Male' | 'Female' | 'Unknown';
  weight_kg: number;
  photo_url: string;
  medical_notes: string;
  created_at?: string;
}

export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface Appointment {
  id: string;
  pet_id: string;
  owner_id: string;
  vet_id: string;
  service_id: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  reason: string;
  status: AppointmentStatus;
  cancelled_reason: string;
  pet_name?: string;
  pet_species?: string;
  pet_breed?: string;
  owner_name?: string;
  owner_phone?: string;
  vet_name?: string;
  vet_specialization?: string;
  service_name?: string;
  service_duration?: number;
}

export interface Prescription {
  id: string;
  medical_record_id: string;
  medication: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

export interface MedicalRecord {
  id: string;
  appointment_id: string | null;
  pet_id: string;
  vet_id: string;
  diagnosis: string;
  treatment: string;
  notes: string;
  visit_date: string;
  pet_name?: string;
  pet_species?: string;
  owner_name?: string;
  vet_name?: string;
  prescriptions?: Prescription[];
}

export interface Vaccination {
  id: string;
  pet_id: string;
  vet_id: string;
  vaccine_name: string;
  date_given: string;
  next_due_date: string;
  batch_number: string;
  notes: string;
  pet_name?: string;
  vet_name?: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: string;
  is_read: number;
  created_at: string;
}

export interface ActivityLogItem {
  id: string;
  actor_id: string | null;
  actor_name: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details: string;
  created_at: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'in_review' | 'resolved';
  created_at: string;
}
