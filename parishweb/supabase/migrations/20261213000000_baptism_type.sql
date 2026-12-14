BEGIN;

INSERT INTO "public"."ServiceFieldDefinition"
  ("ServiceId", "FieldKey", "Label", "FieldType", "OptionsJson",
   "IsRequired", "SortOrder", "IsActive", "CreatedAt")
SELECT service."ServiceId", 'baptismType', 'Baptism type', 'select',
  '["Private","Common"]', TRUE, 1, TRUE, timezone('UTC', now())
FROM "public"."Service" AS service
WHERE lower(btrim(service."Name")) = 'baptism'
ON CONFLICT ("ServiceId", "FieldKey")
DO UPDATE SET
  "Label" = EXCLUDED."Label",
  "FieldType" = EXCLUDED."FieldType",
  "OptionsJson" = EXCLUDED."OptionsJson",
  "IsRequired" = EXCLUDED."IsRequired",
  "SortOrder" = EXCLUDED."SortOrder",
  "IsActive" = EXCLUDED."IsActive";

COMMIT;
