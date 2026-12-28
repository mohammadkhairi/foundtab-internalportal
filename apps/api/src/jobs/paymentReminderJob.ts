import cron from 'node-cron'
import * as backend from '../services/backendApiService'

async function runPaymentReminders() {
  console.log('[paymentReminderJob] Sending payment reminder emails...')
  try {
    const result = await backend.runPaymentReminders()
    console.log(
      `[paymentReminderJob] Done — ${result.day7Sent} day-7 reminders, ${result.day14Sent} day-14 reminders sent`,
    )
  } catch (err) {
    console.error('[paymentReminderJob] Failed:', err)
  }
}

// Runs every day at 09:00 server time
export function startPaymentReminderJob() {
  cron.schedule('0 9 * * *', () => {
    void runPaymentReminders()
  })
  console.log('[paymentReminderJob] Scheduled: daily at 09:00')
}

export { runPaymentReminders }
