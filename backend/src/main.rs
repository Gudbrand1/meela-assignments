//! Meela client-intake backend.
//!
//! A small REST JSON API over SQLite for a multi-step intake form that supports partial submission
//! and resume-later. The frontend is a separate app (see `../frontend`) that talks to this API.

mod database;
mod error;
mod models;
mod routes;

use std::env;

use log::info;
use poem::{
    EndpointExt, Route, Server, get, listener::TcpListener, middleware::Cors, post,
};

use crate::routes::{
    complete_submission, create_submission, delete_submission, get_submission, update_submission,
};

/// Address the server binds to.
const BIND_ADDRESS: &str = "0.0.0.0:3005";

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    dotenv::dotenv().ok();
    env_logger::init_from_env(env_logger::Env::new().default_filter_or("info"));

    // DATABASE_URL is required (from the environment or `.env`). There is no default, so a missing
    // value fails fast instead of silently pointing at some unintended database - and it keeps the
    // app consistent with the `make dev-backend` guard, which also refuses to run without `.env`.
    let database_url = env::var("DATABASE_URL")
        .map_err(|_| "DATABASE_URL must be set - copy backend/.env.example to backend/.env")?;

    info!("initialising database pool and running migrations");
    let pool = database::initialize_pool(&database_url).await?;

    let api_routes = Route::new()
        .at("/submissions", post(create_submission))
        .at(
            "/submissions/:id",
            get(get_submission)
                .patch(update_submission)
                .delete(delete_submission),
        )
        .at("/submissions/:id/complete", post(complete_submission));

    let application = Route::new()
        .nest("/api", api_routes)
        // TODO : Permissive Cross-Origin Resource Sharing so the frontend
        // (a separate origin, the Vite dev server) can call the API.
        // If hosted I would restrict the allowed origins.
        .with(Cors::new())
        .data(pool);

    info!("listening on http://{BIND_ADDRESS}");
    Server::new(TcpListener::bind(BIND_ADDRESS))
        .run(application)
        .await?;

    Ok(())
}
