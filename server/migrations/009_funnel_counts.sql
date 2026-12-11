-- Cookieless funnel counts: one number per event per UTC day.
-- Deliberately no column that could hold an identifier (IP, user id, file name, content).
CREATE TABLE IF NOT EXISTS smartsht.funnel_daily (
  day   DATE   NOT NULL,
  event TEXT   NOT NULL CHECK (event IN
        ('app_open','file_imported','audit_run','fix_applied','upgrade_click')),
  count BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (day, event)
);