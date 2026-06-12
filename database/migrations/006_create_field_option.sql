CREATE TABLE IF NOT EXISTS field_option (
    option_id SERIAL PRIMARY KEY,
    field_id INT NOT NULL,
    option_label VARCHAR(255) NOT NULL,
    option_value VARCHAR(100) NOT NULL,
    display_order INT NOT NULL DEFAULT 0,

    CONSTRAINT fk_field_option_field
        FOREIGN KEY (field_id)
        REFERENCES template_field(field_id)
        ON DELETE CASCADE,

    CONSTRAINT uq_field_option_value
        UNIQUE (field_id, option_value)
);

COMMENT ON TABLE field_option IS 'Options for select, radio, and multi-select template fields.';
