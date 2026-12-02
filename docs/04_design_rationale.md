# PetNova Design Rationale

## 1. Color System & Brand Tone
Veterinary healthcare calls for calm trust rather than cold corporate gray or heavy dark themes. PetNova uses a bright clinical-mint and teal palette paired with warm coral highlights:
- **Deep Teal (`#087F78`)** anchors primary buttons, interactive links, and footer surfaces, providing strong contrast (≥ 4.9:1 with white text) for WCAG 2.1 AA legibility.
- **Primary Teal (`#159D91`)** highlights secondary accents, icons, and chart series without placing small white text on it.
- **Light Mint (`#E8F7F4`)** & **Secondary Off-White (`#F7FBFA`)** gently separate clinical panels and alternate landing bands while preserving an airy 60% white canvas.
- **Soft Peach (`#FFF3E8`)** & **Coral Accent (`#FF8066`)** draw warm attention to the **Explore Demo** action, emergency triage callouts, and pending status indicators—paired with deep burnt coral text (`#9E341F`) so contrast remains compliant.
- **Main Text (`#263B46`)** & **Muted Text (`#5B6B74`)** avoid harsh pure black while surpassing the 4.5:1 body text contrast requirement.

## 2. Typography
- **Headings (`Poppins`):** Friendly geometric proportions convey warmth and modern clinical professionalism. Headlines apply `text-wrap: balance` to prevent orphan words.
- **Body (`Inter`):** High x-height and open apertures support rapid scanning in forms, medical histories, and dense administrative tables.
- **Numeric Discipline (`tabular-nums` / `JetBrains Mono`):** All dates, appointment times, fees, weights, and dashboard counters use tabular lining numerals to eliminate horizontal jitter.

## 3. Layout & Spatial Hierarchy
- **Public Marketing Layout:** Follows a Proposition → Capabilities → Proof → Action rhythm with a balanced 2-column hero split (`items-stretch`), clear focal CTA (`Book an Appointment`), and dedicated **Explore Demo** path for course evaluation.
- **Dashboard Layout:** Uses a consistent `256px` desktop sidebar + mobile slide-over drawer, single-level card elevation (`border border-[#DCEBE8]`), and clean whitespace instead of nested bordered cards.
- **Persistent Demo Mode Banner:** Anchored cleanly at the top of dashboards only during Demo Mode so evaluators always know they are in an isolated sandbox and can switch roles or reset data in one click.
