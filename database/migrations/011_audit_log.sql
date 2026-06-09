CREATE TABLE IF NOT EXISTS audit_log (
    log_id SERIAL PRIMARY KEY,
    user_id INT,
    action_type VARCHAR(50) NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_id INT,
    old_value JSONB,
    new_value JSONB,
    ip_address INET,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_audit_log_user
        FOREIGN KEY (user_id)
        REFERENCES user_account(user_id)
        ON DELETE SET NULL
);

COMMENT ON TABLE audit_log IS 'Write-action audit trail populated by backend middleware.';
COMMENT ON COLUMN audit_log.new_value IS 'JSON summary of request and response metadata, with sensitive fields redacted.';
