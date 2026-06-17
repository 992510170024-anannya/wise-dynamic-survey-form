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
(4, 'WR', 'ZONE', 'Western Railway', 1, 2, '211', 'Maharashtra', 'Mumbai', 'Western Railway Headquarters', '400020'),
(5, 'SR', 'ZONE', 'Southern Railway', 1, 2, '226', 'Tamil Nadu', 'Chennai', 'Southern Railway Headquarters', '600003'),
(6, 'ER', 'ZONE', 'Eastern Railway', 1, 2, '205', 'West Bengal', 'Kolkata', 'Eastern Railway Headquarters', '700014'),
(7, 'JUDW', 'WORKSHOP', 'Jagadhari Workshop, Northern Railway', 2, 3, '116', 'Haryana', 'Yamunanagar', 'Northern Railway Jagadhari Workshop', '135002'),
(8, 'ASRW', 'WORKSHOP', 'Amritsar Workshop, Northern Railway', 2, 3, '102', 'Punjab', 'Amritsar', 'Northern Railway Amritsar Workshop', '143001'),
(9, 'LKO', 'WORKSHOP', 'Lucknow Workshop, Northern Railway', 2, 3, '118', 'Uttar Pradesh', 'Lucknow', 'Northern Railway Lucknow Workshop', '226004'),
(10, 'PRLW', 'WORKSHOP', 'Parel Workshop, Central Railway', 3, 3, '131', 'Maharashtra', 'Mumbai', 'Central Railway Parel Workshop', '400012'),
(11, 'NGPW', 'WORKSHOP', 'Nagpur Workshop, Central Railway', 3, 3, '132', 'Maharashtra', 'Nagpur', 'Central Railway Nagpur Workshop', '440001'),
(12, 'BSLW', 'WORKSHOP', 'Bhusawal Workshop, Central Railway', 3, 3, '133', 'Maharashtra', 'Bhusawal', 'Central Railway Bhusawal Workshop', '425201'),
(13, 'ADIW', 'WORKSHOP', 'Ahmedabad Workshop, Western Railway', 4, 3, '141', 'Gujarat', 'Ahmedabad', 'Western Railway Ahmedabad Workshop', '380002'),
(14, 'RTMW', 'WORKSHOP', 'Ratlam Workshop, Western Railway', 4, 3, '142', 'Madhya Pradesh', 'Ratlam', 'Western Railway Ratlam Workshop', '457001'),
(15, 'PERW', 'WORKSHOP', 'Perambur Workshop, Southern Railway', 5, 3, '151', 'Tamil Nadu', 'Chennai', 'Southern Railway Perambur Workshop', '600011'),
(16, 'MDUW', 'WORKSHOP', 'Madurai Workshop, Southern Railway', 5, 3, '152', 'Tamil Nadu', 'Madurai', 'Southern Railway Madurai Workshop', '625001'),
(17, 'LILW', 'WORKSHOP', 'Liluah Workshop, Eastern Railway', 6, 3, '161', 'West Bengal', 'Howrah', 'Eastern Railway Liluah Workshop', '711204'),
(18, 'KGPW', 'WORKSHOP', 'Kharagpur Workshop, Eastern Railway', 6, 3, '162', 'West Bengal', 'Kharagpur', 'Eastern Railway Kharagpur Workshop', '721301')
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
(1, 'rb_admin', 'Railway Board Admin', 'rb.admin@example.test', '$2b$10$X16dwkaGACt1sEsn22quq.0I1xD68wOHDUG5SwUkH181FgTWHE5bS', 1, 1, TRUE),
(2, 'zone_nr', 'Northern Railway Officer', 'zone.nr@example.test', '$2b$10$X16dwkaGACt1sEsn22quq.0I1xD68wOHDUG5SwUkH181FgTWHE5bS', 2, 2, TRUE),
(3, 'zone_cr', 'Central Railway Officer', 'zone.cr@example.test', '$2b$10$X16dwkaGACt1sEsn22quq.0I1xD68wOHDUG5SwUkH181FgTWHE5bS', 3, 2, TRUE),
(4, 'workshop_judw', 'Jagadhari Workshop User', 'judw@example.test', '$2b$10$X16dwkaGACt1sEsn22quq.0I1xD68wOHDUG5SwUkH181FgTWHE5bS', 7, 3, TRUE),
(5, 'workshop_asrw', 'Amritsar Workshop User', 'asrw@example.test', '$2b$10$X16dwkaGACt1sEsn22quq.0I1xD68wOHDUG5SwUkH181FgTWHE5bS', 8, 3, TRUE),
(6, 'workshop_prlw', 'Parel Workshop User', 'prlw@example.test', '$2b$10$X16dwkaGACt1sEsn22quq.0I1xD68wOHDUG5SwUkH181FgTWHE5bS', 10, 3, TRUE),
(7, 'demo_admin', 'Demo Admin', 'demo.admin@example.test', '$2b$10$X16dwkaGACt1sEsn22quq.0I1xD68wOHDUG5SwUkH181FgTWHE5bS', 1, 1, TRUE),
(8, 'demo_zone', 'Demo Zone Officer', 'demo.zone@example.test', '$2b$10$X16dwkaGACt1sEsn22quq.0I1xD68wOHDUG5SwUkH181FgTWHE5bS', 2, 2, TRUE),
(9, 'demo_workshop', 'Demo Workshop User', 'demo.workshop@example.test', '$2b$10$X16dwkaGACt1sEsn22quq.0I1xD68wOHDUG5SwUkH181FgTWHE5bS', 7, 3, TRUE)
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
-- 1. Template
INSERT INTO dynamic_template (template_id, created_by_org, created_by_user, template_name, description, status, version, published_at, updated_at)
VALUES (10, 1, 7, 'Monthly Machine Report', 'Machine count and condition reporting', 'PUBLISHED', 1, NOW(), NOW())
ON CONFLICT (template_id) DO NOTHING;

-- 2. Fields
INSERT INTO template_field (field_id, template_id, display_order, field_label, field_key, field_type, is_required, help_text)
VALUES
(10, 10, 1, 'No. of Machines', 'no_of_machines', 'number', true, 'Total machines in workshop'),
(11, 10, 2, 'No. of Tools', 'no_of_tools', 'number', true, 'Total tools in workshop')
ON CONFLICT (field_id) DO NOTHING;

-- 3. Targets (assign to JUDW, ASRW, LKO under NR)
INSERT INTO template_target (target_id, template_id, target_org_id, valid_from, valid_to, is_active)
VALUES
(10, 10, 7, '2026-06-01', '2026-06-30', true),
(11, 10, 8, '2026-06-01', '2026-06-30', true),
(12, 10, 9, '2026-06-01', '2026-06-30', true)
ON CONFLICT (template_id, target_org_id) DO NOTHING;

-- 4. Submissions (corrected status values)
INSERT INTO form_submission (submission_id, template_id, submitted_by_org, submitted_by_user, status, submitted_at, period_month, period_year)
VALUES
(10, 10, 7, 4, 'SUBMITTED', '2026-06-10', 6, 2026),
(11, 10, 8, 5, 'SUBMITTED', '2026-06-12', 6, 2026),
(12, 10, 10, 6, 'DRAFT', NULL, 6, 2026)
ON CONFLICT (submission_id) DO NOTHING;

-- 5. Answers
INSERT INTO submission_value (value_id, submission_id, field_id, response_value)
VALUES
(10, 10, 10, '42'), (11, 10, 11, '18'),
(12, 11, 10, '35'), (13, 11, 11, '12')
ON CONFLICT (value_id) DO NOTHING;