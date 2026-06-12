CREATE TABLE IF NOT EXISTS template_target (
    target_id SERIAL PRIMARY KEY,
    template_id INT NOT NULL,
    target_org_id INT NOT NULL,
    valid_from DATE NOT NULL DEFAULT CURRENT_DATE,
    valid_to DATE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_template_target_template
        FOREIGN KEY (template_id)
        REFERENCES dynamic_template(template_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_template_target_org
        FOREIGN KEY (target_org_id)
        REFERENCES organization(org_id)
        ON DELETE CASCADE,

    CONSTRAINT chk_template_target_dates
        CHECK (valid_to IS NULL OR valid_to >= valid_from),

    CONSTRAINT uq_template_target
        UNIQUE (template_id, target_org_id)
);

COMMENT ON TABLE template_target IS 'Workshop organizations assigned to a template.';
