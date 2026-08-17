import os
import sqlite3
import time
from datetime import datetime, timedelta
from backend.models import db, SchemaChange, MigrationScript, MigrationExecution, AuditLog

def get_db_paths(app):
    # Retrieve databases path from Flask config or use default
    db_uri = app.config.get('SQLALCHEMY_DATABASE_URI', 'sqlite:///database/audit_logger.db')
    # SQLALCHEMY_DATABASE_URI usually looks like sqlite:///c:\...\database\audit_logger.db
    # We want to extract the directory and set sandbox.db there
    db_file = db_uri.replace('sqlite:///', '')
    db_dir = os.path.dirname(os.path.abspath(db_file))
    
    if not os.path.exists(db_dir):
        os.makedirs(db_dir)
        
    sandbox_path = os.path.join(db_dir, 'sandbox.db')
    return db_file, sandbox_path

def run_sandbox_sql(app, sql_script):
    _, sandbox_path = get_db_paths(app)
    
    conn = None
    start_time = time.time()
    try:
        conn = sqlite3.connect(sandbox_path)
        cursor = conn.cursor()
        # Enable foreign key support
        cursor.execute("PRAGMA foreign_keys = ON;")
        
        # Execute script (can contain multiple statements)
        cursor.executescript(sql_script)
        conn.commit()
        
        elapsed_time_ms = int((time.time() - start_time) * 1000)
        return "SUCCESS", elapsed_time_ms, None
    except Exception as e:
        if conn:
            conn.rollback()
        elapsed_time_ms = int((time.time() - start_time) * 1000)
        return "FAILED", elapsed_time_ms, str(e)
    finally:
        if conn:
            conn.close()

def reset_sandbox_db(app):
    _, sandbox_path = get_db_paths(app)
    if os.path.exists(sandbox_path):
        try:
            os.remove(sandbox_path)
            return True, "Sandbox database reset successfully."
        except Exception as e:
            return False, f"Failed to reset sandbox database: {str(e)}"
    return True, "Sandbox database was already clean."

def seed_db(app):
    # Ensure tables are created
    db.create_all()
    
    # Check if there is already data
    if MigrationScript.query.first() is not None:
        return
    
    # Base timestamps relative to now
    now = datetime.utcnow()
    two_days_ago = now - timedelta(days=2)
    one_day_ago = now - timedelta(days=1)
    twelve_hours_ago = now - timedelta(hours=12)
    
    # 1. Seed Migration Scripts
    mig1 = MigrationScript(
        migration_id="MIG-001",
        name="Create users table",
        version="1.0.0",
        sql_script="""CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    email TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);""",
        created_by="admin",
        created_date=two_days_ago
    )
    
    mig2 = MigrationScript(
        migration_id="MIG-002",
        name="Add status to users table",
        version="1.1.0",
        sql_script="""ALTER TABLE users ADD COLUMN status TEXT DEFAULT 'active';""",
        created_by="admin",
        created_date=one_day_ago
    )
    
    mig3 = MigrationScript(
        migration_id="MIG-003",
        name="Create products table",
        version="2.0.0",
        sql_script="""CREATE TABLE products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    price REAL NOT NULL,
    stock INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);""",
        created_by="system",
        created_date=twelve_hours_ago
    )
    
    mig4 = MigrationScript(
        migration_id="MIG-004",
        name="Add category to products table",
        version="2.1.0",
        sql_script="""ALTER TABLE products ADD COLUMN category TEXT DEFAULT 'General';""",
        created_by="developer",
        created_date=now - timedelta(hours=2)
    )

    db.session.add_all([mig1, mig2, mig3, mig4])
    
    # 2. Seed Schema Changes
    sc1 = SchemaChange(
        change_id="CHG-001",
        table_name="users",
        change_type="CREATE",
        description="Created users table to store customer accounts and login hashes",
        changed_by="admin",
        timestamp=two_days_ago
    )
    
    sc2 = SchemaChange(
        change_id="CHG-002",
        table_name="users",
        change_type="ALTER",
        description="Added status column for user suspension/activation tracking",
        changed_by="admin",
        timestamp=one_day_ago
    )
    
    sc3 = SchemaChange(
        change_id="CHG-003",
        table_name="products",
        change_type="CREATE",
        description="Created products table to store inventory list",
        changed_by="system",
        timestamp=twelve_hours_ago
    )
    
    db.session.add_all([sc1, sc2, sc3])
    
    # 3. Seed Migration Executions
    me1 = MigrationExecution(
        migration_id="MIG-001",
        executed_by="admin",
        executed_at=two_days_ago,
        status="SUCCESS",
        execution_time_ms=14,
        error_message=None
    )
    
    me2 = MigrationExecution(
        migration_id="MIG-002",
        executed_by="admin",
        executed_at=one_day_ago,
        status="SUCCESS",
        execution_time_ms=8,
        error_message=None
    )
    
    me3 = MigrationExecution(
        migration_id="MIG-003",
        executed_by="system",
        executed_at=twelve_hours_ago,
        status="SUCCESS",
        execution_time_ms=11,
        error_message=None
    )
    
    # MIG-004 is left as PENDING (no execution record yet)
    
    db.session.add_all([me1, me2, me3])
    
    # 4. Seed Audit Logs
    al1 = AuditLog(
        user="admin",
        action="CREATE TABLE",
        object_table="users",
        description="Created schema change definition (CHG-001)",
        timestamp=two_days_ago
    )
    
    al2 = AuditLog(
        user="admin",
        action="MIGRATION EXECUTED",
        object_table="users",
        description="Executed migration MIG-001 (v1.0.0) successfully in sandbox.",
        timestamp=two_days_ago
    )
    
    al3 = AuditLog(
        user="admin",
        action="ALTER TABLE",
        object_table="users",
        description="Created schema change definition (CHG-002)",
        timestamp=one_day_ago
    )
    
    al4 = AuditLog(
        user="admin",
        action="MIGRATION EXECUTED",
        object_table="users",
        description="Executed migration MIG-002 (v1.1.0) successfully in sandbox.",
        timestamp=one_day_ago
    )
    
    al5 = AuditLog(
        user="system",
        action="CREATE TABLE",
        object_table="products",
        description="Created schema change definition (CHG-003)",
        timestamp=twelve_hours_ago
    )
    
    al6 = AuditLog(
        user="system",
        action="MIGRATION EXECUTED",
        object_table="products",
        description="Executed migration MIG-003 (v2.0.0) successfully in sandbox.",
        timestamp=twelve_hours_ago
    )
    
    db.session.add_all([al1, al2, al3, al4, al5, al6])
    
    db.session.commit()
    
    # Sync Sandbox DB to match the successful historical migrations!
    _, sandbox_path = get_db_paths(app)
    # If the sandbox file doesn't exist, create it and run the SQL for the completed migrations
    try:
        conn = sqlite3.connect(sandbox_path)
        cursor = conn.cursor()
        cursor.execute("PRAGMA foreign_keys = ON;")
        cursor.executescript(mig1.sql_script)
        cursor.executescript(mig2.sql_script)
        cursor.executescript(mig3.sql_script)
        conn.commit()
    except Exception as e:
        print(f"Error seeding sandbox database: {e}")
    finally:
        if 'conn' in locals() and conn:
            conn.close()
