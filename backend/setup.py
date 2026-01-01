#!/usr/bin/env python3
"""
Setup script for Document Management System
"""
import os
from pathlib import Path

def create_env_file():
    """Create .env file from config.template if it doesn't exist"""
    env_path = Path(".env")
    template_path = Path("config.template")
    
    if env_path.exists():
        print(".env file already exists. Skipping creation.")
        return
    
    if template_path.exists():
        print("Creating .env file from config.template...")
        with open(template_path, "r") as src:
            with open(env_path, "w") as dst:
                dst.write(src.read())
        print(".env file created successfully!")
    else:
        print("Warning: config.template not found. Please create .env manually.")

def create_directories():
    """Create necessary directories"""
    directories = ["temp", "data", "app/static"]
    for dir_path in directories:
        Path(dir_path).mkdir(parents=True, exist_ok=True)
    print("Directories created successfully!")

if __name__ == "__main__":
    print("Setting up Document Management System...")
    create_directories()
    create_env_file()
    print("\nSetup complete!")
    print("\nNext steps:")
    print("1. Edit .env file with your MinIO configuration")
    print("2. Install dependencies: pip install -r requirements.txt")
    print("3. Run the application: python run.py")

