INSERT INTO role (role_id, role_name, role_level, description) VALUES
(1, 'RB_ADMIN', 'RB', 'Railway Board administrator with full access'),
(2, 'ZONE_OFFICER', 'ZONAL', 'Zonal user who can view child workshops and create templates'),
(3, 'WORKSHOP_USER', 'WORKSHOP', 'Workshop user who fills assigned forms')
ON CONFLICT (role_id) DO UPDATE SET
    role_name = EXCLUDED.role_name,
    role_level = EXCLUDED.role_level,
    description = EXCLUDED.description;

SELECT setval(pg_get_serial_sequence('role', 'role_id'), (SELECT MAX(role_id) FROM role));

INSERT INTO role_permission (role_id, resource, action) VALUES
(1, 'template', 'CREATE'),
(1, 'template', 'UPDATE'),
(1, 'template', 'DELETE'),
(1, 'report', 'VIEW'),
(1, 'submission', 'APPROVE'),
(1, 'submission', 'REJECT'),
(1, 'audit', 'VIEW'),
(1, 'user', 'VIEW'),
(2, 'template', 'CREATE'),
(2, 'template', 'UPDATE'),
(2, 'report', 'VIEW'),
(2, 'submission', 'APPROVE'),
(3, 'submission', 'SAVE_DRAFT'),
(3, 'submission', 'SUBMIT')
ON CONFLICT (role_id, resource, action) DO NOTHING;

INSERT INTO organization (
    org_id, org_code, org_type, org_desc, parent_org_id, org_level, num_code, state, district, address, pincode
) VALUES
(1, 'RB', 'RB', 'Railway Board', NULL, 1, '100', 'Delhi', 'New Delhi', 'Railway Board, New Delhi', '110001'),
(2, 'NR', 'ZONE', 'Northern Railway', 1, 2, '215', 'Delhi', 'New Delhi', 'Northern Railway Headquarters', '110001'),
(3, 'CR', 'ZONE', 'Central Railway', 1, 2, '207', 'Maharashtra', 'Mumbai', 'Central Railway Headquarters', '400001'),
(4, 'JUDW', 'WORKSHOP', 'Jagadhari Workshop, NR', 2, 3, '116', 'Haryana', 'Yamunanagar', 'Northern Railway Jagadhari Workshop', '135002'),
(5, 'ASRW', 'WORKSHOP', 'Amritsar Workshop, NR', 2, 3, '102', 'Punjab', 'Amritsar', 'Northern Railway Amritsar Workshop', '143001'),
(6, 'PRLW', 'WORKSHOP', 'Parel Workshop, CR', 3, 3, '131', 'Maharashtra', 'Mumbai', 'Central Railway Parel Workshop', '400012')
ON CONFLICT (org_id) DO UPDATE SET
    org_code = EXCLUDED.org_code,
    org_type = EXCLUDED.org_type,
    org_desc = EXCLUDED.org_desc,
    parent_org_id = EXCLUDED.parent_org_id,
    org_level = EXCLUDED.org_level,
    num_code = EXCLUDED.num_code,
    state = EXCLUDED.state,
    district = EXCLUDED.district,
    address = EXCLUDED.address,
    pincode = EXCLUDED.pincode,
    updated_at = CURRENT_TIMESTAMP;

SELECT setval(pg_get_serial_sequence('organization', 'org_id'), (SELECT MAX(org_id) FROM organization));

INSERT INTO user_account (
    user_id, username, full_name, email, password_hash, org_id, role_id, is_active
) VALUES
(1, 'rb_admin', 'Railway Board Admin', 'rb.admin@example.test', '$2b$10$CPD6qpx1KpvOJh.xteUtmuCImLD43J./atu8hw3mZ6BOsgA4iD8mS', 1, 1, TRUE),
(2, 'zone_nr', 'Northern Railway Officer', 'zone.nr@example.test', '$2b$10$sfP931ju9kcfsTdC.6PJ7uTwqrh143Eygqt3wOrvFC2Ksai458oEu', 2, 2, TRUE),
(3, 'zone_cr', 'Central Railway Officer', 'zone.cr@example.test', '$2b$10$Lvaty9FAS.g9SVPODoVdOutNu6qLYJa76koBo.YXcf01TB1NAw7MG', 3, 2, TRUE),
(4, 'workshop_judw', 'Jagadhari Workshop User', 'judw@example.test', '$2b$10$4pJNmvxmAKXPDf9DRiWKReE.y9VgIx34WNaqF4Zw8EvpDLbyBfru2', 4, 3, TRUE),
(5, 'workshop_asrw', 'Amritsar Workshop User', 'asrw@example.test', '$2b$10$9tkKt5maZ1PD1gptOoI7BuYZ571jq0FRDKrEbxEQRpXZazQ7i.7w6', 5, 3, TRUE),
(6, 'workshop_prlw', 'Parel Workshop User', 'prlw@example.test', '$2b$10$MKaZ2GMtqd.1eKvEryzdouDH69y2psOIfGdHiAil5SwZkOjTnqlPO', 6, 3, TRUE)
ON CONFLICT (user_id) DO UPDATE SET
    username = EXCLUDED.username,
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    password_hash = EXCLUDED.password_hash,
    org_id = EXCLUDED.org_id,
    role_id = EXCLUDED.role_id,
    is_active = EXCLUDED.is_active,
    updated_at = CURRENT_TIMESTAMP;

SELECT setval(pg_get_serial_sequence('user_account', 'user_id'), (SELECT MAX(user_id) FROM user_account));
