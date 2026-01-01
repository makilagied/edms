#!/usr/bin/env python3
"""
Simple script to run the Document Management System
"""
import sys
import os
from pathlib import Path

# Add backend directory to Python path
backend_dir = Path(__file__).parent
sys.path.insert(0, str(backend_dir))

import uvicorn
from app.config import settings

if __name__ == "__main__":
    print(f"Starting Document Management System...")
    print(f"Server will be available at http://{settings.host}:{settings.port}")
    print(f"API documentation at http://{settings.host}:{settings.port}/docs")
    print(f"Web interface at http://{settings.host}:{settings.port}/")
    uvicorn.run(
        "app.main:app",
        host=settings.host,
        port=settings.port,
        reload=True,
        reload_dirs=[str(backend_dir)]
    )

