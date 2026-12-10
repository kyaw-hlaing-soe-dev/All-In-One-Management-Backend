# Local containers and release builds

Run `docker compose up --build` to start the API and PostgreSQL. The API listens on port 3000 by default. PostgreSQL persists data in the shop-data volume. The release workflow builds a Docker image and attaches its archive to the workflow run.
