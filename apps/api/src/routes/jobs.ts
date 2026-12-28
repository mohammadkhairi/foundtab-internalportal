import { Router } from 'express'
import { runInvoiceGeneration } from '../jobs/invoiceBillingJob'
import { runPaymentReminders } from '../jobs/paymentReminderJob'

const router = Router()

router.post('/invoice-generation/run', async (_req, res, next) => {
  try {
    // Fire-and-forget — returns immediately, job runs in background
    void runInvoiceGeneration()
    res.json({ ok: true, message: 'Invoice generation job started' })
  } catch (err) {
    next(err)
  }
})

router.post('/payment-reminders/run', async (_req, res, next) => {
  try {
    void runPaymentReminders()
    res.json({ ok: true, message: 'Payment reminder job started' })
  } catch (err) {
    next(err)
  }
})

export { router as jobsRouter }
