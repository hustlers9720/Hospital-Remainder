import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { connectDb } from './config/db.js'
import apiRouter from './routes/index.js'
import { errorHandler, notFound } from './middleware/errorHandler.js'
import { startReminderCron } from './cron/reminderCron.js'

const app = express()

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173' || 'https://frontend-gamma-one-k9qpdl3vtm.vercel.app',
    credentials: true
  })
)
app.use(express.json())
app.use('/api', apiRouter)
app.use(notFound)
app.use(errorHandler)

const port = Number(process.env.PORT || 5000)

if (!process.env.JWT_SECRET) {
  console.error(
    'JWT_SECRET is missing. Copy backend/.env.example to backend/.env and set a secret.'
  )
  process.exit(1)
}

connectDb()
  .then(() => {
    startReminderCron()
    app.listen(port, () => {
      console.info(`CareLink API listening on http://localhost:${port}`)
    })
  })
  .catch(error => {
    console.error('Failed to start server', error)
    process.exit(1)
  })
