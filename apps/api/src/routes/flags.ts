import { Router } from 'express'
import { z } from 'zod'
import * as flagController from '../controllers/flagController'

const router = Router()
const flagsSchema = z.record(z.string(), z.boolean())

router.get('/', async (_req, res, next) => {
  try {
    res.json(await flagController.getGlobalFlags())
  } catch (err) {
    next(err)
  }
})

router.put('/', async (req, res, next) => {
  try {
    const result = flagsSchema.safeParse(req.body)
    if (!result.success) {
      res.status(400).json({ error: 'Invalid flags — expected object with boolean values' })
      return
    }
    res.json(await flagController.updateGlobalFlags({ flags: result.data, actorId: null }))
  } catch (err) {
    next(err)
  }
})

export { router as flagsRouter }
