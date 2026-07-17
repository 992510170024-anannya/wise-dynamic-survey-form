-- Demo templates and submissions for the WISE report/dashboard flow.
-- This file is idempotent: it can be run more than once without duplicating templates,
-- fields, options, targets, submissions, or normal field values.

BEGIN;

CREATE TEMP TABLE demo_workshops (
  sort_order INT,
  org_code TEXT
) ON COMMIT DROP;

INSERT INTO demo_workshops (sort_order, org_code) VALUES
(1, 'ADLW'),
(2, 'AICW'),
(3, 'JUDW'),
(4, 'ASRW'),
(5, 'KGPW'),
(6, 'UBLW'),
(7, 'MYSW'),
(8, 'JHSW');

CREATE TEMP TABLE demo_templates (
  template_name TEXT,
  description TEXT
) ON COMMIT DROP;

INSERT INTO demo_templates (template_name, description) VALUES
('Monthly Workshop Production Report', 'Monthly production, target, and rejection indicators for railway workshops.'),
('Safety Inspection Report', 'Safety inspection compliance and incident tracking for workshops.'),
('Staff Attendance Report', 'Monthly attendance, absenteeism, and overtime summary.'),
('Machine Maintenance Report', 'Machine availability, breakdown, and preventive maintenance tracking.'),
('Inventory Consumption Report', 'Material consumption and critical stock monitoring.'),
('Energy Usage Report', 'Energy consumption, peak load, and conservation tracking.');

INSERT INTO dynamic_template (
  created_by_org,
  created_by_user,
  template_name,
  description,
  status,
  version,
  published_at,
  updated_at
)
SELECT
  COALESCE((SELECT org_id FROM organization WHERE org_code = 'IR'), (SELECT MIN(org_id) FROM organization)),
  COALESCE((SELECT user_id FROM user_account WHERE username = 'rb_admin'), (SELECT MIN(user_id) FROM user_account)),
  dt.template_name,
  dt.description,
  'PUBLISHED',
  1,
  NOW(),
  NOW()
FROM demo_templates dt
WHERE NOT EXISTS (
  SELECT 1 FROM dynamic_template existing WHERE existing.template_name = dt.template_name
);

UPDATE dynamic_template target
SET description = source.description,
    status = 'PUBLISHED',
    published_at = COALESCE(target.published_at, NOW()),
    updated_at = NOW()
FROM demo_templates source
WHERE target.template_name = source.template_name;

CREATE TEMP TABLE demo_fields (
  template_name TEXT,
  display_order INT,
  field_label TEXT,
  field_key TEXT,
  field_type TEXT,
  is_required BOOLEAN
) ON COMMIT DROP;

INSERT INTO demo_fields VALUES
('Monthly Workshop Production Report', 1, 'Units Completed', 'units_completed', 'number', TRUE),
('Monthly Workshop Production Report', 2, 'Target Units', 'target_units', 'number', TRUE),
('Monthly Workshop Production Report', 3, 'Rejection Count', 'rejection_count', 'number', TRUE),
('Monthly Workshop Production Report', 4, 'Pending Work Orders', 'pending_work', 'number', TRUE),
('Monthly Workshop Production Report', 5, 'Work Category', 'work_category', 'select', TRUE),
('Monthly Workshop Production Report', 6, 'Priority Jobs Completed', 'priority_jobs_completed', 'checkbox', FALSE),
('Monthly Workshop Production Report', 7, 'Supervisor Remarks', 'remarks', 'textarea', FALSE),
('Safety Inspection Report', 1, 'Inspection Date', 'inspection_date', 'date', TRUE),
('Safety Inspection Report', 2, 'Safety Score', 'safety_score', 'number', TRUE),
('Safety Inspection Report', 3, 'Incident Count', 'incident_count', 'number', TRUE),
('Safety Inspection Report', 4, 'PPE Compliance', 'ppe_compliance', 'select', TRUE),
('Safety Inspection Report', 5, 'Fire Drill Done', 'fire_drill_done', 'checkbox', FALSE),
('Safety Inspection Report', 6, 'Corrective Action', 'corrective_action', 'textarea', FALSE),
('Staff Attendance Report', 1, 'Sanctioned Strength', 'sanctioned_strength', 'number', TRUE),
('Staff Attendance Report', 2, 'Present Staff', 'present_staff', 'number', TRUE),
('Staff Attendance Report', 3, 'Overtime Hours', 'overtime_hours', 'number', FALSE),
('Staff Attendance Report', 4, 'Shift', 'shift', 'select', TRUE),
('Staff Attendance Report', 5, 'Absenteeism Reason', 'absenteeism_reason', 'select', FALSE),
('Machine Maintenance Report', 1, 'Machine Availability Percent', 'machine_availability', 'number', TRUE),
('Machine Maintenance Report', 2, 'Breakdown Hours', 'breakdown_hours', 'number', TRUE),
('Machine Maintenance Report', 3, 'Preventive Maintenance Done', 'preventive_maintenance_done', 'checkbox', FALSE),
('Machine Maintenance Report', 4, 'Machine Group', 'machine_group', 'select', TRUE),
('Machine Maintenance Report', 5, 'Spares Status', 'spares_status', 'radio', TRUE),
('Inventory Consumption Report', 1, 'Steel Consumed MT', 'steel_consumed_mt', 'number', TRUE),
('Inventory Consumption Report', 2, 'Wheel Sets Used', 'wheel_sets_used', 'number', TRUE),
('Inventory Consumption Report', 3, 'Critical Stock Count', 'critical_stock_count', 'number', TRUE),
('Inventory Consumption Report', 4, 'Material Category', 'material_category', 'select', TRUE),
('Inventory Consumption Report', 5, 'Procurement Status', 'procurement_status', 'radio', TRUE),
('Energy Usage Report', 1, 'Electricity KWH', 'electricity_kwh', 'number', TRUE),
('Energy Usage Report', 2, 'Diesel Liters', 'diesel_liters', 'number', TRUE),
('Energy Usage Report', 3, 'Renewable Share Percent', 'renewable_share', 'number', FALSE),
('Energy Usage Report', 4, 'Peak Load KW', 'peak_load_kw', 'number', TRUE),
('Energy Usage Report', 5, 'Conservation Action', 'conservation_action', 'select', FALSE);

INSERT INTO template_field (
  template_id,
  display_order,
  field_label,
  field_key,
  field_type,
  is_required,
  updated_at
)
SELECT
  dt.template_id,
  df.display_order,
  df.field_label,
  df.field_key,
  df.field_type,
  df.is_required,
  NOW()
FROM demo_fields df
JOIN dynamic_template dt ON dt.template_name = df.template_name
ON CONFLICT (template_id, field_key)
DO UPDATE SET
  display_order = EXCLUDED.display_order,
  field_label = EXCLUDED.field_label,
  field_type = EXCLUDED.field_type,
  is_required = EXCLUDED.is_required,
  updated_at = NOW();

CREATE TEMP TABLE demo_options (
  template_name TEXT,
  field_key TEXT,
  option_label TEXT,
  option_value TEXT,
  display_order INT
) ON COMMIT DROP;

INSERT INTO demo_options VALUES
('Monthly Workshop Production Report', 'work_category', 'Coach Repair', 'coach_repair', 1),
('Monthly Workshop Production Report', 'work_category', 'Wagon Repair', 'wagon_repair', 2),
('Monthly Workshop Production Report', 'work_category', 'Loco Component', 'loco_component', 3),
('Safety Inspection Report', 'ppe_compliance', 'High', 'high', 1),
('Safety Inspection Report', 'ppe_compliance', 'Medium', 'medium', 2),
('Safety Inspection Report', 'ppe_compliance', 'Low', 'low', 3),
('Staff Attendance Report', 'shift', 'General', 'general', 1),
('Staff Attendance Report', 'shift', 'Morning', 'morning', 2),
('Staff Attendance Report', 'shift', 'Night', 'night', 3),
('Staff Attendance Report', 'absenteeism_reason', 'Leave', 'leave', 1),
('Staff Attendance Report', 'absenteeism_reason', 'Training', 'training', 2),
('Staff Attendance Report', 'absenteeism_reason', 'Medical', 'medical', 3),
('Machine Maintenance Report', 'machine_group', 'CNC', 'cnc', 1),
('Machine Maintenance Report', 'machine_group', 'Welding', 'welding', 2),
('Machine Maintenance Report', 'machine_group', 'Lifting', 'lifting', 3),
('Machine Maintenance Report', 'spares_status', 'Available', 'available', 1),
('Machine Maintenance Report', 'spares_status', 'Limited', 'limited', 2),
('Machine Maintenance Report', 'spares_status', 'Critical', 'critical', 3),
('Inventory Consumption Report', 'material_category', 'Steel', 'steel', 1),
('Inventory Consumption Report', 'material_category', 'Wheel and Axle', 'wheel_axle', 2),
('Inventory Consumption Report', 'material_category', 'Electrical', 'electrical', 3),
('Inventory Consumption Report', 'procurement_status', 'On Track', 'on_track', 1),
('Inventory Consumption Report', 'procurement_status', 'Delayed', 'delayed', 2),
('Inventory Consumption Report', 'procurement_status', 'Urgent', 'urgent', 3),
('Energy Usage Report', 'conservation_action', 'LED Retrofit', 'led_retrofit', 1),
('Energy Usage Report', 'conservation_action', 'Compressor Audit', 'compressor_audit', 2),
('Energy Usage Report', 'conservation_action', 'Solar Use', 'solar_use', 3);

INSERT INTO field_option (field_id, option_label, option_value, display_order)
SELECT
  tf.field_id,
  opt.option_label,
  opt.option_value,
  opt.display_order
FROM demo_options opt
JOIN dynamic_template dt ON dt.template_name = opt.template_name
JOIN template_field tf ON tf.template_id = dt.template_id AND tf.field_key = opt.field_key
ON CONFLICT (field_id, option_value)
DO UPDATE SET
  option_label = EXCLUDED.option_label,
  display_order = EXCLUDED.display_order;

INSERT INTO template_target (template_id, target_org_id, valid_from, is_active)
SELECT
  dt.template_id,
  o.org_id,
  DATE '2026-01-01',
  TRUE
FROM dynamic_template dt
JOIN demo_templates demo ON demo.template_name = dt.template_name
JOIN demo_workshops dw ON TRUE
JOIN organization o ON o.org_code = dw.org_code
ON CONFLICT (template_id, target_org_id)
DO UPDATE SET
  valid_from = EXCLUDED.valid_from,
  is_active = TRUE;

CREATE TEMP TABLE demo_submission_values (
  template_name TEXT,
  org_code TEXT,
  period_month INT,
  period_year INT,
  status TEXT,
  field_key TEXT,
  response_value TEXT
) ON COMMIT DROP;

WITH scoped_workshops AS (
  SELECT dw.sort_order, dw.org_code
  FROM demo_workshops dw
  JOIN organization o ON o.org_code = dw.org_code
),
periods AS (
  SELECT 2025 AS period_year, generate_series(7, 12) AS period_month
  UNION ALL
  SELECT 2026 AS period_year, generate_series(1, 6) AS period_month
)
INSERT INTO demo_submission_values
SELECT 'Monthly Workshop Production Report', org_code, period_month, period_year,
       CASE WHEN period_month IN (2, 5) THEN 'APPROVED' ELSE 'SUBMITTED' END,
       field_key,
       CASE field_key
         WHEN 'units_completed' THEN (70 + sort_order * 7 + period_month * 5)::TEXT
         WHEN 'target_units' THEN (95 + sort_order * 5 + period_month * 3)::TEXT
         WHEN 'rejection_count' THEN ((sort_order + period_month) % 8)::TEXT
         WHEN 'pending_work' THEN (10 + ((sort_order * 3 + period_month) % 28))::TEXT
         WHEN 'work_category' THEN (ARRAY['coach_repair','wagon_repair','loco_component'])[((sort_order + period_month) % 3) + 1]
         WHEN 'priority_jobs_completed' THEN CASE WHEN (sort_order + period_month) % 2 = 0 THEN 'true' ELSE 'false' END
         WHEN 'remarks' THEN 'Monthly demo production entry'
       END
FROM scoped_workshops CROSS JOIN periods CROSS JOIN (VALUES
  ('units_completed'), ('target_units'), ('rejection_count'), ('pending_work'), ('work_category'), ('priority_jobs_completed'), ('remarks')
) AS fields(field_key)
UNION ALL
SELECT 'Safety Inspection Report', org_code, period_month, period_year,
       CASE WHEN period_month IN (3, 6) THEN 'APPROVED' ELSE 'SUBMITTED' END,
       field_key,
       CASE field_key
         WHEN 'inspection_date' THEN make_date(period_year, period_month, LEAST(24, 8 + sort_order))::TEXT
         WHEN 'safety_score' THEN (82 + ((sort_order * 2 + period_month) % 16))::TEXT
         WHEN 'incident_count' THEN ((sort_order + period_month) % 4)::TEXT
         WHEN 'ppe_compliance' THEN (ARRAY['high','medium','low'])[((sort_order + period_month) % 3) + 1]
         WHEN 'fire_drill_done' THEN CASE WHEN period_month % 2 = 0 THEN 'true' ELSE 'false' END
         WHEN 'corrective_action' THEN 'Corrective actions reviewed for demo'
       END
FROM scoped_workshops CROSS JOIN periods CROSS JOIN (VALUES
  ('inspection_date'), ('safety_score'), ('incident_count'), ('ppe_compliance'), ('fire_drill_done'), ('corrective_action')
) AS fields(field_key)
UNION ALL
SELECT 'Staff Attendance Report', org_code, period_month, period_year,
       'SUBMITTED',
       field_key,
       CASE field_key
         WHEN 'sanctioned_strength' THEN (420 + sort_order * 18)::TEXT
         WHEN 'present_staff' THEN (390 + sort_order * 16 + period_month * 2)::TEXT
         WHEN 'overtime_hours' THEN (120 + sort_order * 9 + period_month * 11)::TEXT
         WHEN 'shift' THEN (ARRAY['general','morning','night'])[((sort_order + period_month) % 3) + 1]
         WHEN 'absenteeism_reason' THEN (ARRAY['leave','training','medical'])[((sort_order + period_month) % 3) + 1]
       END
FROM scoped_workshops CROSS JOIN periods CROSS JOIN (VALUES
  ('sanctioned_strength'), ('present_staff'), ('overtime_hours'), ('shift'), ('absenteeism_reason')
) AS fields(field_key)
UNION ALL
SELECT 'Machine Maintenance Report', org_code, period_month, period_year,
       CASE WHEN period_month = 6 THEN 'APPROVED' ELSE 'SUBMITTED' END,
       field_key,
       CASE field_key
         WHEN 'machine_availability' THEN (86 + ((sort_order + period_month) % 12))::TEXT
         WHEN 'breakdown_hours' THEN (8 + sort_order * 2 + period_month)::TEXT
         WHEN 'preventive_maintenance_done' THEN CASE WHEN (sort_order + period_month) % 3 <> 0 THEN 'true' ELSE 'false' END
         WHEN 'machine_group' THEN (ARRAY['cnc','welding','lifting'])[((sort_order + period_month) % 3) + 1]
         WHEN 'spares_status' THEN (ARRAY['available','limited','critical'])[((sort_order + period_month) % 3) + 1]
       END
FROM scoped_workshops CROSS JOIN periods CROSS JOIN (VALUES
  ('machine_availability'), ('breakdown_hours'), ('preventive_maintenance_done'), ('machine_group'), ('spares_status')
) AS fields(field_key)
UNION ALL
SELECT 'Inventory Consumption Report', org_code, period_month, period_year,
       'SUBMITTED',
       field_key,
       CASE field_key
         WHEN 'steel_consumed_mt' THEN (48 + sort_order * 4 + period_month * 2)::TEXT
         WHEN 'wheel_sets_used' THEN (14 + sort_order + period_month)::TEXT
         WHEN 'critical_stock_count' THEN ((sort_order + period_month) % 6)::TEXT
         WHEN 'material_category' THEN (ARRAY['steel','wheel_axle','electrical'])[((sort_order + period_month) % 3) + 1]
         WHEN 'procurement_status' THEN (ARRAY['on_track','delayed','urgent'])[((sort_order + period_month) % 3) + 1]
       END
FROM scoped_workshops CROSS JOIN periods CROSS JOIN (VALUES
  ('steel_consumed_mt'), ('wheel_sets_used'), ('critical_stock_count'), ('material_category'), ('procurement_status')
) AS fields(field_key)
UNION ALL
SELECT 'Energy Usage Report', org_code, period_month, period_year,
       CASE WHEN period_month IN (1, 4) THEN 'APPROVED' ELSE 'SUBMITTED' END,
       field_key,
       CASE field_key
         WHEN 'electricity_kwh' THEN (18000 + sort_order * 750 + period_month * 420)::TEXT
         WHEN 'diesel_liters' THEN (900 + sort_order * 45 + period_month * 25)::TEXT
         WHEN 'renewable_share' THEN (5 + ((sort_order + period_month) % 18))::TEXT
         WHEN 'peak_load_kw' THEN (820 + sort_order * 34 + period_month * 18)::TEXT
         WHEN 'conservation_action' THEN (ARRAY['led_retrofit','compressor_audit','solar_use'])[((sort_order + period_month) % 3) + 1]
       END
FROM scoped_workshops CROSS JOIN periods CROSS JOIN (VALUES
  ('electricity_kwh'), ('diesel_liters'), ('renewable_share'), ('peak_load_kw'), ('conservation_action')
) AS fields(field_key);

INSERT INTO form_submission (
  template_id,
  submitted_by_org,
  submitted_by_user,
  status,
  submitted_at,
  reviewed_at,
  reviewed_by,
  remarks,
  period_month,
  period_year,
  updated_at
)
SELECT DISTINCT
  dt.template_id,
  org.org_id,
  COALESCE(ws_user.user_id, rb_user.user_id),
  dsv.status,
  make_timestamp(dsv.period_year, dsv.period_month, 15, 10, 0, 0),
  CASE WHEN dsv.status = 'APPROVED' THEN make_timestamp(dsv.period_year, dsv.period_month, 20, 12, 0, 0) ELSE NULL END,
  CASE WHEN dsv.status = 'APPROVED' THEN rb_user.user_id ELSE NULL END,
  'Demo submission generated for report analytics',
  dsv.period_month,
  dsv.period_year,
  NOW()
FROM demo_submission_values dsv
JOIN dynamic_template dt ON dt.template_name = dsv.template_name
JOIN organization org ON org.org_code = dsv.org_code
LEFT JOIN user_account ws_user ON ws_user.username = LOWER(dsv.org_code) || '_workshop'
CROSS JOIN LATERAL (
  SELECT user_id FROM user_account WHERE username = 'rb_admin'
  UNION ALL
  SELECT MIN(user_id) FROM user_account
  LIMIT 1
) rb_user
ON CONFLICT (template_id, submitted_by_org, period_month, period_year)
DO UPDATE SET
  submitted_by_user = EXCLUDED.submitted_by_user,
  status = EXCLUDED.status,
  submitted_at = EXCLUDED.submitted_at,
  reviewed_at = EXCLUDED.reviewed_at,
  reviewed_by = EXCLUDED.reviewed_by,
  remarks = EXCLUDED.remarks,
  updated_at = NOW();

INSERT INTO submission_value (submission_id, field_id, response_value)
SELECT
  fs.submission_id,
  tf.field_id,
  dsv.response_value
FROM demo_submission_values dsv
JOIN dynamic_template dt ON dt.template_name = dsv.template_name
JOIN template_field tf ON tf.template_id = dt.template_id AND tf.field_key = dsv.field_key
JOIN organization org ON org.org_code = dsv.org_code
JOIN form_submission fs
  ON fs.template_id = dt.template_id
 AND fs.submitted_by_org = org.org_id
 AND fs.period_month = dsv.period_month
 AND fs.period_year = dsv.period_year
WHERE tf.field_type <> 'multi_select'
ON CONFLICT (submission_id, field_id)
DO UPDATE SET response_value = EXCLUDED.response_value;

COMMIT;