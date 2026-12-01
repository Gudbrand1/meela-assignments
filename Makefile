.PHONY: install dev-backend dev-frontend build format

# Install frontend dependencies.
install:
	cd frontend && npm install

# Run the backend API (http://localhost:3005). Requires backend/.env (copy it from the example).
# The check uses make's own $(wildcard) + $(error), so it aborts reliably regardless of the shell.
dev-backend:
ifeq (,$(wildcard backend/.env))
	$(error backend/.env not found. Copy backend/.env.example to backend/.env first, then re-run)
else
	cd backend && cargo run
endif

# Run the frontend dev server (http://localhost:5173, proxies /api to the backend).
dev-frontend:
	cd frontend && npm run dev

# Build the frontend into a static bundle (frontend/dist).
build:
	cd frontend && npm run build

# Format the frontend with Prettier.
format:
	cd frontend && npm run format
