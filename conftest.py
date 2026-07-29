"""Ensures the project root is importable as a package namespace for tests."""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
