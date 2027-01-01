import { Router } from 'express'
import { validateBody } from '../middleware/validateBody'
import { asyncHandler } from '../utils/asyncHandler'
import { flagsSchema } from '../request/flags'
import * as flagController from '../controllers/flagController'

const router = Router()

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    res.json(await flagController.getGlobalFlags())
  }),
)

router.put(
  '/',
  validateBody(flagsSchema),
  asyncHandler(async (req, res) => {
    res.json(await flagController.updateGlobalFlags({ flags: req.body, actorId: req.headers['x-caller-email'] as string | undefined ?? null }))
  }),
)

export { router as flagsRouter }
