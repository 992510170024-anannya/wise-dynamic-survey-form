CREATE TABLE IF NOT EXISTS form_submission (
    submission_id SERIAL PRIMARY KEY,
    template_id INT NOT NULL,
    submitted_by_org INT NOT NULL,
    submitted_by_user INT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    submitted_at TIMESTAMP,
    reviewed_at TIMESTAMP,
    reviewed_by INT,
    remarks TEXT,
    period_month SMALLINT NOT NULL,
    period_year SMALLINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_form_submission_template
        FOREIGN KEY (template_id)
        REFERENCES dynamic_template(template_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_form_submission_org
        FOREIGN KEY (submitted_by_org)
        REFERENCES organization(org_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_form_submission_user
        FOREIGN KEY (submitted_by_user)
        REFERENCES user_account(user_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_form_submission_reviewer
        FOREIGN KEY (reviewed_by)
        REFERENCES user_account(user_id)
        ON DELETE SET NULL,

    CONSTRAINT chk_form_submission_status
        CHECK (status IN ('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED')),

    CONSTRAINT chk_form_submission_period_month
        CHECK (period_month BETWEEN 1 AND 12),

    CONSTRAINT chk_form_submission_period_year
        CHECK (period_year BETWEEN 2000 AND 2100),

    CONSTRAINT uq_form_submission_period
        UNIQUE (template_id, submitted_by_org, period_month, period_year)
);

COMMENT ON TABLE form_submission IS 'One submitted or draft form instance for a template, organization, month, and year.';
