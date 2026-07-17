CREATE INDEX IF NOT EXISTS idx_organization_parent_org
ON organization(parent_org_id);

CREATE INDEX IF NOT EXISTS idx_organization_org_level
ON organization(org_level);

CREATE INDEX IF NOT EXISTS idx_organization_active
ON organization(is_active);

CREATE INDEX IF NOT EXISTS idx_role_permission_role
ON role_permission(role_id);

CREATE INDEX IF NOT EXISTS idx_role_permission_resource_action
ON role_permission(resource, action);

CREATE INDEX IF NOT EXISTS idx_user_account_org
ON user_account(org_id);

CREATE INDEX IF NOT EXISTS idx_user_account_role
ON user_account(role_id);

CREATE INDEX IF NOT EXISTS idx_user_account_active
ON user_account(is_active);

CREATE INDEX IF NOT EXISTS idx_template_created_by_org
ON dynamic_template(created_by_org);

CREATE INDEX IF NOT EXISTS idx_template_created_by_user
ON dynamic_template(created_by_user);

CREATE INDEX IF NOT EXISTS idx_template_status
ON dynamic_template(status);

CREATE INDEX IF NOT EXISTS idx_template_target_template
ON template_target(template_id);

CREATE INDEX IF NOT EXISTS idx_template_target_org
ON template_target(target_org_id);

CREATE INDEX IF NOT EXISTS idx_template_field_template
ON template_field(template_id);

CREATE INDEX IF NOT EXISTS idx_template_field_order
ON template_field(template_id, display_order);

CREATE INDEX IF NOT EXISTS idx_field_option_field
ON field_option(field_id);

CREATE INDEX IF NOT EXISTS idx_submission_template
ON form_submission(template_id);

CREATE INDEX IF NOT EXISTS idx_submission_org
ON form_submission(submitted_by_org);

CREATE INDEX IF NOT EXISTS idx_submission_period
ON form_submission(period_year, period_month);

CREATE INDEX IF NOT EXISTS idx_submission_template_period
ON form_submission(template_id, period_year, period_month);

CREATE INDEX IF NOT EXISTS idx_submission_org_period
ON form_submission(submitted_by_org, period_year, period_month);

CREATE INDEX IF NOT EXISTS idx_submission_value_submission
ON submission_value(submission_id);

CREATE INDEX IF NOT EXISTS idx_submission_value_field
ON submission_value(field_id);

CREATE INDEX IF NOT EXISTS idx_submission_multi_submission
ON submission_multi_value(submission_id);

CREATE INDEX IF NOT EXISTS idx_submission_multi_field
ON submission_multi_value(field_id);

CREATE INDEX IF NOT EXISTS idx_audit_user
ON audit_log(user_id);

CREATE INDEX IF NOT EXISTS idx_audit_created_at
ON audit_log(created_at);

CREATE INDEX IF NOT EXISTS idx_audit_entity
ON audit_log(entity_type, entity_id);

CREATE INDEX IF NOT EXISTS idx_audit_user_created
ON audit_log(user_id, created_at);

CREATE INDEX IF NOT EXISTS idx_audit_action
ON audit_log(action_type);
