//! Request and response data types for the submissions API.

use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};
use sqlx::FromRow;

/// Row of the `submissions` table
#[derive(Debug, FromRow)]
pub struct SubmissionRow {
    pub id: String,
    pub status: String,
    pub current_step: i64,
    pub is_emergency: Option<bool>,
    pub country: Option<String>,
    pub consent_given: bool,
    pub created_at: String,
    pub updated_at: String,
}

/// Full submission state returned to the client, including grouped answers.
///
/// `answers` maps a question key to the list of selected values. Single-choice questions carry a
/// one-element list; multi-select questions carry several. A `BTreeMap` keeps the key order stable
/// so responses are deterministic.
#[derive(Debug, Serialize)]
pub struct SubmissionResponse {
    pub id: String,
    pub status: String,
    pub current_step: i64,
    pub is_emergency: Option<bool>,
    pub country: Option<String>,
    pub consent_given: bool,
    pub created_at: String,
    pub updated_at: String,
    pub answers: BTreeMap<String, Vec<String>>,
}

/// Response for `POST /api/submissions`
#[derive(Debug, Serialize)]
pub struct CreatedResponse {
    pub id: String,
    pub current_step: i64,
    pub status: String,
}

/// Body of `PATCH /api/submissions/:id`. Every field is optional; only the provided fields are
/// updated. For `answers`, each provided question key fully replaces that key's stored values.
#[derive(Debug, Deserialize)]
pub struct UpdateSubmissionRequest {
    pub current_step: Option<i64>,
    pub is_emergency: Option<bool>,
    pub country: Option<String>,
    pub consent_given: Option<bool>,
    pub answers: Option<BTreeMap<String, Vec<String>>>,
}
