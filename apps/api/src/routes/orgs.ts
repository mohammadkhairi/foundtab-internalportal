import { Router } from 'express'
import { validateBody } from '../middleware/validateBody'
import { asyncHandler } from '../utils/asyncHandler'
import { planSchema, featureOverridesSchema, singleFeatureOverrideSchema } from '../request/orgs'
import * as orgController from '../controllers/orgController'

const router = Router()

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    res.json(await orgController.listOrgs())
  }),
)

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const org = await orgController.createOrg(req.body)
    res.status(201).json(org)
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
        actorId: req.headers['x-caller-email'] as string | undefined ?? null,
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
        actorId: req.headers['x-caller-email'] as string | undefined ?? null,
      }),
    )
  }),
)

router.post(
  '/:id/feature-overrides',
  validateBody(singleFeatureOverrideSchema),
  asyncHandler(async (req, res) => {
    res.json(
      await orgController.setOrgFeatureOverride({
        id: req.params['id'] as string,
        override: req.body as { feature: string; enabled: boolean },
        actorId: req.headers['x-caller-email'] as string | undefined ?? null,
      }),
    )
  }),
)

export { router as orgsRouter }
