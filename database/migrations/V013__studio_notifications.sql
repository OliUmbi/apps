-- Account notification preferences gain channel switches, and delivered
-- notifications become rows in the account's own Studio inbox. Existing
-- preference rows (the table previously had no writer) default to both
-- channels enabled, matching the absence-of-row default.

ALTER TABLE studio.account_notification
    ADD COLUMN in_app boolean NOT NULL DEFAULT true,
    ADD COLUMN email boolean NOT NULL DEFAULT true;

CREATE TABLE studio.notification
(
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    account_id uuid        NOT NULL REFERENCES identity.account (id) ON DELETE CASCADE,
    site       text        NOT NULL,
    event      text        NOT NULL,
    entity     text        NOT NULL,
    entity_id  uuid,
    title      text        NOT NULL,
    body       text        NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    read_at    timestamptz,
    CONSTRAINT notification_title_length CHECK (char_length(title) BETWEEN 1 AND 240),
    CONSTRAINT notification_body_length CHECK (char_length(body) <= 4000)
);

CREATE INDEX notification_account_created_idx ON studio.notification (account_id, created_at DESC, id DESC);
CREATE INDEX notification_account_unread_idx ON studio.notification (account_id, created_at DESC)
    WHERE read_at IS NULL;

-- Effective recipients per site: every enabled account with studio.admin or
-- the site's manage permission, exactly once per site. The view runs with its
-- owner's rights so site roles can resolve recipients without reading
-- identity.account (which holds password hashes) directly.
CREATE VIEW studio.notification_recipient AS
SELECT a.id AS account_id,
       a.name,
       a.email,
       s.site
FROM identity.account a
         CROSS JOIN unnest(ARRAY ['jublawoma', 'unclet', 'zelglihof', 'oliumbi']) AS s(site)
WHERE a.enabled
  AND (EXISTS (SELECT 1
               FROM identity.account_permission p
               WHERE p.account_id = a.id
                 AND p.permission = 'studio.admin')
    OR EXISTS (SELECT 1
               FROM identity.account_permission p
               WHERE p.account_id = a.id
                 AND p.permission = s.site || '.manage'));

-- Site services resolve recipients and record notifications in the same
-- transaction as the submission that caused them. They may read their own
-- recipients' channel preferences and insert inbox rows, nothing more.
GRANT USAGE ON SCHEMA studio TO jublawoma, unclet, zelglihof, oliumbi;
GRANT SELECT ON studio.notification_recipient TO studio, jublawoma, unclet, zelglihof, oliumbi;
GRANT SELECT ON studio.account_notification TO jublawoma, unclet, zelglihof;
GRANT INSERT ON studio.notification TO jublawoma, unclet, zelglihof;
