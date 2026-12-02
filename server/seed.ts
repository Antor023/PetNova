import crypto from 'node:crypto';
import { db, hashPassword, generateId } from './db.ts';

const SERVICE_CATALOG = [
  {
    slug: 'general-consultation',
    name: 'General Consultation',
    short_description: 'Comprehensive nose-to-tail physical exams, wellness screenings, and personalized preventive plans.',
    full_description: 'Our general consultations cover cardiovascular auscultation, dental screening, ear and eye evaluation, coat assessment, and tailored nutrition or lifestyle guidance for puppies, kittens, adults, and senior companions.',
    what_to_expect: 'Your veterinarian reviews health history, performs a gentle 20-30 minute physical exam, answers questions, and outlines clear next steps.',
    prep_tips: 'Bring prior vaccine records, current medications, and a fresh stool sample if requested.',
    price_min: 300,
    price_max: 500,
    duration_minutes: 30,
    icon_name: 'Stethoscope',
  },
  {
    slug: 'vaccination',
    name: 'Vaccination',
    short_description: 'Core and lifestyle immunizations calibrated to your pet’s age, species, and regional exposure risk.',
    full_description: 'Protect your dog, cat, or small mammal against rabies, parvovirus, distemper, panleukopenia, feline leukemia, and Bordetella using low-stress handling and automated booster reminders.',
    what_to_expect: 'Brief pre-vaccine wellness check, gentle immunization, digital certificate update, and next-due reminder scheduling.',
    prep_tips: 'Inform the care team of any previous vaccine reactions or allergies before the appointment.',
    price_min: 200,
    price_max: 500,
    duration_minutes: 20,
    icon_name: 'Syringe',
  },
  {
    slug: 'surgery',
    name: 'Surgery',
    short_description: 'Modern soft-tissue, spay/neuter, and orthopedic surgical suites with continuous anesthesia monitoring.',
    full_description: 'From routine spay and neuter procedures to tumor removals and orthopedic repairs, every surgical patient receives pre-anesthetic bloodwork, dedicated warming support, and multiparameter monitoring.',
    what_to_expect: 'Morning drop-off, pre-surgical screening, pain-managed procedure, recovery supervision, and detailed home-care discharge instructions.',
    prep_tips: 'Withhold food after midnight before surgery unless instructed otherwise; water is usually allowed until morning.',
    price_min: 1000,
    price_max: 6000,
    duration_minutes: 90,
    icon_name: 'HeartPulse',
  },
  {
    slug: 'dental-care',
    name: 'Dental Care',
    short_description: 'Ultrasonic scaling, polishing, digital dental X-rays, and gentle periodontal care.',
    full_description: 'Dental disease affects most adult dogs and cats. Our dental suite provides full-mouth oral charting, digital radiography, ultrasonic tartar removal, and restorative extractions when needed.',
    what_to_expect: 'Oral assessment, safe anesthetized scaling and polishing, dental imaging, and take-home brushing guidance.',
    prep_tips: 'Follow pre-anesthetic fasting instructions provided at booking confirmation.',
    price_min: 1000,
    price_max: 5000,
    duration_minutes: 60,
    icon_name: 'Sparkles',
  },
  {
    slug: 'grooming',
    name: 'Grooming',
    short_description: 'Fear-free medical bathing, coat trims, sanitary grooming, ear cleaning, and nail care.',
    full_description: 'Hypoallergenic dermatological baths, breed-standard or comfort trims, gentle de-shedding, and nail trimming performed in a calm, low-noise environment supervised by veterinary technicians.',
    what_to_expect: 'Coat and skin check, warm soothing bath, blow-dry, brush-out, nail trim, and ear cleanse.',
    prep_tips: 'Share any skin sensitivities, arthritis, or anxiety triggers when booking.',
    price_min: 300,
    price_max: 500,
    duration_minutes: 60,
    icon_name: 'Scissors',
  },
  {
    slug: 'laboratory-testing',
    name: 'Laboratory Testing',
    short_description: 'Same-day in-house hematology, biochemistry panels, urinalysis, and digital imaging.',
    full_description: 'Rapid diagnostic capabilities including complete blood counts, organ chemistry profiles, thyroid panels, cytology, fecal parasitology, and digital radiography for fast clinical clarity.',
    what_to_expect: 'Gentle sample collection by a licensed technician with results reviewed by your vet, often within 30 minutes for in-house panels.',
    prep_tips: 'Ask if a fasting blood draw is recommended prior to your visit.',
    price_min: 1000,
    price_max: 2000,
    duration_minutes: 30,
    icon_name: 'FlaskConical',
  },
  {
    slug: 'emergency-treatment',
    name: 'Emergency Treatment',
    short_description: 'Rapid triage, oxygen therapy, IV stabilization, and urgent wound or toxin intervention.',
    full_description: 'Immediate stabilization for sudden illness, trauma, respiratory distress, toxin ingestion, or acute pain. Priority triage ensures critical patients are seen within minutes.',
    what_to_expect: 'Immediate nurse triage on arrival, rapid stabilization, diagnostic workup, and transparent treatment estimates.',
    prep_tips: 'Call our emergency line ahead while in transit so our triage bay is ready. Bring packaging of any ingested substance.',
    price_min: 1000,
    price_max: 6000,
    duration_minutes: 45,
    icon_name: 'Siren',
  },
  {
    slug: 'pet-nutrition-consultation',
    name: 'Pet Nutrition Consultation',
    short_description: 'Evidence-based weight management, allergy elimination diets, and life-stage meal planning.',
    full_description: 'Tailored caloric calculations, prescription therapeutic diet planning for kidney, GI, or skin conditions, and balanced feeding plans for growing puppies, kittens, and senior pets.',
    what_to_expect: 'Body condition scoring, diet audit, customized feeding schedule, and 4-week weight follow-up plan.',
    prep_tips: 'Take photos of your pet’s current food labels and list all daily treats or supplements.',
    price_min: 300,
    price_max: 500,
    duration_minutes: 30,
    icon_name: 'Apple',
  },
];

const VETS_CATALOG = [
  {
    email: 'tasmiah.rahman@petnova.local',
    demoEmail: 'demo-vet@demo.petnova.com',
    full_name: 'Dr. Tasmiah Rahman, DVM',
    specialization: 'Small Animal Internal Medicine',
    experience_years: 11,
    qualifications: 'DVM (UC Davis), Fear Free Certified',
    bio: 'Dr. Rahman leads preventive and internal medicine care at PetNova, specializing in endocrine disorders, senior pet mobility, and compassionate low-stress exams.',
    photo_url: '/src/assets/images/vet_dr_elena_1796143546100.jpg',
    consultation_fee: 1500,
    days: [1, 2, 3, 4, 5],
  },
  {
    email: 'hasan.mahmud@petnova.local',
    demoEmail: 'demo-vet-hasan@demo.petnova.com',
    full_name: 'Dr. Hasan Mahmud, DVM, DACVS',
    specialization: 'Veterinary Surgery & Orthopedics',
    experience_years: 14,
    qualifications: 'DVM, Diplomate ACVS (Small Animal)',
    bio: 'Board-certified veterinary surgeon focused on minimally invasive soft-tissue procedures, cruciate repair, and multimodal post-operative pain management.',
    photo_url: '/src/assets/images/vet_dr_marcus_1796143546325.jpg',
    consultation_fee: 2000,
    days: [1, 2, 4, 5, 6],
  },
  {
    email: 'priyonti@petnova.local',
    demoEmail: 'demo-vet-priyonti@demo.petnova.com',
    full_name: 'Dr. Priyonti, DVM',
    specialization: 'Feline Medicine & Dentistry',
    experience_years: 9,
    qualifications: 'DVM (Cornell), Certified Feline Practitioner',
    bio: 'Dr. Priyonti champions cat-friendly clinic practices, periodontal surgery, digital dental imaging, and gentle care for rabbits and small mammals.',
    photo_url: '/src/assets/images/vet_dr_priya_1796143547217.jpg',
    consultation_fee: 1000,
    days: [1, 3, 4, 5, 6],
  },
];

function dateOffset(daysFromToday: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + daysFromToday);
  return d.toISOString().slice(0, 10);
}

function nextWeekdayOffset(startOffset: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + startOffset);
  while (d.getDay() === 0) {
    d.setDate(d.getDate() + 1);
  }
  return d.toISOString().slice(0, 10);
}

export function seedInitialDatabase(): void {
  // 1. Hospital settings (production + demo copies)
  const prodSettings = db.prepare('SELECT id FROM hospital_settings WHERE is_demo = 0').get();
  if (!prodSettings) {
    db.prepare(
      `INSERT INTO hospital_settings (id, is_demo, hospital_name, tagline, address, phone, emergency_phone, email, opening_hours, cancellation_window_hours)
       VALUES (?, 0, ?, ?, ?, ?, ?, ?, ?, 2)`
    ).run(
      generateId(),
      'PetNova – Pet Care & Veterinary Hospital',
      'A New Era of Pet Healthcare',
      'Dhanmondi, Dhaka',
      '01234567895',
      '01765987415',
      'carepetnova-clinic@gmail.com',
      'Mon – Sat: 8:00 AM – 7:00 PM | Emergency Triage: 24/7'
    );
  } else {
    db.prepare(
      `UPDATE hospital_settings
       SET hospital_name = ?, tagline = ?, address = ?, phone = ?, emergency_phone = ?, email = ?, opening_hours = ?, cancellation_window_hours = 2, updated_at = datetime('now')
       WHERE is_demo = 0 AND (address = '420 Meadowbrook Avenue, Suite 100, Portland, OR 97205' OR email = 'care@petnova-clinic.example')`
    ).run(
      'PetNova – Pet Care & Veterinary Hospital',
      'A New Era of Pet Healthcare',
      'Dhanmondi, Dhaka',
      '01234567895',
      '01765987415',
      'carepetnova-clinic@gmail.com',
      'Mon – Sat: 8:00 AM – 7:00 PM | Emergency Triage: 24/7'
    );
  }

  // 2. Production Services Catalog
  const prodSvcCount = (db.prepare('SELECT COUNT(*) as c FROM services WHERE is_demo = 0').get() as { c: number }).c;
  if (prodSvcCount === 0) {
    const insertSvc = db.prepare(
      `INSERT INTO services (id, slug, name, short_description, full_description, what_to_expect, prep_tips, price_min, price_max, duration_minutes, icon_name, is_active, is_demo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0)`
    );
    for (const s of SERVICE_CATALOG) {
      insertSvc.run(
        generateId(),
        s.slug,
        s.name,
        s.short_description,
        s.full_description,
        s.what_to_expect,
        s.prep_tips,
        s.price_min,
        s.price_max,
        s.duration_minutes,
        s.icon_name
      );
    }
  } else {
    const legacyPrices: Record<string, [number, number]> = {
      'general-consultation': [55, 85],
      'vaccination': [35, 95],
      'surgery': [220, 950],
      'dental-care': [180, 480],
      'grooming': [45, 110],
      'laboratory-testing': [65, 240],
      'emergency-treatment': [120, 650],
      'pet-nutrition-consultation': [50, 90],
    };
    const updateSvcPrice = db.prepare(
      `UPDATE services SET price_min = ?, price_max = ? WHERE slug = ? AND price_min = ? AND price_max = ?`
    );
    for (const s of SERVICE_CATALOG) {
      const legacy = legacyPrices[s.slug];
      if (legacy) {
        updateSvcPrice.run(s.price_min, s.price_max, s.slug, legacy[0], legacy[1]);
      }
    }
  }

  // 3. Public Marketing Veterinarians Showcase (is_demo = 0)
  const prodVetCount = (db.prepare('SELECT COUNT(*) as c FROM veterinarians WHERE is_demo = 0').get() as { c: number }).c;
  if (prodVetCount === 0) {
    for (const v of VETS_CATALOG) {
      const vetId = generateId();
      db.prepare(
        `INSERT INTO veterinarians (id, profile_id, full_name, specialization, experience_years, qualifications, bio, photo_url, is_sample_photo, consultation_fee, is_active, is_demo)
         VALUES (?, NULL, ?, ?, ?, ?, ?, ?, 1, ?, 1, 0)`
      ).run(
        vetId,
        v.full_name,
        v.specialization,
        v.experience_years,
        v.qualifications,
        v.bio,
        v.photo_url,
        v.consultation_fee
      );
      for (const day of v.days) {
        db.prepare(
          `INSERT INTO vet_availability (id, vet_id, day_of_week, start_time, end_time, slot_minutes, is_active)
           VALUES (?, ?, ?, '09:00', '17:00', 30, 1)`
        ).run(generateId(), vetId, day);
      }
    }
  } else {
    db.prepare(`UPDATE veterinarians SET full_name = ?, bio = ? WHERE full_name = 'Dr. Elena Vance, DVM'`).run(
      'Dr. Tasmiah Rahman, DVM',
      'Dr. Rahman leads preventive and internal medicine care at PetNova, specializing in endocrine disorders, senior pet mobility, and compassionate low-stress exams.'
    );
    db.prepare(`UPDATE veterinarians SET full_name = ? WHERE full_name = 'Dr. Marcus Davies, DVM, DACVS'`).run(
      'Dr. Hasan Mahmud, DVM, DACVS'
    );
    db.prepare(`UPDATE veterinarians SET full_name = ?, bio = ? WHERE full_name = 'Dr. Priya Patel, DVM'`).run(
      'Dr. Priyonti, DVM',
      'Dr. Priyonti champions cat-friendly clinic practices, periodontal surgery, digital dental imaging, and gentle care for rabbits and small mammals.'
    );
    db.prepare(`UPDATE profiles SET full_name = 'Dr. Tasmiah Rahman, DVM (Sample Vet)' WHERE full_name = 'Dr. Elena Vance, DVM (Sample Vet)'`).run();
    db.prepare(`UPDATE profiles SET full_name = 'Dr. Hasan Mahmud, DVM, DACVS' WHERE full_name = 'Dr. Marcus Davies, DVM, DACVS'`).run();
    db.prepare(`UPDATE profiles SET full_name = 'Dr. Priyonti, DVM' WHERE full_name = 'Dr. Priya Patel, DVM'`).run();
    db.prepare(`UPDATE veterinarians SET consultation_fee = 1500 WHERE full_name = 'Dr. Tasmiah Rahman, DVM' AND consultation_fee = 70`).run();
    db.prepare(`UPDATE veterinarians SET consultation_fee = 2000 WHERE full_name = 'Dr. Hasan Mahmud, DVM, DACVS' AND consultation_fee = 95`).run();
    db.prepare(`UPDATE veterinarians SET consultation_fee = 1000 WHERE full_name = 'Dr. Priyonti, DVM' AND consultation_fee = 75`).run();
  }

  // 4. Sample Marketing Testimonials
  const testCount = (db.prepare('SELECT COUNT(*) as c FROM testimonials').get() as { c: number }).c;
  if (testCount === 0) {
    const sampleTestimonials = [
      {
        author_name: 'Nusrat Jahan (Sample Review)',
        pet_info: 'Owner of Barnaby, Golden Retriever',
        rating: 5,
        quote: 'Before switching to PetNova, Barnaby trembled in clinic lobbies. Dr. Rahman took ten minutes just to sit with him on the mat—now he walks right in wagging his tail, and every vaccination record is at my fingertips.',
      },
      {
        author_name: 'Tahmid Hossain (Sample Review)',
        pet_info: 'Owner of Miso, Domestic Shorthair',
        rating: 5,
        quote: 'When Miso needed dental extractions, PetNova walked us through the digital X-rays step by step and shared live recovery updates. Transparent pricing and zero surprises.',
      },
      {
        author_name: 'Farhana Akter (Sample Review)',
        pet_info: 'Owner of Clover, Holland Lop Rabbit',
        rating: 5,
        quote: 'Finding a clinic comfortable with rabbits and exotic pets used to take weeks. Booking online took under two minutes, and the discharge summary made home care effortless.',
      },
    ];
    for (const t of sampleTestimonials) {
      db.prepare(
        `INSERT INTO testimonials (id, author_name, pet_info, rating, quote, is_sample)
         VALUES (?, ?, ?, ?, ?, 1)`
      ).run(generateId(), t.author_name, t.pet_info, t.rating, t.quote);
    }
  } else {
    db.prepare(`UPDATE testimonials SET author_name = 'Nusrat Jahan (Sample Review)' WHERE author_name = 'Hannah R. (Sample Review)'`).run();
    db.prepare(`UPDATE testimonials SET author_name = 'Tahmid Hossain (Sample Review)' WHERE author_name = 'David K. (Sample Review)'`).run();
    db.prepare(`UPDATE testimonials SET author_name = 'Farhana Akter (Sample Review)' WHERE author_name = 'Sofia M. (Sample Review)'`).run();
    db.prepare(
      `UPDATE testimonials SET quote = REPLACE(quote, 'Dr. Vance', 'Dr. Rahman') WHERE quote LIKE '%Dr. Vance%'`
    ).run();
  }

  // 5. Optional initial production admin from environment variables (never hardcoded!)
  const envAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const envAdminPass = process.env.ADMIN_INITIAL_PASSWORD;
  if (envAdminEmail && envAdminPass && envAdminPass.length >= 8) {
    const existingAdmin = db.prepare('SELECT id FROM profiles WHERE email = ?').get(envAdminEmail) as { id: string } | undefined;
    if (!existingAdmin) {
      db.prepare(
        `INSERT INTO profiles (id, email, password_hash, full_name, phone, role, is_demo, is_active)
         VALUES (?, ?, ?, 'Hospital Administrator', '01234567895', 'admin', 0, 1)`
      ).run(generateId(), envAdminEmail, hashPassword(envAdminPass));
    }
  }

  // 6. Seed Demo Mode environment if not yet seeded
  const demoOwnerExists = db.prepare("SELECT id FROM profiles WHERE role = 'owner' AND is_demo = 1 LIMIT 1").get();
  if (!demoOwnerExists) {
    resetDemoData();
  } else {
    db.prepare(
      `UPDATE hospital_settings
       SET address = 'Dhanmondi, Dhaka', phone = '01234567895', emergency_phone = '01765987415', opening_hours = 'Mon – Sat: 8:00 AM – 7:00 PM | Demo Triage Active', updated_at = datetime('now')
       WHERE is_demo = 1 AND address = '420 Meadowbrook Avenue, Suite 100, Portland, OR 97205'`
    ).run();
    db.prepare(
      `UPDATE profiles SET email = 'demo_dashboard_petnova@gmail.com' WHERE email = 'demo-admin@demo.petnova.invalid' AND is_demo = 1`
    ).run();
    db.prepare(
      `UPDATE profiles SET email = 'demo-owner@demo.petnova.com' WHERE email = 'demo-owner@demo.petnova.invalid' AND is_demo = 1`
    ).run();
    db.prepare(
      `UPDATE profiles SET email = 'demo-vet@demo.petnova.com' WHERE email = 'demo-vet@demo.petnova.invalid' AND is_demo = 1`
    ).run();
    db.prepare(
      `UPDATE profiles SET email = 'demo-vet-hasan@demo.petnova.com' WHERE email = 'demo-vet-hasan@demo.petnova.invalid' AND is_demo = 1`
    ).run();
    db.prepare(
      `UPDATE profiles SET email = 'demo-vet-priyonti@demo.petnova.com' WHERE email = 'demo-vet-priyonti@demo.petnova.invalid' AND is_demo = 1`
    ).run();
    db.prepare(
      `UPDATE hospital_settings SET email = 'demo-desk@demo.petnova.com' WHERE is_demo = 1 AND email = 'demo-desk@demo.petnova.invalid'`
    ).run();
  }
}

export function resetDemoData(): void {
  // Wipe all demo rows in foreign-key-safe order
  db.exec('BEGIN TRANSACTION;');
  try {
    db.prepare('DELETE FROM sessions WHERE user_id IN (SELECT id FROM profiles WHERE is_demo = 1)').run();
    db.prepare('DELETE FROM prescriptions WHERE is_demo = 1').run();
    db.prepare('DELETE FROM medical_records WHERE is_demo = 1').run();
    db.prepare('DELETE FROM vaccinations WHERE is_demo = 1').run();
    db.prepare('DELETE FROM appointments WHERE is_demo = 1').run();
    db.prepare('DELETE FROM notifications WHERE is_demo = 1').run();
    db.prepare('DELETE FROM activity_log WHERE is_demo = 1').run();
    db.prepare('DELETE FROM contact_messages WHERE is_demo = 1').run();
    db.prepare('DELETE FROM pets WHERE is_demo = 1').run();
    db.prepare('DELETE FROM vet_time_off WHERE vet_id IN (SELECT id FROM veterinarians WHERE is_demo = 1)').run();
    db.prepare('DELETE FROM vet_availability WHERE vet_id IN (SELECT id FROM veterinarians WHERE is_demo = 1)').run();
    db.prepare('DELETE FROM veterinarians WHERE is_demo = 1').run();
    db.prepare('DELETE FROM services WHERE is_demo = 1').run();
    db.prepare('DELETE FROM hospital_settings WHERE is_demo = 1').run();
    db.prepare('DELETE FROM profiles WHERE is_demo = 1').run();

    // Demo Hospital Settings
    db.prepare(
      `INSERT INTO hospital_settings (id, is_demo, hospital_name, tagline, address, phone, emergency_phone, email, opening_hours, cancellation_window_hours)
       VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?, 2)`
    ).run(
      generateId(),
      'PetNova Demo Clinic (Sandbox)',
      'A New Era of Pet Healthcare — Demo Sandbox',
      'Dhanmondi, Dhaka',
      '01234567895',
      '01765987415',
      'demo-desk@demo.petnova.com',
      'Mon – Sat: 8:00 AM – 7:00 PM | Demo Triage Active'
    );

    // Demo Services (8 services)
    const demoServiceIds: Record<string, string> = {};
    for (const s of SERVICE_CATALOG) {
      const sid = generateId();
      demoServiceIds[s.slug] = sid;
      db.prepare(
        `INSERT INTO services (id, slug, name, short_description, full_description, what_to_expect, prep_tips, price_min, price_max, duration_minutes, icon_name, is_active, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1)`
      ).run(
        sid,
        s.slug,
        s.name,
        s.short_description,
        s.full_description,
        s.what_to_expect,
        s.prep_tips,
        s.price_min,
        s.price_max,
        s.duration_minutes,
        s.icon_name
      );
    }

    // Core 3 Demo Login Accounts (random unguessable server-only password hashes; never hardcoded in JS!)
    const randomDemoHash = () => hashPassword(crypto.randomBytes(32).toString('hex'));

    const demoOwnerId = generateId();
    const demoVetProfileId = generateId();
    const demoAdminId = generateId();

    db.prepare(
      `INSERT INTO profiles (id, email, password_hash, full_name, phone, avatar_url, role, is_demo, is_active)
       VALUES (?, 'demo-owner@demo.petnova.com', ?, 'Maya Lin (Sample Pet Owner)', '(555) 014-8821', '', 'owner', 1, 1)`
    ).run(demoOwnerId, randomDemoHash());

    db.prepare(
      `INSERT INTO profiles (id, email, password_hash, full_name, phone, avatar_url, role, is_demo, is_active)
       VALUES (?, 'demo-vet@demo.petnova.com', ?, 'Dr. Tasmiah Rahman, DVM (Sample Vet)', '(555) 018-4410', '/src/assets/images/vet_dr_elena_1796143546100.jpg', 'vet', 1, 1)`
    ).run(demoVetProfileId, randomDemoHash());

    db.prepare(
      `INSERT INTO profiles (id, email, password_hash, full_name, phone, avatar_url, role, is_demo, is_active)
       VALUES (?, 'demo_dashboard_petnova@gmail.com', ?, 'Jordan Brooks (Sample Admin)', '(555) 019-9001', '', 'admin', 1, 1)`
    ).run(demoAdminId, randomDemoHash());

    // Additional realistic sample owners so Admin Dashboard has rich multi-owner data
    const extraOwners = [
      { name: 'Liam Carter (Sample Owner)', email: 'liam.carter@demo.petnova.invalid', phone: '(555) 012-3310' },
      { name: 'Nora Hayes (Sample Owner)', email: 'nora.hayes@demo.petnova.invalid', phone: '(555) 013-5520' },
      { name: 'Owen Kim (Sample Owner)', email: 'owen.kim@demo.petnova.invalid', phone: '(555) 015-7741' },
      { name: 'Chloe Diaz (Sample Owner)', email: 'chloe.diaz@demo.petnova.invalid', phone: '(555) 016-6192' },
    ];
    const extraOwnerIds: string[] = [];
    for (const o of extraOwners) {
      const oid = generateId();
      extraOwnerIds.push(oid);
      db.prepare(
        `INSERT INTO profiles (id, email, password_hash, full_name, phone, role, is_demo, is_active)
         VALUES (?, ?, ?, ?, ?, 'owner', 1, 1)`
      ).run(oid, o.email, randomDemoHash(), o.name, o.phone);
    }

    // Demo Veterinarians (3 vets: Dr. Tasmiah Rahman linked to demoVetProfileId + Dr. Hasan Mahmud + Dr. Priyonti)
    const demoVetIds: string[] = [];
    VETS_CATALOG.forEach((v, idx) => {
      const profileId = idx === 0 ? demoVetProfileId : generateId();
      if (idx > 0) {
        db.prepare(
          `INSERT INTO profiles (id, email, password_hash, full_name, phone, avatar_url, role, is_demo, is_active)
           VALUES (?, ?, ?, ?, ?, ?, 'vet', 1, 1)`
        ).run(profileId, v.demoEmail, randomDemoHash(), v.full_name, `(555) 018-441${idx + 1}`, v.photo_url);
      }
      const vid = generateId();
      demoVetIds.push(vid);
      db.prepare(
        `INSERT INTO veterinarians (id, profile_id, full_name, specialization, experience_years, qualifications, bio, photo_url, is_sample_photo, consultation_fee, is_active, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 1, 1)`
      ).run(vid, profileId, v.full_name, v.specialization, v.experience_years, v.qualifications, v.bio, v.photo_url, v.consultation_fee);

      for (const day of [0, 1, 2, 3, 4, 5, 6]) {
        const active = v.days.includes(day) ? 1 : 0;
        db.prepare(
          `INSERT INTO vet_availability (id, vet_id, day_of_week, start_time, end_time, slot_minutes, is_active)
           VALUES (?, ?, ?, '09:00', '17:00', 30, ?)`
        ).run(generateId(), vid, day, active);
      }
    });
    // Ensure Demo Vet 0 is available today even if today is Sunday, so today's demo schedule works smoothly
    const todayDow = new Date().getDay();
    db.prepare('UPDATE vet_availability SET is_active = 1 WHERE vet_id = ? AND day_of_week = ?').run(demoVetIds[0], todayDow);

    // Demo Pets for Maya Lin (primary demo owner: 4 pets) + extra owners' pets (total 12 pets)
    const mayaPets = [
      {
        name: 'Barnaby',
        species: 'Dog',
        breed: 'Golden Retriever',
        dob: '2021-05-14',
        gender: 'Male',
        weight_kg: 29.4,
        photo_url: '/src/assets/images/wellness_pets_pair_1796143547518.jpg',
        medical_notes: 'Mild seasonal pollen sensitivity in spring. Loves peanut butter treats.',
      },
      {
        name: 'Miso',
        species: 'Cat',
        breed: 'Orange Tabby',
        dob: '2022-09-02',
        gender: 'Female',
        weight_kg: 4.3,
        photo_url: '/src/assets/images/vet_dr_priya_1796143547217.jpg',
        medical_notes: 'Indoor cat. Prefers quiet exam room with towel wrap.',
      },
      {
        name: 'Clover',
        species: 'Rabbit',
        breed: 'Holland Lop',
        dob: '2023-03-19',
        gender: 'Female',
        weight_kg: 1.8,
        photo_url: '',
        medical_notes: 'Timothy hay diet; monitor molar wear at semi-annual visits.',
      },
      {
        name: 'Pippin',
        species: 'Dog',
        breed: 'Pembroke Welsh Corgi',
        dob: '2024-02-11',
        gender: 'Male',
        weight_kg: 11.2,
        photo_url: '',
        medical_notes: 'High energy puppy-graduate; keep weight monitored for spinal health.',
      },
    ];

    const mayaPetIds: string[] = [];
    for (const p of mayaPets) {
      const pid = generateId();
      mayaPetIds.push(pid);
      db.prepare(
        `INSERT INTO pets (id, owner_id, name, species, breed, date_of_birth, gender, weight_kg, photo_url, medical_notes, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
      ).run(pid, demoOwnerId, p.name, p.species, p.breed, p.dob, p.gender, p.weight_kg, p.photo_url, p.medical_notes);
    }

    const otherPetsData = [
      { ownerIdx: 0, name: 'Atlas', species: 'Dog', breed: 'Border Collie', dob: '2020-08-21', gender: 'Male', weight: 21.5, notes: 'Agility dog; annual joint wellness check.' },
      { ownerIdx: 0, name: 'Willow', species: 'Cat', breed: 'Siamese Mix', dob: '2019-11-04', gender: 'Female', weight: 3.9, notes: 'Renal support wet diet.' },
      { ownerIdx: 1, name: 'Biscuit', species: 'Dog', breed: 'Beagle', dob: '2022-01-17', gender: 'Male', weight: 12.4, notes: 'Ear cleaning needed quarterly.' },
      { ownerIdx: 1, name: 'Pebble', species: 'Cat', breed: 'British Shorthair', dob: '2021-06-30', gender: 'Female', weight: 5.1, notes: 'Calm demeanor.' },
      { ownerIdx: 2, name: 'Koda', species: 'Dog', breed: 'Australian Shepherd', dob: '2020-03-12', gender: 'Male', weight: 24.0, notes: 'Sensitive stomach.' },
      { ownerIdx: 2, name: 'Juniper', species: 'Bird', breed: 'Cockatiel', dob: '2022-07-08', gender: 'Female', weight: 0.1, notes: 'Annual wing & beak wellness.' },
      { ownerIdx: 3, name: 'Otis', species: 'Dog', breed: 'French Bulldog', dob: '2021-10-25', gender: 'Male', weight: 11.8, notes: 'Brachycephalic airway monitoring.' },
      { ownerIdx: 3, name: 'Maple', species: 'Cat', breed: 'Maine Coon', dob: '2020-04-09', gender: 'Female', weight: 6.4, notes: 'Regular coat grooming.' },
    ];
    const otherPetIds: { id: string; ownerId: string; name: string }[] = [];
    for (const p of otherPetsData) {
      const pid = generateId();
      const oid = extraOwnerIds[p.ownerIdx];
      otherPetIds.push({ id: pid, ownerId: oid, name: p.name });
      db.prepare(
        `INSERT INTO pets (id, owner_id, name, species, breed, date_of_birth, gender, weight_kg, medical_notes, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
      ).run(pid, oid, p.name, p.species, p.breed, p.dob, p.gender, p.weight, p.notes);
    }

    // Demo Appointments across past (-28..-2 days), today (0), and upcoming (+1..+14 days)
    const svcSlugs = Object.keys(demoServiceIds);
    const insertAppt = db.prepare(
      `INSERT INTO appointments (id, pet_id, owner_id, vet_id, service_id, appointment_date, start_time, end_time, reason, status, cancelled_reason, is_demo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
    );

    const mayaApptRows = [
      { petIdx: 0, vetIdx: 0, svc: 'general-consultation', offset: -21, time: '10:00', end: '10:30', status: 'completed', reason: 'Annual spring wellness & allergy check' },
      { petIdx: 1, vetIdx: 2, svc: 'dental-care', offset: -12, time: '11:00', end: '12:00', status: 'completed', reason: 'Ultrasonic dental cleaning and tartar check' },
      { petIdx: 2, vetIdx: 0, svc: 'vaccination', offset: -5, time: '14:00', end: '14:30', status: 'completed', reason: 'Annual wellness & RHDV2 booster' },
      { petIdx: 0, vetIdx: 0, svc: 'vaccination', offset: 0, time: '10:30', end: '11:00', status: 'confirmed', reason: 'Bordetella booster before boarding' },
      { petIdx: 3, vetIdx: 0, svc: 'general-consultation', offset: 2, time: '11:30', end: '12:00', status: 'pending', reason: 'Puppy wellness weight & hip check' },
      { petIdx: 1, vetIdx: 2, svc: 'pet-nutrition-consultation', offset: 5, time: '15:00', end: '15:30', status: 'confirmed', reason: 'Hydration & urinary support meal plan' },
      { petIdx: 0, vetIdx: 1, svc: 'grooming', offset: -3, time: '16:00', end: '17:00', status: 'cancelled', reason: 'De-shedding bath (rescheduled by owner)' },
    ];

    const completedApptsForRecords: { apptId: string; petId: string; vetId: string; date: string; reason: string }[] = [];

    for (const a of mayaApptRows) {
      const apptId = generateId();
      const dateStr = a.offset === 0 ? dateOffset(0) : a.offset > 0 ? nextWeekdayOffset(a.offset) : dateOffset(a.offset);
      insertAppt.run(
        apptId,
        mayaPetIds[a.petIdx],
        demoOwnerId,
        demoVetIds[a.vetIdx],
        demoServiceIds[a.svc],
        dateStr,
        a.time,
        a.end,
        a.reason,
        a.status,
        a.status === 'cancelled' ? 'Owner requested different weekend time' : ''
      );
      if (a.status === 'completed') {
        completedApptsForRecords.push({
          apptId,
          petId: mayaPetIds[a.petIdx],
          vetId: demoVetIds[a.vetIdx],
          date: dateStr,
          reason: a.reason,
        });
      }
    }

    // Add 24 more appointments across extra owners & vets so Admin has 31+ realistic rows & rich charts!
    const timeSlots = ['09:00', '09:30', '10:00', '11:00', '13:00', '13:30', '14:30', '15:30', '16:00'];
    const endSlots = ['09:30', '10:00', '10:30', '11:30', '13:30', '14:00', '15:00', '16:00', '16:30'];
    const sampleReasons = [
      'Annual checkup and heartworm screening',
      'Skin rash follow-up',
      'Dental polishing and gum evaluation',
      'Post-op suture inspection',
      'Pre-surgical blood panel',
      'Limping assessment on front paw',
      'Weight management nutrition check',
      'Core vaccine booster series',
    ];

    for (let i = 0; i < 26; i++) {
      const pet = otherPetIds[i % otherPetIds.length];
      const vetIdx = i % 3;
      const svcSlug = svcSlugs[i % svcSlugs.length];
      const dayShift = (i % 20) - 14; // -14..+5 days
      const dateStr = dayShift === 0 ? dateOffset(0) : dateOffset(dayShift);
      const slotIdx = (i + vetIdx * 2) % timeSlots.length;
      // Avoid collision on same vet/date/time
      const existingSlot = db.prepare(
        "SELECT id FROM appointments WHERE vet_id = ? AND appointment_date = ? AND start_time = ? AND status <> 'cancelled'"
      ).get(demoVetIds[vetIdx], dateStr, timeSlots[slotIdx]);
      if (existingSlot) continue;

      const status = dayShift < 0 ? (i % 7 === 0 ? 'cancelled' : 'completed') : dayShift === 0 ? 'confirmed' : i % 2 === 0 ? 'confirmed' : 'pending';
      const aid = generateId();
      insertAppt.run(
        aid,
        pet.id,
        pet.ownerId,
        demoVetIds[vetIdx],
        demoServiceIds[svcSlug],
        dateStr,
        timeSlots[slotIdx],
        endSlots[slotIdx],
        sampleReasons[i % sampleReasons.length],
        status,
        status === 'cancelled' ? 'Schedule conflict' : ''
      );
      if (status === 'completed' && completedApptsForRecords.length < 10) {
        completedApptsForRecords.push({
          apptId: aid,
          petId: pet.id,
          vetId: demoVetIds[vetIdx],
          date: dateStr,
          reason: sampleReasons[i % sampleReasons.length],
        });
      }
    }

    // Medical records + prescriptions for completed visits
    const diagnoses = [
      { diag: 'Mild seasonal allergic dermatitis', treat: 'Antihistamine course + soothing oatmeal bath', notes: 'Coat healthy; no secondary infection noted. Recheck if scratching increases.', med: 'Cetirizine Veterinary', dose: '10 mg', freq: 'Once daily', dur: '14 days', instr: 'Give with morning meal' },
      { diag: 'Grade 1 periodontal tartar buildup', treat: 'Ultrasonic scaling, polishing & fluoride rinse', notes: 'All teeth intact and stable. Begin enzymatic brushing 3x/week.', med: 'Meloxicam Oral Suspension', dose: '0.1 mg/kg', freq: 'Once daily', dur: '3 days', instr: 'Administer after food only' },
      { diag: 'Healthy wellness checkup — normal vitals', treat: 'Preventive care & updated immunization', notes: 'Heart, lungs, and dental margins normal. Ideal body condition score 5/9.', med: 'Probiotic Chew', dose: '1 chew', freq: 'Daily', dur: '30 days', instr: 'Optional digestive support' },
      { diag: 'Mild acute otitis externa', treat: 'Ear canal flush and topical drops', notes: 'Owner instructed on gentle ear drying after baths.', med: 'Otomax Otic Drops', dose: '4 drops', freq: 'Twice daily', dur: '7 days', instr: 'Apply in left ear canal and massage base' },
    ];

    completedApptsForRecords.forEach((rec, idx) => {
      const d = diagnoses[idx % diagnoses.length];
      const mrId = generateId();
      db.prepare(
        `INSERT INTO medical_records (id, appointment_id, pet_id, vet_id, diagnosis, treatment, notes, visit_date, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
      ).run(mrId, rec.apptId, rec.petId, rec.vetId, d.diag, d.treat, d.notes, rec.date);

      db.prepare(
        `INSERT INTO prescriptions (id, medical_record_id, medication, dosage, frequency, duration, instructions, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
      ).run(generateId(), mrId, d.med, d.dose, d.freq, d.dur, d.instr);
    });

    // Vaccinations for Maya's pets & others
    const vaccEntries = [
      { petId: mayaPetIds[0], vetId: demoVetIds[0], name: 'Rabies (3-Year)', given: dateOffset(-180), due: dateOffset(915), batch: 'PN-RB-2041', notes: 'Right hind limb, no reaction' },
      { petId: mayaPetIds[0], vetId: demoVetIds[0], name: 'DHPP Core Booster', given: dateOffset(-21), due: dateOffset(344), batch: 'PN-DH-8812', notes: 'Annual core update' },
      { petId: mayaPetIds[1], vetId: demoVetIds[2], name: 'FVRCP Core Feline', given: dateOffset(-90), due: dateOffset(275), batch: 'PN-FV-3319', notes: 'Well tolerated' },
      { petId: mayaPetIds[2], vetId: demoVetIds[0], name: 'RHDV2 Vaccine', given: dateOffset(-5), due: dateOffset(360), batch: 'PN-RH-1105', notes: 'Annual rabbit immunization' },
      { petId: mayaPetIds[3], vetId: demoVetIds[0], name: 'Bordetella Oral', given: dateOffset(-335), due: dateOffset(30), batch: 'PN-BD-7704', notes: 'Due next month' },
    ];
    for (const v of vaccEntries) {
      db.prepare(
        `INSERT INTO vaccinations (id, pet_id, vet_id, vaccine_name, date_given, next_due_date, batch_number, notes, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
      ).run(generateId(), v.petId, v.vetId, v.name, v.given, v.due, v.batch, v.notes);
    }

    // Notifications for Demo Owner & Demo Vet
    db.prepare(
      `INSERT INTO notifications (id, user_id, title, message, type, is_read, is_demo)
       VALUES (?, ?, 'Appointment Confirmed', 'Barnaby’s Bordetella booster today at 10:30 AM with Dr. Tasmiah Rahman is confirmed.', 'success', 0, 1)`
    ).run(generateId(), demoOwnerId);
    db.prepare(
      `INSERT INTO notifications (id, user_id, title, message, type, is_read, is_demo)
       VALUES (?, ?, 'Vaccination Reminder', 'Pippin’s Bordetella booster is due in 30 days. Book a quick visit anytime.', 'reminder', 0, 1)`
    ).run(generateId(), demoOwnerId);
    db.prepare(
      `INSERT INTO notifications (id, user_id, title, message, type, is_read, is_demo)
       VALUES (?, ?, 'Today’s Schedule Ready', 'You have confirmed appointments waiting for consultation notes today.', 'info', 0, 1)`
    ).run(generateId(), demoVetProfileId);

    // Demo Contact Messages for Admin inbox
    const demoContacts = [
      { name: 'Samira Hassan (Sample Inquiry)', email: 'samira.sample@demo.petnova.invalid', subject: 'Senior Cat Dental Pricing', message: 'Hi team, could you share if pre-anesthetic bloodwork is included in the dental care package for an 11-year-old tabby?', status: 'new' },
      { name: 'Tyler Bennett (Sample Inquiry)', email: 'tyler.sample@demo.petnova.invalid', subject: 'Exotic Pet Hours', message: 'Do you offer weekend wellness visits for guinea pigs and rabbits?', status: 'in_review' },
      { name: 'Grace Miller (Sample Inquiry)', email: 'grace.sample@demo.petnova.invalid', subject: 'Transferring Vaccine Records', message: 'We just moved to Dhaka and would like to transfer our dog’s prior clinic records before booking.', status: 'resolved' },
    ];
    for (const c of demoContacts) {
      db.prepare(
        `INSERT INTO contact_messages (id, name, email, subject, message, status, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, 1)`
      ).run(generateId(), c.name, c.email, c.subject, c.message, c.status);
    }

    // Demo Activity Log entries
    const logs = [
      { actor: 'Dr. Tasmiah Rahman, DVM', action: 'completed', entity: 'appointment', details: 'Completed wellness & RHDV2 booster for Clover' },
      { actor: 'Maya Lin (Sample Pet Owner)', action: 'booked', entity: 'appointment', details: 'Scheduled Puppy wellness check for Pippin' },
      { actor: 'Dr. Priyonti, DVM', action: 'recorded', entity: 'medical_record', details: 'Added dental scaling report and Meloxicam prescription for Miso' },
      { actor: 'Jordan Brooks (Sample Admin)', action: 'verified', entity: 'service', details: 'Updated Emergency Treatment triage window guidelines' },
    ];
    for (const l of logs) {
      db.prepare(
        `INSERT INTO activity_log (id, actor_id, actor_name, action, entity_type, entity_id, details, is_demo)
         VALUES (?, ?, ?, ?, ?, '', ?, 1)`
      ).run(generateId(), demoAdminId, l.actor, l.action, l.entity, l.details);
    }

    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}
