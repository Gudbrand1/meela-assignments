-- Client intake form: partial-submission + resume.
--
-- GDPR / data-protection notes baked into the schema:
--   * We store NO IP address, user-agent, or other network identifier. The submission id
--     (a UUID v4) is the only identifier and is the capability token carried in the resume URL.
--   * Health answers (special-category data) live in a dedicated `answers` table so that a single
--     DELETE on `submissions` erases everything via ON DELETE CASCADE (right-to-erasure).
--   * `consent_given` records that the user agreed to storage of sensitive data before any
--     health question is asked.

CREATE TABLE IF NOT EXISTS submissions (
    id             TEXT    PRIMARY KEY NOT NULL,          -- UUID v4, also the resume token
    status         TEXT    NOT NULL DEFAULT 'in_progress', -- 'in_progress' | 'completed'
    current_step   INTEGER NOT NULL DEFAULT 0,            -- where to resume the multi-step form
    is_emergency   INTEGER,                               -- nullable boolean: the logged emergency answer
    country        TEXT,                                  -- used only to show local emergency resources
    consent_given  INTEGER NOT NULL DEFAULT 0,            -- boolean: GDPR consent to store health data
    created_at     TEXT    NOT NULL,                      -- RFC 3339 timestamp
    updated_at     TEXT    NOT NULL                       -- RFC 3339 timestamp
);

-- Normalised answers: one row per (submission, question, value).
-- A multi-select question (e.g. "what brings you here") produces several rows sharing a question_key.
CREATE TABLE IF NOT EXISTS answers (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    submission_id  TEXT    NOT NULL,
    question_key   TEXT    NOT NULL,
    value          TEXT    NOT NULL,
    FOREIGN KEY (submission_id) REFERENCES submissions (id) ON DELETE CASCADE,
    UNIQUE (submission_id, question_key, value)
);

CREATE INDEX IF NOT EXISTS index_answers_submission ON answers (submission_id);
