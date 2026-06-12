CREATE TABLE IF NOT EXISTS role_permission (
    permission_id SERIAL PRIMARY KEY,
    role_id INT NOT NULL,
    resource VARCHAR(100) NOT NULL,
    action VARCHAR(50) NOT NULL,

    CONSTRAINT fk_role_permission_role
        FOREIGN KEY (role_id)
        REFERENCES role(role_id)
        ON DELETE CASCADE,

    CONSTRAINT uq_role_permission
        UNIQUE (role_id, resource, action)
);

COMMENT ON TABLE role_permission IS 'Permission catalog for roles. Phase 2 RBAC uses roles directly.';
