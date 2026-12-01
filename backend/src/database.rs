//! Database pool setup and migrations.

use std::str::FromStr;

use sqlx::SqlitePool;
use sqlx::sqlite::{SqliteConnectOptions, SqlitePoolOptions};

use crate::error::ApiError;

/// Create the connection pool and run pending migrations.
///
/// The SQLite file is created automatically if it does not exist, and foreign keys are enabled so
/// that `ON DELETE CASCADE` works for the erasure endpoint. Migrations are embedded in the binary
/// (`sqlx::migrate!`) and run on startup, so a reviewer only needs `cargo run` (or `make
/// dev-backend`) - no `sqlx-cli`.
pub async fn initialize_pool(database_url: &str) -> Result<SqlitePool, ApiError> {
    let connect_options = SqliteConnectOptions::from_str(database_url)
        .map_err(|error| {
            log::error!("invalid DATABASE_URL: {error}");
            ApiError::Internal
        })?
        .create_if_missing(true)
        .foreign_keys(true);

    let pool = SqlitePoolOptions::new()
        .max_connections(5)
        .connect_with(connect_options)
        .await?;

    sqlx::migrate!("./migrations")
        .run(&pool)
        .await
        .map_err(|error| {
            log::error!("database migration failed: {error}");
            ApiError::Internal
        })?;

    Ok(pool)
}
