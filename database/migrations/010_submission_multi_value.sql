CREATE TABLE IF NOT EXISTS submission_multi_value (
    multi_value_id SERIAL PRIMARY KEY,
    submission_id INT NOT NULL,
    field_id INT NOT NULL,
    option_id INT NOT NULL,

    CONSTRAINT fk_submission_multi_submission
        FOREIGN KEY (submission_id)
        REFERENCES form_submission(submission_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_submission_multi_field
        FOREIGN KEY (field_id)
        REFERENCES template_field(field_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_submission_multi_option
        FOREIGN KEY (option_id)
        REFERENCES field_option(option_id)
        ON DELETE RESTRICT,

    CONSTRAINT uq_submission_multi_option
        UNIQUE (submission_id, field_id, option_id)
);

COMMENT ON TABLE submission_multi_value IS 'Multi-select responses, one row per selected option.';
