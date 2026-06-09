CREATE TABLE IF NOT EXISTS dynamic_template (
    template_id SERIAL PRIMARY KEY,
    created_by_org INT NOT NULL,
    created_by_user INT NOT NULL,
    template_name VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    version INT NOT NULL DEFAULT 1,
    published_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_dynamic_template_org
        FOREIGN KEY (created_by_org)
        REFERENCES organization(org_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_dynamic_template_user
        FOREIGN KEY (created_by_user)
        REFERENCES user_account(user_id)
        ON DELETE RESTRICT,

    CONSTRAINT chk_dynamic_template_status
        CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),

    CONSTRAINT chk_dynamic_template_version
        CHECK (version >= 1)
);

CREATE TABLE IF NOT EXISTS template_field (
    field_id SERIAL PRIMARY KEY,
    template_id INT NOT NULL,
    display_order INT NOT NULL DEFAULT 0,
    field_label VARCHAR(255) NOT NULL,
    field_key VARCHAR(100) NOT NULL,
    field_type VARCHAR(30) NOT NULL,
    is_required BOOLEAN NOT NULL DEFAULT FALSE,
    help_text TEXT,
    default_value VARCHAR(255),
    validation_rules JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_template_field_template
        FOREIGN KEY (template_id)
        REFERENCES dynamic_template(template_id)
        ON DELETE CASCADE,

    CONSTRAINT uq_template_field_key
        UNIQUE (template_id, field_key),

    CONSTRAINT chk_template_field_type
        CHECK (field_type IN ('text', 'number', 'date', 'select', 'radio', 'multi_select', 'textarea'))
);

COMMENT ON TABLE dynamic_template IS 'Dynamic form definitions created by RB or zonal users.';
COMMENT ON TABLE template_field IS 'Fields belonging to a dynamic template.';
COMMENT ON COLUMN template_field.validation_rules IS 'JSON validation settings such as min, max, regex, or length.';
