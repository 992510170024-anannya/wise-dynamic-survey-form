CREATE TABLE IF NOT EXISTS role (
    role_id SERIAL PRIMARY KEY,
    role_name VARCHAR(50) NOT NULL UNIQUE,
    role_level VARCHAR(20) NOT NULL,
    description TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_role_level
        CHECK (role_level IN ('RB', 'ZONAL', 'WORKSHOP'))
);

COMMENT ON TABLE role IS 'Application roles used by RBAC middleware.';
COMMENT ON COLUMN role.role_level IS 'Scope level used for organization filtering.';
