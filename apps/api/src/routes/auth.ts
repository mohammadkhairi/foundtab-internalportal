import { Router } from 'express'
import { validateBody } from '../middleware/validateBody'
import { asyncHandler } from '../utils/asyncHandler'
import { loginSchema, setupSchema } from '../request/auth'
import * as authController from '../controllers/authController'

const router = Router()

router.get(
  '/has-users',
  asyncHandler(async (_req, res) => {
    res.json(await authController.hasUsers())
  }),
)

router.post(
  '/login',
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const user = await authController.login(req.body as typeof loginSchema._type)
    if (!user) {
      res.status(401).json({ error: 'INVALID_CREDENTIALS', message: 'Invalid email or password' })
      return
    }
    res.json(user)
  }),
)

router.post(
  '/setup',
  validateBody(setupSchema),
  asyncHandler(async (req, res) => {
    const result = await authController.setup(req.body as typeof setupSchema._type)
    if (!result.ok) {
      const status = result.error === 'ALREADY_SETUP' ? 409 : 422
      res.status(status).json({ error: result.error, message: result.message })
      return
    }
    res.status(201).json(result.user)
  }),
)

export { router as authRouter }
