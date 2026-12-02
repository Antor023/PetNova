# Usability Heuristics & WCAG 2.1 AA Compliance

## Nielsen's 10 Usability Heuristics Applied
1. **Visibility of System Status:** Status badges always combine icon + text label + color (`Pending`, `Confirmed`, `Completed`, `Cancelled`); loading skeletons, submission spinners, and `aria-live` toast notifications confirm every action.
2. **Match Between System and the Real World:** Plain everyday clinical language ("Book Appointment", "Next Due Date", "Clinical Notes") tailored to non-technical pet owners.
3. **User Control and Freedom:** Reschedule, cancel (with clear window explanation), dismissible demo quick tour, modal `Esc` key close, and 1-click "Exit Demo".
4. **Consistency and Standards:** Unified 3-zone public header, shared sidebar shell across all three portals, and standardized search/sort/pagination controls (`AdminDataTable`).
5. **Error Prevention:** Live slot lookup prevents selecting unavailable times; database partial unique index blocks concurrent double-booking; confirmation dialogs guard every deletion; past dates and future pet birth dates are rejected.
6. **Recognition Rather Than Recall:** Service cards display price range and duration upfront; booking preselects service/vet when launched from public pages; pet age auto-calculates from DOB.
7. **Flexibility and Efficiency of Use:** Vets can record consultations and mark appointments complete in a single modal; admins have instant search, role/status filters, and column sorting.
8. **Aesthetic and Minimalist Design:** Bright whitespace-first surfaces, zero decorative pulsing dots, zero cluttered pill sandwiches, and scannable 2-column forms.
9. **Help Users Recognize, Diagnose, and Recover from Errors:** Inline Zod validation messages linked via `aria-describedby`, plus styled 403/404 pages with direct recovery links.
10. **Help and Documentation:** Service "Learn More" modals explain what to expect & preparation tips; Demo Mode includes a dismissible role-specific quick tour.

## WCAG 2.1 AA Accessibility Checklist
- **Perceivable:** ≥ 4.5:1 text contrast (`#263B46` / `#5B6B74` on `#FFFFFF`, `#FFFFFF` on `#087F78`); descriptive `alt` text on all images with graceful fallback containers; status never conveyed by color alone.
- **Operable:** Skip-to-content links on both public and dashboard layouts; visible `2px` `#087F78` `focus-visible` outlines; `Esc` closes modals and mobile drawers; ≥ 44×44 px touch targets on interactive buttons/links.
- **Understandable:** Explicit `<label htmlFor>` associations, `aria-invalid`, and `aria-describedby` error messages; consistent page `<title>` format (`Page Name | PetNova`).
- **Robust:** Semantic HTML5 landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`, `<aside>`), `aria-modal="true"` dialogs, and `prefers-reduced-motion` CSS support.
