# Build context is the repo root (see render.yaml `dockerContext: .`), so this
# image can reach scripts/, analysis/, and the root requirements.txt to run
# the data + ML pipeline, not just the backend/ directory.
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt ./requirements.txt
COPY backend/requirements.txt ./backend-requirements.txt
RUN pip install --no-cache-dir -r requirements.txt -r backend-requirements.txt

COPY . .

# data/ and models/ are gitignored (synthetic, regenerated deterministically
# from a fixed seed), so bake them into the image at build time.
RUN python scripts/generate_data.py && \
    python analysis/cascade_analyzer.py && \
    python scripts/precompute_dashboard_data.py

ENV DATA_DIR=/app/data/dashboard
WORKDIR /app/backend

EXPOSE 8000

# Render injects $PORT; fall back to 8000 for local `docker run`.
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]
