//! API error type.
//!
//! Every handler returns `Result<_, ApiError>`. `ApiError` maps each failure mode to the correct
//! HTTP status and a stable JSON body of the shape:
//!
//! ```json
//! { "error": { "code": "not_found", "message": "Submission not found" } }
//! ```
//!
//! Internal/database errors are logged server-side and surfaced as a generic 500 so that we never
//! leak implementation details or any personal data to the client.
//!
//! Why this replaces the template's `Error` enum: the scaffold had a single `Error` type whose
//! variants (`Io`, `Sqlx`, `Var`, `Dotenv`, `QueryFailed`) all returned 500 and used
//! `#[error(transparent)]`, which forwards the underlying driver/IO message straight to the client.
//! That is wrong on two counts. First, handlers need the correct status per case - 400 for a bad
//! request, 404 for an unknown id, 409 for editing a completed submission - not a blanket 500.
//! Second, forwarding raw internal errors leaks implementation detail, and potentially personal
//! data, which matters all the more for GDPR-sensitive answers. Startup/config failures (env vars,
//! `.env`, binding the port) are not request errors, so they stay in `main` (returned as
//! `Box<dyn Error>`); `ApiError` models only client-facing outcomes and keeps the stable JSON
//! contract shown above.

use poem::{Response, error::ResponseError, http::StatusCode};
use serde_json::json;

#[derive(Debug, thiserror::Error)]
pub enum ApiError {
    #[error("Submission not found")]
    NotFound,

    #[error("{0}")]
    BadRequest(String),

    #[error("{0}")]
    Conflict(String),

    #[error("Internal server error")]
    Internal,
}

impl ApiError {
    /// Stable machine-readable code sent in the JSON body alongside the human-readable message.
    fn code(&self) -> &'static str {
        match self {
            ApiError::NotFound => "not_found",
            ApiError::BadRequest(_) => "bad_request",
            ApiError::Conflict(_) => "conflict",
            ApiError::Internal => "internal_error",
        }
    }
}

impl ResponseError for ApiError {
    fn status(&self) -> StatusCode {
        match self {
            ApiError::NotFound => StatusCode::NOT_FOUND,
            ApiError::BadRequest(_) => StatusCode::BAD_REQUEST,
            ApiError::Conflict(_) => StatusCode::CONFLICT,
            ApiError::Internal => StatusCode::INTERNAL_SERVER_ERROR,
        }
    }

    fn as_response(&self) -> Response {
        let body = json!({
            "error": {
                "code": self.code(),
                "message": self.to_string(),
            }
        });
        Response::builder()
            .status(self.status())
            .content_type("application/json")
            .body(body.to_string())
    }
}

/// Database errors are never shown to the client. We log the real error server-side (it contains no
/// user answer content, only SQL/driver detail) and return a generic 500.
impl From<sqlx::Error> for ApiError {
    fn from(error: sqlx::Error) -> Self {
        log::error!("database error: {error}");
        ApiError::Internal
    }
}
