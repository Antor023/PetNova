# PetNova User Flow Diagrams

## 1. Appointment Booking Flow (Pet Owner)
```mermaid
flowchart TD
  A[Public Home / Services / Vets] --> B{Authenticated Owner?}
  B -- No --> C[Login or Sign Up with redirect param]
  C --> D[Redirect to Booking Wizard]
  B -- Yes --> D
  D --> E[Select Pet]
  E --> F[Select Service]
  F --> G[Select Veterinarian & Date]
  G --> H[Fetch Live Open Slots via /api/slots]
  H --> I{Slots Available?}
  I -- No --> G
  I -- Yes --> J[Pick Time Slot & Enter Reason]
  J --> K[Atomic DB Transaction + Unique Index Check]
  K -- Conflict 409 --> H
  K -- Success 201 --> L[Pending Status + Owner & Vet Notifications]
```

## 2. Veterinarian Consultation Flow
```mermaid
flowchart TD
  A[Vet Overview / Calendar] --> B[View Today's Assigned Visits]
  B --> C[Confirm Pending Appointment]
  C --> D[Open Record Consultation Modal]
  D --> E[Enter Diagnosis, Treatment & Notes]
  E --> F[Add Prescriptions & Optional Vaccine]
  F --> G[Save Record -> Marks Appointment Completed]
  G --> H[Owner Sees Record Read-Only & Receives Notification]
```

## 3. Administrator Management Flow
```mermaid
flowchart TD
  A[Admin Overview + Recharts Analytics] --> B{Select Module}
  B --> C[Users: Provision Vet / Admin]
  B --> D[Appointments: Reassign Vet / Update Status]
  B --> E[Vets & Services: Edit or Soft-Deactivate]
  B --> F[Messages & Hospital Info: Respond / Update Config]
  E --> G{Has Past Appointments?}
  G -- Yes --> H[Soft-Deactivate Preserving History]
  G -- No --> I[Delete Record with Confirmation]
```

## 4. Public Demo Mode Entry Flow
```mermaid
flowchart TD
  A[Instructor Opens Site] --> B[Browse Public Pages Without Login]
  B --> C[Click Explore Demo in Navbar or Promo]
  C --> D[Choose Owner / Vet / Admin Card]
  D --> E[POST /api/demo-login with Role Only]
  E --> F[Server Signs In Isolated is_demo=1 Account]
  F --> G[Redirect to Role Dashboard + Persistent Demo Banner]
  G --> H[Switch Role / Reset Demo Data / Exit Demo]
```
