<div align="center">

![MediConnect Hero Banner](docs/images/hero-banner.jpg)

# MediConnect — Cloud-Based Medical Appointment & ABDM Healthcare Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-0891B2.svg?style=for-the-badge)](LICENSE)
[![React 19](https://img.shields.io/badge/React-19.2-0891B2?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![Vite 8](https://img.shields.io/badge/Vite-8.0-16A34A?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-20_LTS-15803D?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-4.21-134E4A?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-7%2F8-16A34A?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![AWS](https://img.shields.io/badge/AWS-EC2_%7C_S3_%7C_IAM_%7C_VPC-0E7490?style=for-the-badge&logo=amazonwebservices&logoColor=white)](https://aws.amazon.com/)

**A production-grade, WCAG AAA accessible MERN healthcare platform deployed on a secure Two-Tier AWS VPC Architecture — featuring AI Symptom Triage, Live WebRTC Video Teleconsultations, Ambient Voice-to-Prescription Scribe, Real-Time Drug-Allergy Safety Guards, QR-Verifiable S3 Digital Prescriptions, ABDM Consent Management, and HL7 FHIR R4 Export.**

[Features](#-key-features) •
[Cloud Architecture](#-two-tier-aws-cloud-architecture) •
[Screenshots](#-screenshots--live-aws-evidence) •
[Quick Start](#-local-development-setup) •
[AWS Deployment](#-two-tier-aws-ec2-deployment--rollback) •
[Security](SECURITY.md)

</div>

---

## ✨ Key Features

### Clinical AI & Smart Consultation Tools
- **AI Symptom Checker & Smart Specialist Triage** — Patients describe symptoms in plain language (with duration & severity); the triage engine classifies urgency (*Routine / Moderate / High Priority*), surfaces first-aid guidance, and automatically filters live available specialists.
- **Built-In Live Video Teleconsultation Room (WebRTC)** — Approved appointments include a 1-click **Join Video Call** button opening an encrypted video room inside MediConnect, with a direct **Write Digital Rx** shortcut for doctors during or after the call.
- **Ambient Voice-to-Prescription Clinical Scribe** — Doctors dictate clinical diagnoses, medications (dosage/frequency/duration), and advice via the Web Speech API (or built-in demo dictation) to auto-populate the digital prescription pad.
- **Real-Time Drug-Allergy Conflict Guard** — Cross-checks prescribed drugs against the patient's recorded allergies (including drug-class cross-reactivity such as *Penicillin → Amoxicillin/Augmentin* and *NSAID/Aspirin → Ibuprofen/Diclofenac*) and blocks unsafe submission without explicit clinical override.
- **QR-Verifiable Digital E-Prescriptions on Amazon S3** — Generates styled, printable HTML prescriptions embedded with a scannable verification QR code and allergy safety badge, uploaded directly from RAM to a private Amazon S3 bucket (`prescriptions/`) and accessed via **1-hour Pre-Signed URLs**.

### ABDM-Ready Health Vault & Patient Continuity
- **14-Digit ABHA Health ID & Granular ABDM Consent Manager** — Every patient receives an ABHA-style Health ID (`91-XXXX-XXXX-XXXX` / `user@abdm`) and per-doctor **Grant / Revoke Consent** toggles controlling doctor access to their Lab Reports Vault and Vitals History.
- **Patient Lab Reports Vault (AWS S3 `lab-reports/`)** — Patients upload past Blood Tests, X-Rays, ECGs, and MRIs to private S3 storage and share consented access with their treating doctor.
- **Longitudinal Vitals Trend Charts & High-Risk Alerts** — Interactive SVG trend charts tracking Systolic/Diastolic BP, Heart Rate, Blood Sugar, Weight, and SpO2, with automatic elevated-reading warnings.
- **HL7 FHIR R4 Health Record Export** — One-click download of a standards-compliant HL7 FHIR R4 Bundle JSON (`Patient`, `Observation`, and `MedicationRequest` resources).
- **Immutable DPDP Security Audit Log** — Chronological log recording every vitals update, S3 report download, consent toggle, doctor vault inspection, and FHIR export.

### Core Appointment & Clinic Management
- **Conflict-Free 30-Minute Slot Engine** — Atomic UTC day-range queries plus MongoDB compound indexing `(doctorId, date, timeSlot)` prevent double bookings for both doctors and patients.
- **Doctor Live Availability Toggle & Smart Specialist Recommendations** — Doctors switch between *Available* and *On Leave / Busy* in real time; when a specialist is on leave, patients are automatically shown alternative available specialists with 1-click switching.
- **Verified Post-Visit Ratings & Reviews** — Patients with a `completed` appointment submit verified 1–5 star reviews that recalculate the doctor's rating live.
- **WCAG AAA Accessible Clinical UI (`v4-ui-pro-max`)** — Calm Medical Teal (`#0891B2`) + Health Green (`#16A34A`) palette, `Figtree` + `Noto Sans` typography, visible keyboard focus rings, crisp SVG icons, and an accessible **Light / Dark Theme Switcher** in the Navbar.

---

## 🏗️ Two-Tier AWS Cloud Architecture

MediConnect is deployed in **AWS `ap-south-1` (Mumbai)** using a hardened **Two-Tier VPC Architecture**:

1. **Tier 1 — Public Web & Application Server (`MedicalServer` EC2 `t3.micro`, Ubuntu 24.04 LTS):**
   - **Nginx** serves the compiled React 19 + Vite static bundle (`/var/www/html`) on port `80` and reverse-proxies `/api/*` requests to `http://localhost:5000/api/` (ensuring zero hardcoded public IP issues across EC2 stop/start cycles).
   - **PM2** manages the Node.js/Express API process with automatic crash recovery and boot persistence.
2. **Tier 2 — Private Database Server (`DatabaseServer` EC2 `t3.micro`):**
   - Runs self-hosted **MongoDB** on port `27017` inside the same VPC.
   - **VPC Security Group Isolation:** Inbound TCP `27017` is strictly restricted to the Web Server's **Private IPv4 `/32` CIDR** — completely inaccessible from the public internet.
3. **Private Cloud Object Storage (`Amazon S3` + `AWS IAM`):**
   - Public bucket access is blocked. Prescriptions (`prescriptions/`) and patient lab reports (`lab-reports/`) are parsed in memory via `multer.memoryStorage()`, uploaded via `@aws-sdk/client-s3` (`PutObjectCommand`), and accessed via **3600-second Pre-Signed URLs** (`@aws-sdk/s3-request-presigner`).

<div align="center">
<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/images/aws-architecture.png" alt="Two-Tier AWS Cloud Architecture" width="100%" /><br />
      <sub><b>Figure 1:</b> Two-Tier AWS VPC Deployment (EC2 Web Tier, Private MongoDB Tier, S3 & IAM)</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/images/application-workflow.png" alt="Application Workflow" width="100%" /><br />
      <sub><b>Figure 2:</b> End-to-End Conflict-Free Booking & S3 Prescription Workflow</sub>
    </td>
  </tr>
</table>
</div>

---

## 📸 Screenshots & Live AWS Evidence

### AWS Cloud Infrastructure & Database Verification
<div align="center">
<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/images/aws-ec2-two-tier.png" alt="AWS EC2 Two-Tier Console" width="100%" /><br />
      <sub><b>AWS EC2 Console:</b> Running MedicalServer & DBInstance (t3.micro, ap-south-1)</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/images/aws-security-group-27017.png" alt="AWS Security Group Port 27017" width="100%" /><br />
      <sub><b>VPC Security Group:</b> Port 27017 locked strictly to Web Server Private IP (/32)</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/images/aws-s3-prescriptions.png" alt="Amazon S3 Private Bucket" width="100%" /><br />
      <sub><b>Amazon S3 Bucket:</b> UUID-keyed prescription files stored under private prescriptions/ prefix</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/images/mongodb-compass-collections.png" alt="MongoDB Compass Database" width="100%" /><br />
      <sub><b>MongoDB Compass:</b> Collections & documents inside medical-appointment database</sub>
    </td>
  </tr>
</table>
</div>

### Application Screens
<div align="center">
<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/images/app-homepage.png" alt="MediConnect Homepage" width="100%" /><br />
      <sub><b>Landing Portal:</b> Fast entry to Specialist Discovery & Role-Based Sign In</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/images/app-doctor-search.png" alt="Doctor Search & Specialist Directory" width="100%" /><br />
      <sub><b>Doctor Discovery:</b> Verified specialists with fees, experience & live availability</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/images/app-patient-dashboard.png" alt="Patient Dashboard" width="100%" /><br />
      <sub><b>Patient Dashboard:</b> Real-time appointment stats, booking cards & S3 Rx access</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/images/app-doctor-dashboard.png" alt="Doctor Dashboard" width="100%" /><br />
      <sub><b>Doctor Dashboard:</b> Practice status toggle, approvals & today's confirmed schedule</sub>
    </td>
  </tr>
</table>
</div>

---

## 🛠️ Technology Stack

| Layer | Technologies & Services |
| :--- | :--- |
| **Frontend SPA** | React 19.2, Vite 8.0, React Router DOM v7, Axios, React Icons, React Toastify |
| **Design System** | WCAG AAA Clinical Light & Dark Slate Theme (`Figtree` + `Noto Sans`, CSS Custom Properties) |
| **Backend API** | Node.js 20 LTS, Express.js 4.21, `express-validator`, `bcryptjs` (12 rounds), `jsonwebtoken` |
| **Database & ODM** | MongoDB 7/8, Mongoose v8.9 (`users`, `doctors`, `appointments`, `prescriptions`, `labreports`, `auditlogs`, `reviews`) |
| **Cloud & Storage** | AWS EC2 (Ubuntu 24.04), Amazon S3 (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`), AWS IAM, AWS VPC |
| **Web & DevOps** | Nginx Reverse Proxy, PM2 Process Manager, Multer (`memoryStorage`), WebRTC (Jitsi), Web Speech API |

---

## 🔌 Core API Overview

| Module | Endpoints | Access |
| :--- | :--- | :--- |
| **Auth & Profile** | `POST /api/auth/register`, `POST /api/auth/login`, `GET/PUT /api/auth/profile` | Public / Authenticated |
| **Doctors & Reviews** | `GET /api/doctors`, `GET /api/doctors/:id/slots`, `PUT /api/doctors/:id`, `GET/POST /api/doctors/:id/reviews` | Public / Doctor / Patient |
| **Appointments** | `POST /api/appointments`, `GET /api/appointments`, `PATCH /api/appointments/:id` | Patient / Doctor |
| **Prescriptions (S3)** | `POST /api/prescriptions`, `POST /api/prescriptions/generate`, `GET /api/prescriptions/appointment/:id`, `GET /api/prescriptions/:id/download` | Doctor / Patient |
| **ABDM Health Vault** | `GET /api/health-vault/my-vault`, `POST /api/health-vault/vitals`, `POST /api/health-vault/lab-reports`, `GET /api/health-vault/lab-reports/:id/download`, `POST /api/health-vault/consent`, `GET /api/health-vault/fhir-export`, `GET /api/health-vault/patient/:patientId` | Patient / Consented Doctor |
| **Admin** | `GET /api/admin/stats`, `GET /api/admin/users`, `DELETE /api/admin/users/:id` | Admin |

---

## 🚀 Local Development Setup

### 1. Clone the Repository
```bash
git clone https://github.com/ahsansabeeh910/Cloud-Based-Medical-Appointment-System.git
cd Cloud-Based-Medical-Appointment-System
```

### 2. Configure Environment Variables (No Hardcoded Secrets!)
Copy the template file and fill in your own local MongoDB URI, JWT secret, and AWS S3 IAM keys:
```bash
cp server/.env.example server/.env
```
> **Security Note:** `.env`, `*.pem`, `*.key`, and AWS credential `*.csv` files are strictly blocked in [`.gitignore`](.gitignore) so credentials are never committed.

### 3. Install Dependencies, Seed Sample Doctors & Start Backend
```bash
cd server
npm install
node seed.js
node seedAdmin.js
npm run dev
```

### 4. Start Frontend (New Terminal)
```bash
cd client
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser.

---

## ☁️ Two-Tier AWS EC2 Deployment & Rollback

Provisioning scripts (`launch_db.sh`, `install_mongodb.sh`, `setup.sh`, `default_nginx`) and a **1-command version switcher** (`switch-version.sh`) are included for AWS EC2 deployments:

```bash
# On MedicalServer EC2 — switch live deployment cleanly across any release branch
./switch-version.sh main               # Latest v4 Clinical UI + Full Enterprise Suite
./switch-version.sh v3-enterprise      # v3 Enterprise (Dark UI)
./switch-version.sh v2-nextlevel       # v2 (AI Triage + Live Video + Allergy/QR Rx)
./switch-version.sh v1-college-report  # Original v1 Academic Report Snapshot
```

---

## 🌿 Release Branches

| Branch | Description |
| :--- | :--- |
| **`main`** *(Default)* | Latest release: Full **v4 WCAG AAA Clinical UI/UX Pro Max** + **v3 Enterprise ABDM/FHIR/Voice Scribe** + **v2 AI/Video/QR** |
| **`v4-ui-pro-max`** | WCAG AAA Medical Teal + Health Green UI/UX Overhaul with Light/Dark Theme Switcher |
| **`v3-enterprise`** | Ambient Voice Scribe, ABDM Health Vault & Consent Manager, S3 Lab Reports, Vitals Charts, HL7 FHIR Export & Reviews |
| **`v2-nextlevel`** | AI Symptom Checker & Triage, Embedded WebRTC Video Consultations, Drug-Allergy Alert & QR S3 Prescriptions |
| **`v1-college-report`** | Frozen original academic snapshot matching the Cloud Technology Lab Project Report |

---

## 👥 Project Team & License

Developed at **Jaypee Institute of Information Technology University, Noida** (*Cloud Technology Lab — 17M15CS113*):
- **Sabeeh Ahsan** ([@ahsansabeeh910](https://github.com/ahsansabeeh910))
- **Harleen Kaur**
- **Tanmay Butta**
- **Aryan Khanna**

Licensed under the [**MIT License**](LICENSE). See [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`SECURITY.md`](SECURITY.md) for contribution and vulnerability disclosure guidelines.
