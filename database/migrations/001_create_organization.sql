CREATE TABLE IF NOT EXISTS organization (
    org_id SERIAL PRIMARY KEY,
    org_code VARCHAR(20) NOT NULL UNIQUE,
    org_type VARCHAR(20) NOT NULL,
    org_desc VARCHAR(255) NOT NULL,
    parent_org_id INT,
    org_level SMALLINT NOT NULL,
    num_code VARCHAR(20),
    latitude NUMERIC(10,6),
    longitude NUMERIC(10,6),
    state VARCHAR(100),
    district VARCHAR(100),
    address TEXT,
    pincode VARCHAR(10),
    aims_au_no VARCHAR(20),
    aims_gu_no VARCHAR(20),
    hrms_code VARCHAR(20),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_organization_parent
        FOREIGN KEY (parent_org_id)
        REFERENCES organization(org_id)
        ON DELETE RESTRICT,

    CONSTRAINT chk_organization_level
        CHECK (org_level BETWEEN 1 AND 3),

    CONSTRAINT chk_organization_type
        CHECK (org_type IN ('RB', 'ZONE', 'WORKSHOP'))
);

COMMENT ON TABLE organization IS 'Railway Board, zonal, and workshop organization hierarchy.';
COMMENT ON COLUMN organization.org_level IS '1 = Railway Board, 2 = Zone, 3 = Workshop.';
COMMENT ON COLUMN organization.parent_org_id IS 'Parent organization in the RB -> Zone -> Workshop hierarchy.';
