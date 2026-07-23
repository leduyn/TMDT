ALTER TABLE survey_assignments DROP CONSTRAINT IF EXISTS ukq765v2kofia0cw3rs9ravwt6b;
ALTER TABLE survey_assignments ADD CONSTRAINT uk_survey_assignments_unique UNIQUE (template_id, target_type, target_id, context);
