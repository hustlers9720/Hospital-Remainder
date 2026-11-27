# CareLink Hospital Appointment Reminder

MERN application for booking hospital visits and emailing patients twice before each appointment: **1 hour before** and **30 minutes before**. Reminders are stored in MongoDB and sent by a backend cron job, so they run even when the browser is closed.

## Structure

```
hospital-appointment-system/
├── frontend/          React + Vite + Tailwind
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── context/
│       ├── hooks/
│       ├── services/api.js
│       └── utils/
└── backend/           Express + Mongoose
    ├── config/
    ├── controllers/
    ├── models/
    ├── routes/
    ├── middleware/
    ├── services/reminderService.js
    ├── cron/reminderCron.js
    ├── templates/reminderEmail.js
    └── server.js
```

## Architecture

The React app talks only to the Express API through one Axios client (`frontend/src/services/api.js`). JWT is stored in `localStorage` and sent as `Authorization: Bearer`.

The API follows MVC: routes validate access, controllers handle HTTP, and services own slots, email, and reminders. MongoDB stores users, doctors, appointments, reminders, notifications, and hospital settings. On an empty database the API seeds an admin, a patient, four doctors, and two sample visits.

## API

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/health` | Public |
| GET | `/api/hospital` | Public |
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/logout` | Public |
| GET | `/api/auth/me` | Signed in |
| PATCH | `/api/auth/me` | Signed in |
| GET | `/api/doctors` | Public |
| GET | `/api/doctors/:id/slots` | Public |
| GET | `/api/doctor/profile` | Doctor |
| PATCH | `/api/doctor/profile` | Doctor |
| GET | `/api/appointments` | Signed in |
| POST | `/api/appointments` | Patient or admin |
| GET | `/api/appointments/:id` | Owner, assigned doctor, or admin |
| PATCH | `/api/appointments/:id` | Same, action in the body |
| GET | `/api/reminders` | Signed in |
| POST | `/api/reminders/run` | Signed in |
| GET | `/api/notifications` | Signed in |
| PATCH | `/api/notifications` | Signed in |
| GET | `/api/admin/overview` | Admin |
| PATCH | `/api/admin/overview` | Admin |
| POST | `/api/admin/users` | Admin |
| PATCH | `/api/admin/users` | Admin |

Appointment actions: `cancel`, `reschedule`, `confirm-attendance`, `accept`, `reject`, `complete`, `set-status`, `notes`.

A unique index blocks two active appointments for the same doctor and start time.

## Reminders

1. A successful booking saves the appointment in UTC.
2. The API creates exactly two `Reminder` documents: `1_HOUR` and `30_MINUTES`.
3. `scheduledAt` is the visit time minus 60 minutes and minus 30 minutes.
4. If that time is already past, or the visit itself is past, the row is stored as `CANCELLED` and is never emailed.
5. `node-cron` checks due `PENDING` rows (default every 30 seconds) and also retries `FAILED` rows up to 3 times.
6. A claim lock stops two workers from sending the same reminder.
7. Nodemailer sends the email. Status becomes `SENT` with `sentAt`, or `FAILED` with `retryCount`.
8. Cancelling or completing a visit sets pending reminders to `CANCELLED`.
9. Rescheduling replaces the pair for the new time. A reminder already `SENT` for the same timestamp is not sent again.

If SMTP is not configured, the message is printed in the backend terminal and the reminder is still marked sent, so the pipeline can be checked locally.

### Test without waiting an hour

In `backend/.env`:

```
REMINDER_TEST_MODE=true
REMINDER_TEST_1_HOUR_SECONDS=70
REMINDER_TEST_30_MIN_SECONDS=40
```

Restart the backend. New bookings schedule the “1 hour” email about 70 seconds after booking and the “30 minute” email about 40 seconds after booking, as long as those times are still before the visit. Set `REMINDER_TEST_MODE=false` for real 60-minute and 30-minute leads.

You can also press **Send due reminders** on the patient dashboard or **Send due reminders now** on the admin page. That calls `POST /api/reminders/run`.

## Setup

Install [MongoDB Community](https://www.mongodb.com/try/download/community) and start it, or use MongoDB Atlas. If `MONGODB_URI` is omitted, the API starts an in-memory database that is wiped when the process stops.

```bash
cd backend
copy .env.example .env
npm install
npm run dev
```

```bash
cd frontend
copy .env.example .env
npm install
npm run dev
```

Frontend: http://localhost:5173  
API: http://localhost:5000/api/health

On Windows PowerShell, `copy` works. On macOS or Linux use `cp .env.example .env`.

### Environment

Frontend `frontend/.env`:

```
VITE_API_URL=http://localhost:5000/api
```

Backend `backend/.env`:

```
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/carelink
JWT_SECRET=a-long-random-string
CLIENT_URL=http://localhost:5173
HOSPITAL_TIMEZONE=Asia/Kolkata
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_gmail_app_password
EMAIL_FROM=CareLink Hospital <your_email@gmail.com>
REMINDER_1_HOUR_MINUTES=60
REMINDER_30_MINUTES=30
REMINDER_CRON=*/30 * * * * *
REMINDER_TEST_MODE=false
REMINDER_TEST_1_HOUR_SECONDS=70
REMINDER_TEST_30_MIN_SECONDS=40
```

Do not commit `.env`. Put the real MongoDB URI and Gmail app password only there.

### Gmail

1. Turn on 2-Step Verification for the Google account.
2. Create an App Password at https://myaccount.google.com/apppasswords.
3. Set `EMAIL_USER` to that Gmail address and `EMAIL_PASS` to the 16-character app password.

### Seeded logins

Password for every seeded account: `CareLink@123`

| Role | Email |
| --- | --- |
| Patient | patient@carelink.hospital |
| Doctor | meera.sharma@carelink.hospital |
| Admin | admin@carelink.hospital |

Other doctors: `arjun.patel@carelink.hospital`, `priya.nair@carelink.hospital`, `rohan.iyer@carelink.hospital`.

## How to try a reminder

1. Start MongoDB, the backend, and the frontend.
2. Set `REMINDER_TEST_MODE=true` and restart the backend.
3. Sign in as the patient and book a slot at least a few minutes ahead.
4. Open the appointment. You should see two reminder rows.
5. Wait about 40 seconds and 70 seconds, or press **Send due reminders**.
6. Watch the backend log for `[email:log]` until SMTP is configured. With SMTP, the mail goes to the patient’s address.
7. Cancel the visit and confirm both pending reminders become `CANCELLED`.
8. Book again, reschedule it, and confirm the old pending rows are replaced by a new pair.
