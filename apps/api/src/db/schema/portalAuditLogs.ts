import { pgTable, text, timestamp, uuid, jsonb, index } from 'drizzle-orm/pg-core'
import { portalUsers } from './portalUsers'

export const portalAuditLogs = pgTable(
  'portal_audit_logs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => portalUsers.id, { onDelete: 'set null' }),
    action: text('action').notNull(),
    resourceType: text('resource_type').notNull(),
    resourceId: text('resource_id'),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('portal_audit_logs_user_idx').on(t.userId),
    index('portal_audit_logs_resource_idx').on(t.resourceType, t.resourceId),
    index('portal_audit_logs_created_idx').on(t.createdAt),
  ],
)

export type PortalAuditLog = typeof portalAuditLogs.$inferSelect
