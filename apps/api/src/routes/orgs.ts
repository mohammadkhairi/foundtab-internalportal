import { Router } from 'express'
import { validateBody } from '../middleware/validateBody'
import { asyncHandler } from '../utils/asyncHandler'
import { planSchema, featureOverridesSchema } from '../request/orgs'
import * as orgController from '../controllers/orgController'

const router = Router()

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    res.json(await orgController.listOrgs())
  }),
)

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    res.json(await orgController.getOrg({ id: req.params['id'] as string }))
  }),
)

router.patch(
  '/:id/plan',
  validateBody(planSchema),
  asyncHandler(async (req, res) => {
    res.json(
      await orgController.updateOrgPlan({
        id: req.params['id'] as string,
        plan: (req.body as typeof planSchema._type).plan,
        actorId: null,
      }),
    )
  }),
)

router.get(
  '/:id/feature-overrides',
  asyncHandler(async (req, res) => {
    res.json(await orgController.getOrgFeatureOverrides({ id: req.params['id'] as string }))
  }),
)

router.put(
  '/:id/feature-overrides',
  validateBody(featureOverridesSchema),
  asyncHandler(async (req, res) => {
    res.json(
      await orgController.updateOrgFeatureOverrides({
        id: req.params['id'] as string,
        overrides: req.body,
        actorId: null,
      }),
    )
  }),
)

export { router as orgsRouter }
