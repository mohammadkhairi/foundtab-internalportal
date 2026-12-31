CREATE INDEX "portal_audit_logs_user_idx" ON "portal_audit_logs" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "portal_audit_logs_resource_idx" ON "portal_audit_logs" USING btree ("resource_type","resource_id");--> statement-breakpoint
CREATE INDEX "portal_audit_logs_created_idx" ON "portal_audit_logs" USING btree ("created_at");