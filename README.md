# Database Schema Change Audit Logger

A lightweight, premium full-stack web application designed to help database developers, administrators, and students record database schema changes, track migration script histories, execute scripts in a safe sandbox database, and view comprehensive, searchable audit logs in a clean navy-themed dashboard.

This project is built to look like a professional database security audit tool, but with simple, clean code that is easy to understand and present in academic vivas or interviews.

---

## Key Features

1. **Modern Dark Mode Dashboard**: Responsive sidebar navigation panel with card statistics, real-time activity previews, and an interactive **System Workflow Pipeline** demonstrating the lifecycle of schema alterations.
2. **Schema Change Management**: Comprehensive registry for tracking structural revisions (`CREATE`, `ALTER`, `DROP`) with table name filters, detailed descriptions, and user tracking.
3. **Migration Scripts Register**: Management console for SQL scripts mapped by database versions. Features an interactive SQL code viewer modal with clipboard copy functionality.
4. **SQLite Sandbox Execution Engine**: Allows users to actually *execute* the raw SQL migration scripts in a separate database (`sandbox.db`) dynamically. It automatically catches syntax/runtime SQL errors, reports execution durations, logs failures, and registers successes.
5. **Auto-Logged Schema Tracking**: A smart backend mechanism that automatically infers and creates schema change definitions upon successful executions in the sandbox.
6. **Chronological Audit Logging**: Tracks administrative actions (creation of records, execution results, sandboxed SQL outputs, and database resets) for security compliance.
7. **Sandbox Reset Mechanism**: Triggers a clean database drop of the sandbox database, allowing users to rerun migrations from scratch for demonstrations.

---

## Technology Stack

* **Backend**: Python, Flask, Flask-SQLAlchemy (ORM)
* **Frontend**: HTML5, Vanilla JavaScript (Single Page Application Router, AJAX controllers, Toaster notification system)
* **Styling**: Modern Vanilla CSS3 (Custom Slate variables, flexbox/grid layout, CSS keyframe micro-animations, slide-in overlay modals)
* **Database**: SQLite3 (dual-file architecture: `audit_logger.db` for administrative state, `sandbox.db` for simulated migrations)

---

## Directory Structure

```
Database-Schema-Change-Audit-Logger/
├── app.py                  # Flask Application Entrypoint & API Routers
├── requirements.txt        # Python Packages List
├── backend/
│   ├── __init__.py         # Package specifier
│   ├── models.py           # SQLAlchemy Database Schema Declarations
│   └── services.py         # Sandbox Runner Logic, Reset Scripts & Seed Scripts
├── database/
│   ├── audit_logger.db     # Application state database (Auto-created)
│   └── sandbox.db          # Live sandbox execution database (Auto-created)
├── templates/
│   └── index.html          # Dashboard Shell & Modal Components
└── static/
    ├── css/
    │   └── style.css       # Premium Slate Dark styling sheet
    └── js/
        └── app.js          # SPA routing, REST API controllers & Toast controllers
```

---

## Database Tables

### 1. `schema_changes`
Stores records of logical schema revisions.
* `id` (INTEGER, Primary Key): Auto-incremented ID.
* `change_id` (VARCHAR, Unique): Custom identifier (e.g. `CHG-001`).
* `table_name` (VARCHAR): Target database table.
* `change_type` (VARCHAR): Type of change (`CREATE`, `ALTER`, `DROP`).
* `description` (TEXT): Rationale/details of the change.
* `changed_by` (VARCHAR): User who made the change.
* `timestamp` (DATETIME): Time when logged.

### 2. `migration_scripts`
Stores SQL statements for schema migrations.
* `id` (INTEGER, Primary Key)
* `migration_id` (VARCHAR, Unique): Script identifier (e.g. `MIG-001`).
* `name` (VARCHAR): Name of the migration script.
* `version` (VARCHAR): Version tag (e.g. `1.0.0`).
* `sql_script` (TEXT): Raw SQL scripts.
* `created_by` (VARCHAR): Script author.
* `created_date` (DATETIME): Timestamp.

### 3. `migration_executions`
Logs outcomes of sandbox script runs.
* `id` (INTEGER, Primary Key)
* `migration_id` (VARCHAR): Reference to script.
* `executed_by` (VARCHAR): Running agent.
* `executed_at` (DATETIME): Execution timestamp.
* `status` (VARCHAR): Status (`SUCCESS` or `FAILED`).
* `execution_time_ms` (INTEGER): Run duration in milliseconds.
* `error_message` (TEXT): SQL database errors (if `FAILED`).

### 4. `audit_logs`
Chronological timeline of system events.
* `id` (INTEGER, Primary Key)
* `user` (VARCHAR): Performing operator.
* `action` (VARCHAR): Action type (e.g., `CREATE TABLE`, `MIGRATION EXECUTED`, `RESET SANDBOX`).
* `object_table` (VARCHAR): Target entity.
* `description` (TEXT): Plain english summary.
* `timestamp` (DATETIME): Log time.

---

## API Endpoints

### Dashboard Stats
* **`GET /api/stats`**: Returns card counters, recent schema additions, and recent runs.

### Schema Changes
* **`GET /api/schema-changes`**: List records (Optional parameters: `?search=val&type=val`).
* **`POST /api/schema-changes`**: Insert schema change.
* **`PUT /api/schema-changes/<id>`**: Edit change metadata.
* **`DELETE /api/schema-changes/<id>`**: Delete change metadata.

### Migration Scripts
* **`GET /api/migration-scripts`**: List script details + run status.
* **`POST /api/migration-scripts`**: Add new script.
* **`PUT /api/migration-scripts/<id>`**: Update script (disabled once executed).
* **`DELETE /api/migration-scripts/<id>`**: Remove script (disabled once executed).

### Sandbox Executor
* **`POST /api/migration-scripts/<id>/run`**: Executes SQL on the SQLite sandbox. Registers a `SUCCESS`/`FAILED` entry and auto-generates a schema change list.
* **`GET /api/migration-executions`**: Retrieves execution history.
* **`POST /api/reset-sandbox`**: Drops all tables in `sandbox.db` to rerun scripts.

### Audit Logs
* **`GET /api/audit-logs`**: Fetch logs (Optional filters: `?search=val&action=val`).

---

## How to Run the Project

### Prerequisites
Make sure you have Python 3 installed.

### Setup and Start
1. Open a terminal/command prompt in the project root directory.
2. Initialize the Python virtual environment:
   ```bash
   python -m venv .venv
   ```
3. Activate the environment:
   * **Windows (Command Prompt)**:
     ```cmd
     .venv\Scripts\activate.bat
     ```
   * **Windows (PowerShell)**:
     ```powershell
     .venv\Scripts\Activate.ps1
     ```
   * **macOS / Linux**:
     ```bash
     source .venv/bin/activate
     ```
4. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
5. Run the server:
   ```bash
   python app.py
   ```
6. Open your web browser and navigate to:
   ```
   http://127.0.0.1:5000
   ```

---

## Sample Screenshots & UI Walkthrough

*(The application defaults to dark-slate mode with pre-seeded mock database logs for instant demonstration.)*

1. **Dashboard View**: Shows Total Schema Changes, Migration count, Successful runs, and visual progress arrows explaining the DB pipeline.
2. **Schema Changes Table**: Shows logged changes. You can search or add new changes with the modal form.
3. **Migration Scripts View**: Allows clicking "View Script" to check SQL code blocks, and hitting "Run" to test migrations directly.
4. **Execution Logs**: Displays success status badge pills or captures detailed SQLite syntax errors.
