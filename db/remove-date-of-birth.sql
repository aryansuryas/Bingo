-- Only needed if you ALREADY created the tables with the older setup file
-- (the one that had a date_of_birth column). Run it once in Supabase -> SQL Editor.
-- Deploy the new code first; the new code never touches this column, so dropping
-- it afterwards is safe. If you create the tables from the NEW supabase-setup.sql,
-- you do not need this file.
ALTER TABLE users DROP COLUMN IF EXISTS date_of_birth;
