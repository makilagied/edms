"""
Database migration script to add enhanced fields for document processing
Run this after updating the models to add new fields to existing database
"""
import sqlite3
from pathlib import Path

def migrate_database(db_path: str = "edms.db"):
    """Add new columns to documents table if they don't exist"""
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # Get existing columns
    cursor.execute("PRAGMA table_info(documents)")
    existing_columns = [col[1] for col in cursor.fetchall()]
    
    # Add new columns if they don't exist
    new_columns = [
        ("searchable_text", "TEXT"),
        ("word_count", "INTEGER"),
        ("character_count", "INTEGER"),
        ("processing_status", "VARCHAR(50) DEFAULT 'pending'"),
        ("processing_error", "TEXT"),
        ("processed_at", "DATETIME"),
    ]
    
    for column_name, column_type in new_columns:
        if column_name not in existing_columns:
            try:
                cursor.execute(f"ALTER TABLE documents ADD COLUMN {column_name} {column_type}")
                print(f"Added column: {column_name}")
            except sqlite3.OperationalError as e:
                print(f"Error adding column {column_name}: {e}")
    
    # Update existing records
    cursor.execute("""
        UPDATE documents 
        SET processing_status = CASE 
            WHEN processed = 1 THEN 'completed'
            ELSE 'pending'
        END
        WHERE processing_status IS NULL
    """)
    
    # Create indexes for better search performance
    indexes = [
        "CREATE INDEX IF NOT EXISTS idx_documents_searchable_text ON documents(searchable_text)",
        "CREATE INDEX IF NOT EXISTS idx_documents_processing_status ON documents(processing_status)",
        "CREATE INDEX IF NOT EXISTS idx_documents_tags ON documents(tags)",
        "CREATE INDEX IF NOT EXISTS idx_documents_content_type ON documents(content_type)",
    ]
    
    for index_sql in indexes:
        try:
            cursor.execute(index_sql)
            print(f"Created index: {index_sql.split()[-1]}")
        except sqlite3.OperationalError as e:
            print(f"Error creating index: {e}")
    
    conn.commit()
    conn.close()
    print("Migration completed successfully!")

if __name__ == "__main__":
    migrate_database()

