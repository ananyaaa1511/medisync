# MediSync

A full-stack doctor appointment booking web application. Patients find doctors, book and cancel appointments, and use an AI symptom analyzer to find the right specialist. Doctors manage their availability and their patient appointments.

**Live demo:** https://medisync-jbkx.vercel.app

## Features

### For patients
- Register and log in securely
- Browse doctors and search by name, specialization or qualification
- View a doctor's profile and book an available time slot
- View upcoming and past appointments
- Cancel an appointment up to 24 hours before it starts

### For doctors
- Two-step registration with professional details (specialization, qualification, experience, fee and bio)
- Create appointment slots, with checks for past times and overlapping slots
- View patient appointments, cancel them or mark them as completed
- Dashboard with slot and appointment counts

### AI Symptom Analyzer
- Patients describe their symptoms in plain language
- Google Gemini suggests possible conditions, self-care advice, warning signs and a recommended specialty
- One click shows the doctors in the recommended specialty
- Works without an account, with a limit on requests per visitor
- Always shows a disclaimer that the result is not a medical diagnosis

## Tech stack

| Layer | Technologies |
|---|---|
| Frontend | React, React Router, Axios, Vite |
| Backend | Node.js, Express.js |
| Database | MongoDB with Mongoose |
| Authentication | JSON Web Tokens (JWT), bcrypt |
| AI | Google Gemini API |
| Deployment | Vercel (frontend) |

## How it works

### Authentication and roles
Passwords are hashed with bcrypt. On login, the server returns a JWT that the frontend sends with every request. A middleware checks the token, and each route checks the user's role (patient or doctor) before allowing the action.

### Preventing double booking
A slot is claimed with a single atomic MongoDB update that only succeeds if the slot is still free. If two patients book the same slot at the same moment, only one succeeds. Cancellation uses the same approach, so a slot cannot be freed twice.

### Business rules enforced on the server
- Slots cannot be created in the past or overlap the doctor's existing slots
- Expired slots cannot be booked
- Patients cannot cancel within 24 hours of the appointment
- When a doctor cancels, the slot is removed instead of being reopened
- Appointments can only be marked completed after they have started
- Times are handled in Indian Standard Time (IST)

### Security
- Rate limiting on login attempts and on the AI analyzer
- Query sanitization to block MongoDB operator injection
- Input validation on the server, independent of the frontend
- CORS restricted to the app's own domains

## Project structure

```
medisync/
├── medisync-backend/
│   ├── config/          # Database connection, specialty list, time helpers
│   ├── controllers/     # Request handling and business logic
│   ├── middleware/      # JWT authentication
│   ├── models/          # Mongoose schemas: User, Doctor, Slot, Appointment
│   ├── routes/          # API routes
│   └── server.js
└── medisync-frontend/
    └── src/
        ├── api/         # Axios instance with the auth token
        ├── components/  # Shared and landing page components
        ├── constants/   # Specialty list
        ├── hooks/       # Custom hooks
        ├── layouts/     # Patient and doctor portal layouts
        └── pages/       # App pages
```

## API endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a patient or doctor |
| POST | `/api/auth/login` | Public | Log in and receive a JWT |
| GET | `/api/auth/me` | Logged in | Get the current user |
| GET | `/api/doctors` | Public | List doctors, optionally by specialization |
| GET | `/api/doctors/:id` | Public | Get one doctor |
| GET | `/api/doctors/me` | Doctor | Get own doctor profile |
| POST | `/api/doctors` | Doctor | Create a doctor profile |
| GET | `/api/slots?doctorId=` | Public | List a doctor's bookable slots |
| GET | `/api/slots/mine` | Doctor | List own slots |
| POST | `/api/slots` | Doctor | Create a slot |
| POST | `/api/appointments` | Patient | Book a slot |
| GET | `/api/appointments/my` | Logged in | List own appointments |
| DELETE | `/api/appointments/:id` | Patient or doctor | Cancel an appointment |
| PATCH | `/api/appointments/:id/complete` | Doctor | Mark an appointment completed |
| POST | `/api/symptoms/analyze` | Public | Analyze symptoms with AI |

## Running locally

### Requirements
- Node.js 20.19 or later
- A MongoDB database (local or MongoDB Atlas)
- A Google Gemini API key

### 1. Clone the repository
```bash
git clone https://github.com/ananyaaa1511/medisync.git
cd medisync
```

### 2. Start the backend
```bash
cd medisync-backend
npm install
```

Create a `.env` file in `medisync-backend`:
```
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=a_long_random_secret
GEMINI_API_KEY=your_gemini_api_key
PORT=5000
```

Then run:
```bash
npm run dev
```

The API runs at `http://localhost:5000`.

### 3. Start the frontend
In a new terminal:
```bash
cd medisync-frontend
npm install
```

Create a `.env` file in `medisync-frontend`:
```
VITE_API_URL=http://localhost:5000/api
```

Then run:
```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

## Future improvements
- Automated tests for booking and cancellation
- Email reminders for upcoming appointments
- Doctors can edit their profile and delete unbooked slots
- Prevent a patient from booking two appointments at the same time

## Disclaimer
The AI Symptom Analyzer is for educational purposes only and is not a medical diagnosis. Always consult a qualified healthcare professional.
