"""Ensures the project root and backend/ are importable for tests.

backend/main.py uses flat imports (e.g. `from websocket_stream import ...`)
matching how uvicorn runs it in production (cwd=backend/), so tests need
backend/ on sys.path too, not just the repo root.
"""
import os
import sys

ROOT_DIR = os.path.dirname(__file__)
sys.path.insert(0, ROOT_DIR)
sys.path.insert(0, os.path.join(ROOT_DIR, "backend"))
