CREATE TABLE IF NOT EXISTS submission_value (
    value_id SERIAL PRIMARY KEY,
    submission_id INT NOT NULL,
    field_id INT NOT NULL,
    response_value TEXT,

    CONSTRAINT fk_submission_value_submission
        FOREIGN KEY (submission_id)
        REFERENCES form_submission(submission_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_submission_value_field
        FOREIGN KEY (field_id)
        REFERENCES template_field(field_id)
        ON DELETE RESTRICT,

    CONSTRAINT uq_submission_value_field
        UNIQUE (submission_id, field_id)
);

COMMENT ON TABLE submission_value IS 'Simple text, number, date, select, and radio responses.';
