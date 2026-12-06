import { Router } from 'express'
import { validateBody } from '../middleware/validateBody'
import { asyncHandler } from '../utils/asyncHandler'
import { createPortalUserSchema, setActiveSchema, setRoleSchema } from '../request/portalUsers'
import * as portalUsersController from '../controllers/portalUsersController'

const router = Router()

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    res.json(await portalUsersController.list())
  }),
)

router.post(
  '/',
  validateBody(createPortalUserSchema),
  asyncHandler(async (req, res) => {
    const result = await portalUsersController.create({
      ...(req.body as typeof createPortalUserSchema._type),
      callerEmail: req.headers['x-caller-email'] as string | undefined,
    })
    if (!result.ok) {
      const status = result.error === 'FORBIDDEN' ? 403 : 409
      res.status(status).json({ error: result.error, message: result.message })
      return
    }
    res.status(201).json(result.user)
  }),
)

router.patch(
  '/:id/active',
  validateBody(setActiveSchema),
  asyncHandler(async (req, res) => {
    await portalUsersController.setActive({
      id: req.params['id'] as string,
      ...(req.body as typeof setActiveSchema._type),
    })
    res.json({ ok: true })
  }),
)

router.patch(
  '/:id/role',
  validateBody(setRoleSchema),
  asyncHandler(async (req, res) => {
    const result = await portalUsersController.setRole({
      id: req.params['id'] as string,
      ...(req.body as typeof setRoleSchema._type),
      callerEmail: req.headers['x-caller-email'] as string | undefined,
    })
    if (!result.ok) {
      res.status(403).json({ error: result.error, message: result.message })
      return
    }
    res.json({ ok: true })
  }),
)

export { router as portalUsersRouter }
