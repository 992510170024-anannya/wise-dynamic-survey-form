CREATE TABLE IF NOT EXISTS user_account (
    user_id SERIAL PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) UNIQUE,
    password_hash TEXT NOT NULL,

    must_change_password BOOLEAN NOT NULL DEFAULT TRUE,

    org_id INT NOT NULL,
    role_id INT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_user_account_org
        FOREIGN KEY (org_id)
        REFERENCES organization(org_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_user_account_role
        FOREIGN KEY (role_id)
        REFERENCES role(role_id)
        ON DELETE RESTRICT
);

COMMENT ON TABLE user_account IS 'Login accounts linked to one organization and one role.';
COMMENT ON COLUMN user_account.password_hash IS 'bcrypt password hash.';