from datetime import datetime
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

class SchemaChange(db.Model):
    __tablename__ = 'schema_changes'
    
    id = db.Column(db.Integer, primary_key=True)
    change_id = db.Column(db.String(50), unique=True, nullable=False)
    table_name = db.Column(db.String(100), nullable=False)
    change_type = db.Column(db.String(50), nullable=False)  # CREATE, ALTER, DROP
    description = db.Column(db.Text, nullable=True)
    changed_by = db.Column(db.String(100), nullable=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'change_id': self.change_id,
            'table_name': self.table_name,
            'change_type': self.change_type,
            'description': self.description,
            'changed_by': self.changed_by,
            'timestamp': self.timestamp.isoformat() if self.timestamp else None
        }

class MigrationScript(db.Model):
    __tablename__ = 'migration_scripts'
    
    id = db.Column(db.Integer, primary_key=True)
    migration_id = db.Column(db.String(50), unique=True, nullable=False)
    name = db.Column(db.String(150), nullable=False)
    version = db.Column(db.String(50), nullable=False)
    sql_script = db.Column(db.Text, nullable=False)
    created_by = db.Column(db.String(100), nullable=False)
    created_date = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'migration_id': self.migration_id,
            'name': self.name,
            'version': self.version,
            'sql_script': self.sql_script,
            'created_by': self.created_by,
            'created_date': self.created_date.isoformat() if self.created_date else None
        }

class MigrationExecution(db.Model):
    __tablename__ = 'migration_executions'
    
    id = db.Column(db.Integer, primary_key=True)
    migration_id = db.Column(db.String(50), nullable=False)  # References migration_id in MigrationScript
    executed_by = db.Column(db.String(100), nullable=False)
    executed_at = db.Column(db.DateTime, default=datetime.utcnow)
    status = db.Column(db.String(50), nullable=False)  # SUCCESS, FAILED
    execution_time_ms = db.Column(db.Integer, nullable=False)
    error_message = db.Column(db.Text, nullable=True)

    def to_dict(self):
        return {
            'id': self.id,
            'migration_id': self.migration_id,
            'executed_by': self.executed_by,
            'executed_at': self.executed_at.isoformat() if self.executed_at else None,
            'status': self.status,
            'execution_time_ms': self.execution_time_ms,
            'error_message': self.error_message
        }

class AuditLog(db.Model):
    __tablename__ = 'audit_logs'
    
    id = db.Column(db.Integer, primary_key=True)
    user = db.Column(db.String(100), nullable=False)
    action = db.Column(db.String(100), nullable=False)  # CREATE TABLE, ALTER TABLE, DROP TABLE, MIGRATION EXECUTED, etc.
    object_table = db.Column(db.String(100), nullable=True)
    description = db.Column(db.Text, nullable=True)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'user': self.user,
            'action': self.action,
            'object_table': self.object_table,
            'description': self.description,
            'timestamp': self.timestamp.isoformat() if self.timestamp else None
        }
