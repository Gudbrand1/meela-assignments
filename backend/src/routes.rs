//! REST handlers for the submissions API.
//!
//! Endpoints:
//!   POST   /api/submissions               create a new (empty) submission, returns its id
//!   GET    /api/submissions/:id           read full state (used to resume)
//!   PATCH  /api/submissions/:id           partial update of fields and/or answers
//!   POST   /api/submissions/:id/complete  mark the submission completed (locks it)
//!   DELETE /api/submissions/:id           erase the submission and all its answers (GDPR)

use std::collections::BTreeMap;

use poem::{
    handler,
    http::StatusCode,
    web::{Data, Json, Path},
};
use sqlx::SqlitePool;
use uuid::Uuid;

use crate::error::ApiError;
use crate::models::{CreatedResponse, SubmissionResponse, SubmissionRow, UpdateSubmissionRequest};

/// Current time as an RFC 3339 string, used for `created_at` / `updated_at`.
fn now_timestamp() -> String {
    chrono::Utc::now().to_rfc3339()
}

/// Validate that `id` is a well-formed UUID before it reaches a query. A malformed id is a client
/// error (400), not a "not found" (404).
fn validate_submission_id(id: &str) -> Result<(), ApiError> {
    Uuid::parse_str(id)
        .map(|_| ())
        .map_err(|_| ApiError::BadRequest("Invalid submission id: expected a UUID".to_string()))
}

/// Load a submission and its grouped answers, or return `ApiError::NotFound`.
async fn load_submission(pool: &SqlitePool, id: &str) -> Result<SubmissionResponse, ApiError> {
    let row = sqlx::query_as::<_, SubmissionRow>(
        "SELECT id, status, current_step, is_emergency, country, consent_given, created_at, updated_at \
         FROM submissions WHERE id = ?",
    )
    .bind(id)
    .fetch_optional(pool)
    .await?;

    let Some(row) = row else {
        return Err(ApiError::NotFound);
    };

    let answer_rows = sqlx::query_as::<_, (String, String)>(
        "SELECT question_key, value FROM answers WHERE submission_id = ? ORDER BY id",
    )
    .bind(id)
    .fetch_all(pool)
    .await?;

    let mut answers: BTreeMap<String, Vec<String>> = BTreeMap::new();
    for (question_key, value) in answer_rows {
        answers.entry(question_key).or_default().push(value);
    }

    Ok(SubmissionResponse {
        id: row.id,
        status: row.status,
        current_step: row.current_step,
        is_emergency: row.is_emergency,
        country: row.country,
        consent_given: row.consent_given,
        created_at: row.created_at,
        updated_at: row.updated_at,
        answers,
    })
}

/// Read the status of a submission, or `None` if it does not exist.
async fn fetch_status(pool: &SqlitePool, id: &str) -> Result<Option<String>, ApiError> {
    let row = sqlx::query_as::<_, (String,)>("SELECT status FROM submissions WHERE id = ?")
        .bind(id)
        .fetch_optional(pool)
        .await?;
    Ok(row.map(|(status,)| status))
}

#[handler]
pub async fn create_submission(
    Data(pool): Data<&SqlitePool>,
) -> Result<Json<CreatedResponse>, ApiError> {
    let id = Uuid::new_v4().to_string();
    let now = now_timestamp();

    sqlx::query(
        "INSERT INTO submissions (id, status, current_step, consent_given, created_at, updated_at) \
         VALUES (?, 'in_progress', 0, 0, ?, ?)",
    )
    .bind(&id)
    .bind(&now)
    .bind(&now)
    .execute(pool)
    .await?;

    Ok(Json(CreatedResponse {
        id,
        current_step: 0,
        status: "in_progress".to_string(),
    }))
}

#[handler]
pub async fn get_submission(
    Data(pool): Data<&SqlitePool>,
    Path(id): Path<String>,
) -> Result<Json<SubmissionResponse>, ApiError> {
    validate_submission_id(&id)?;
    let submission = load_submission(pool, &id).await?;
    Ok(Json(submission))
}

#[handler]
pub async fn update_submission(
    Data(pool): Data<&SqlitePool>,
    Path(id): Path<String>,
    Json(body): Json<UpdateSubmissionRequest>,
) -> Result<Json<SubmissionResponse>, ApiError> {
    validate_submission_id(&id)?;

    // A completed submission is locked: editing it is a conflict, not a silent no-op.
    match fetch_status(pool, &id).await? {
        None => return Err(ApiError::NotFound),
        Some(status) if status == "completed" => {
            return Err(ApiError::Conflict(
                "This submission is already completed and can no longer be edited".to_string(),
            ));
        }
        Some(_) => {}
    }

    if let Some(step) = body.current_step
        && step < 0
    {
        return Err(ApiError::BadRequest(
            "current_step must be zero or greater".to_string(),
        ));
    }

    // Apply all changes in a single transaction so a partial save never leaves half-written state.
    let mut transaction = pool.begin().await?;

    if let Some(step) = body.current_step {
        sqlx::query("UPDATE submissions SET current_step = ? WHERE id = ?")
            .bind(step)
            .bind(&id)
            .execute(&mut *transaction)
            .await?;
    }
    if let Some(is_emergency) = body.is_emergency {
        sqlx::query("UPDATE submissions SET is_emergency = ? WHERE id = ?")
            .bind(is_emergency)
            .bind(&id)
            .execute(&mut *transaction)
            .await?;
    }
    if let Some(country) = &body.country {
        sqlx::query("UPDATE submissions SET country = ? WHERE id = ?")
            .bind(country)
            .bind(&id)
            .execute(&mut *transaction)
            .await?;
    }
    if let Some(consent_given) = body.consent_given {
        sqlx::query("UPDATE submissions SET consent_given = ? WHERE id = ?")
            .bind(consent_given)
            .bind(&id)
            .execute(&mut *transaction)
            .await?;
    }

    // For each provided question, replace its stored values wholesale.
    if let Some(answers) = &body.answers {
        for (question_key, values) in answers {
            sqlx::query("DELETE FROM answers WHERE submission_id = ? AND question_key = ?")
                .bind(&id)
                .bind(question_key)
                .execute(&mut *transaction)
                .await?;
            for value in values {
                sqlx::query(
                    "INSERT INTO answers (submission_id, question_key, value) VALUES (?, ?, ?)",
                )
                .bind(&id)
                .bind(question_key)
                .bind(value)
                .execute(&mut *transaction)
                .await?;
            }
        }
    }

    sqlx::query("UPDATE submissions SET updated_at = ? WHERE id = ?")
        .bind(now_timestamp())
        .bind(&id)
        .execute(&mut *transaction)
        .await?;

    transaction.commit().await?;

    let submission = load_submission(pool, &id).await?;
    Ok(Json(submission))
}

#[handler]
pub async fn complete_submission(
    Data(pool): Data<&SqlitePool>,
    Path(id): Path<String>,
) -> Result<Json<SubmissionResponse>, ApiError> {
    validate_submission_id(&id)?;

    match fetch_status(pool, &id).await? {
        None => return Err(ApiError::NotFound),
        Some(status) if status == "completed" => {
            return Err(ApiError::Conflict(
                "This submission is already completed".to_string(),
            ));
        }
        Some(_) => {}
    }

    sqlx::query("UPDATE submissions SET status = 'completed', updated_at = ? WHERE id = ?")
        .bind(now_timestamp())
        .bind(&id)
        .execute(pool)
        .await?;

    let submission = load_submission(pool, &id).await?;
    Ok(Json(submission))
}

#[handler]
pub async fn delete_submission(
    Data(pool): Data<&SqlitePool>,
    Path(id): Path<String>,
) -> Result<StatusCode, ApiError> {
    validate_submission_id(&id)?;

    // Answers are removed automatically via ON DELETE CASCADE.
    let result = sqlx::query("DELETE FROM submissions WHERE id = ?")
        .bind(&id)
        .execute(pool)
        .await?;

    if result.rows_affected() == 0 {
        return Err(ApiError::NotFound);
    }

    Ok(StatusCode::NO_CONTENT)
}
