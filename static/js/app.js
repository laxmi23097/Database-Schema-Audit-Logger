// --- STATE MANAGEMENT & ROUTING ---
let currentView = 'dashboard';
let activeScriptIdForRun = null; // Track which script is currently selected in the View Script modal

document.addEventListener('DOMContentLoaded', () => {
    // Initialize Single Page Application router
    initRouter();
    
    // Initial fetch of data
    refreshAllData();
    
    // Register UI Event Listeners
    registerEventListeners();
});

function initRouter() {
    // Check URL Hash for initial route
    const hash = window.location.hash.replace('#', '');
    if (['dashboard', 'schema-changes', 'migration-scripts', 'execution-history', 'audit-logs'].includes(hash)) {
        switchView(hash);
    } else {
        switchView('dashboard');
    }

    // Listen for hash changes
    window.addEventListener('hashchange', () => {
        const newHash = window.location.hash.replace('#', '');
        if (['dashboard', 'schema-changes', 'migration-scripts', 'execution-history', 'audit-logs'].includes(newHash)) {
            switchView(newHash);
        }
    });
}

function switchView(viewId) {
    currentView = viewId;
    
    // Update active class in sidebar
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
    });
    const activeNav = document.getElementById(`nav-${viewId}`);
    if (activeNav) activeNav.classList.add('active');
    
    // Show active panel
    document.querySelectorAll('.view-panel').forEach(panel => {
        panel.classList.remove('active');
    });
    const activePanel = document.getElementById(`view-${viewId}`);
    if (activePanel) activePanel.classList.add('active');
    
    // Fetch specific data for the current view
    fetchDataForView(viewId);
}

function fetchDataForView(viewId) {
    switch (viewId) {
        case 'dashboard':
            fetchStats();
            break;
        case 'schema-changes':
            fetchSchemaChanges();
            break;
        case 'migration-scripts':
            fetchMigrationScripts();
            break;
        case 'execution-history':
            fetchExecutionHistory();
            break;
        case 'audit-logs':
            fetchAuditLogs();
            break;
    }
}

function refreshAllData() {
    fetchStats();
    if (currentView !== 'dashboard') {
        fetchDataForView(currentView);
    }
}


// --- API AJAX CONTROLLERS ---

// 1. Dashboard Stats
function fetchStats() {
    fetch('/api/stats')
        .then(res => res.json())
        .then(data => {
            if (data.error) {
                showToast('Error', data.error, 'error');
                return;
            }
            // Update counts
            document.getElementById('stat-schema-changes').innerText = data.total_changes;
            document.getElementById('stat-migration-scripts').innerText = data.total_scripts;
            document.getElementById('stat-success-migrations').innerText = data.success_migrations;
            document.getElementById('stat-failed-migrations').innerText = data.failed_migrations;
            
            // Populate recent tables
            renderRecentSchema(data.recent_changes);
            renderRecentExecutions(data.recent_executions);
        })
        .catch(err => {
            console.error('Error fetching stats:', err);
            showToast('Connection Error', 'Failed to connect to the backend server.', 'error');
        });
}

// 2. Schema Changes
function fetchSchemaChanges() {
    const searchVal = document.getElementById('search-schema').value;
    const typeVal = document.getElementById('filter-schema-type').value;
    
    fetch(`/api/schema-changes?search=${encodeURIComponent(searchVal)}&type=${encodeURIComponent(typeVal)}`)
        .then(res => res.json())
        .then(data => {
            const tbody = document.getElementById('schema-table-body');
            tbody.innerHTML = '';
            
            if (data.length === 0) {
                tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No schema changes found.</td></tr>';
                return;
            }
            
            data.forEach(item => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td class="code-font">${escapeHtml(item.change_id)}</td>
                    <td><strong>${escapeHtml(item.table_name)}</strong></td>
                    <td>
                        <span class="badge badge-type badge-type-${item.change_type.toLowerCase()}">
                            ${escapeHtml(item.change_type)}
                        </span>
                    </td>
                    <td>${escapeHtml(item.description)}</td>
                    <td><span class="text-muted">@</span>${escapeHtml(item.changed_by)}</td>
                    <td>${formatDate(item.timestamp)}</td>
                    <td>
                        <div class="script-actions">
                            <button class="btn btn-sm btn-secondary" onclick="editSchemaChange(${item.id})">✏️ Edit</button>
                            <button class="btn btn-sm btn-danger" onclick="deleteSchemaChange(${item.id})">🗑️ Delete</button>
                        </div>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        });
}

// 3. Migration Scripts
function fetchMigrationScripts() {
    const searchVal = document.getElementById('search-migrations').value;
    
    fetch(`/api/migration-scripts?search=${encodeURIComponent(searchVal)}`)
        .then(res => res.json())
        .then(data => {
            const container = document.getElementById('scripts-container');
            container.innerHTML = '';
            
            if (data.length === 0) {
                container.innerHTML = '<div class="text-muted text-center" style="grid-column: 1/-1; padding: 40px;">No migration scripts found.</div>';
                return;
            }
            
            data.forEach(item => {
                const card = document.createElement('div');
                card.className = 'script-card';
                card.innerHTML = `
                    <div class="script-card-header">
                        <span class="code-font" style="font-weight: 600;">${escapeHtml(item.migration_id)}</span>
                        <span class="script-version">v${escapeHtml(item.version)}</span>
                    </div>
                    <div class="script-title">${escapeHtml(item.name)}</div>
                    <div class="script-desc">${escapeHtml(item.sql_script.substring(0, 100))}${item.sql_script.length > 100 ? '...' : ''}</div>
                    <div class="script-meta">
                        <span>By: <strong>${escapeHtml(item.created_by)}</strong></span>
                        <span>${formatDate(item.created_date)}</span>
                    </div>
                    <div class="script-actions" style="margin-top: auto;">
                        <button class="btn btn-secondary" onclick="viewScript(${item.id})">🔍 View Script</button>
                        ${item.has_run 
                            ? `<span class="status-pill"><span class="badge-dot" style="animation:none;"></span> Success</span>` 
                            : `<button class="btn btn-primary btn-run-direct" onclick="runMigrationDirect(${item.id})">▶ Run</button>`
                        }
                    </div>
                `;
                container.appendChild(card);
            });
        });
}

// 4. Execution History
function fetchExecutionHistory() {
    const statusVal = document.getElementById('filter-exec-status').value;
    
    fetch(`/api/migration-executions?status=${encodeURIComponent(statusVal)}`)
        .then(res => res.json())
        .then(data => {
            const tbody = document.getElementById('exec-table-body');
            tbody.innerHTML = '';
            
            if (data.length === 0) {
                tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No execution history found.</td></tr>';
                return;
            }
            
            data.forEach(item => {
                const tr = document.createElement('tr');
                const badgeClass = item.status === 'SUCCESS' ? 'badge-success' : 'badge-danger';
                tr.innerHTML = `
                    <td><strong>${escapeHtml(item.migration_name)}</strong> <span class="code-font text-muted" style="font-size:0.8rem;">(${escapeHtml(item.migration_id)})</span></td>
                    <td class="code-font">${escapeHtml(item.version)}</td>
                    <td><span class="text-muted">@</span>${escapeHtml(item.executed_by)}</td>
                    <td>${formatDate(item.executed_at)}</td>
                    <td><span class="badge ${badgeClass}">${escapeHtml(item.status)}</span></td>
                    <td><code class="code-font">${item.execution_time_ms}ms</code></td>
                    <td><span class="text-muted font-size-xs" title="${escapeHtml(item.error_message || '')}">${item.error_message ? escapeHtml(item.error_message.substring(0, 50)) + (item.error_message.length > 50 ? '...' : '') : '-'}</span></td>
                `;
                tbody.appendChild(tr);
            });
        });
}

// 5. Audit Logs
function fetchAuditLogs() {
    const searchVal = document.getElementById('search-audit').value;
    const actionVal = document.getElementById('filter-audit-action').value;
    
    fetch(`/api/audit-logs?search=${encodeURIComponent(searchVal)}&action=${encodeURIComponent(actionVal)}`)
        .then(res => res.json())
        .then(data => {
            const tbody = document.getElementById('audit-table-body');
            tbody.innerHTML = '';
            
            if (data.length === 0) {
                tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">No audit logs found.</td></tr>';
                return;
            }
            
            data.forEach(item => {
                const tr = document.createElement('tr');
                let badgeClass = 'badge-type';
                if (item.action.includes('CREATE')) badgeClass = 'badge-success';
                else if (item.action.includes('ALTER')) badgeClass = 'badge-type-alter';
                else if (item.action.includes('DROP')) badgeClass = 'badge-danger';
                else if (item.action.includes('MIGRATION')) badgeClass = 'badge-warning';
                
                tr.innerHTML = `
                    <td><strong><span class="text-muted">@</span>${escapeHtml(item.user)}</strong></td>
                    <td><span class="badge ${badgeClass}">${escapeHtml(item.action)}</span></td>
                    <td class="code-font">${escapeHtml(item.object_table || '-')}</td>
                    <td>${escapeHtml(item.description)}</td>
                    <td>${formatDate(item.timestamp)}</td>
                `;
                tbody.appendChild(tr);
            });
        });
}


// --- RENDERING HELPERS FOR DASHBOARD ---
function renderRecentSchema(changes) {
    const tbody = document.getElementById('recent-schema-table');
    tbody.innerHTML = '';
    if (!changes || changes.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">No changes recorded.</td></tr>';
        return;
    }
    
    changes.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td class="code-font">${escapeHtml(item.change_id)}</td>
            <td><strong>${escapeHtml(item.table_name)}</strong></td>
            <td><span class="badge badge-type badge-type-${item.change_type.toLowerCase()}" style="font-size:0.65rem; padding: 2px 4px;">${escapeHtml(item.change_type)}</span></td>
            <td><span class="text-muted">@</span>${escapeHtml(item.changed_by)}</td>
        `;
        tbody.appendChild(tr);
    });
}

function renderRecentExecutions(executions) {
    const tbody = document.getElementById('recent-executions-table');
    tbody.innerHTML = '';
    if (!executions || executions.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">No runs recorded.</td></tr>';
        return;
    }
    
    executions.forEach(item => {
        const tr = document.createElement('tr');
        const badgeClass = item.status === 'SUCCESS' ? 'badge-success' : 'badge-danger';
        tr.innerHTML = `
            <td class="code-font" title="${escapeHtml(item.migration_name)}">${escapeHtml(item.migration_id)}</td>
            <td><span class="badge ${badgeClass}" style="font-size:0.65rem; padding: 2px 4px;">${escapeHtml(item.status)}</span></td>
            <td>${formatDate(item.executed_at)}</td>
            <td><code class="code-font">${item.execution_time_ms}ms</code></td>
        `;
        tbody.appendChild(tr);
    });
}


// --- FORM SUBMISSIONS & CRUD OPERATIONS ---

function registerEventListeners() {
    // 1. Reset Sandbox Database
    document.getElementById('btn-reset-sandbox').addEventListener('click', () => {
        if (confirm('Are you sure you want to reset the SQLite sandbox database? This will drop all custom tables in sandbox.')) {
            fetch('/api/reset-sandbox', { method: 'POST' })
                .then(res => res.json())
                .then(data => {
                    if (data.error) {
                        showToast('Reset Failed', data.error, 'error');
                    } else {
                        showToast('Database Reset', data.message, 'success');
                        refreshAllData();
                    }
                })
                .catch(err => showToast('Error', 'Connection issue resetting sandbox.', 'error'));
        }
    });

    // 2. Schema Change Modal triggers
    document.getElementById('btn-add-schema').addEventListener('click', () => {
        document.getElementById('form-schema').reset();
        document.getElementById('schema-id-input').value = '';
        document.getElementById('schema-modal-title').innerText = 'Add Schema Change Record';
        // Auto-fill standard change ID template based on count or generate random
        document.getElementById('schema-change-id').value = 'CHG-' + Math.floor(100 + Math.random() * 900);
        document.getElementById('schema-change-id').disabled = false;
        openModal('modal-schema');
    });

    document.getElementById('form-schema').addEventListener('submit', (e) => {
        e.preventDefault();
        const pkId = document.getElementById('schema-id-input').value;
        const changeId = document.getElementById('schema-change-id').value;
        const tableName = document.getElementById('schema-table-name').value;
        const changeType = document.getElementById('schema-change-type').value;
        const description = document.getElementById('schema-description').value;
        const changedBy = document.getElementById('schema-changed-by').value;
        
        const payload = { change_id: changeId, table_name: tableName, change_type: changeType, description, changed_by: changedBy };
        
        const url = pkId ? `/api/schema-changes/${pkId}` : '/api/schema-changes';
        const method = pkId ? 'PUT' : 'POST';
        
        fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        })
        .then(res => res.json())
        .then(data => {
            if (data.error) {
                showToast('Save Failed', data.error, 'error');
            } else {
                showToast('Record Saved', pkId ? 'Schema change record updated successfully.' : 'New schema change record added.', 'success');
                closeModal('modal-schema');
                fetchSchemaChanges();
                fetchStats();
            }
        })
        .catch(err => showToast('Error', 'Connection failed.', 'error'));
    });

    // 3. Migration Modal triggers
    document.getElementById('btn-add-migration').addEventListener('click', () => {
        document.getElementById('form-migration').reset();
        document.getElementById('migration-pk-input').value = '';
        document.getElementById('migration-modal-title').innerText = 'Add Migration Script';
        document.getElementById('mig-id').value = 'MIG-' + Math.floor(100 + Math.random() * 900);
        document.getElementById('mig-id').disabled = false;
        openModal('modal-migration');
    });

    document.getElementById('form-migration').addEventListener('submit', (e) => {
        e.preventDefault();
        const pkId = document.getElementById('migration-pk-input').value;
        const migId = document.getElementById('mig-id').value;
        const name = document.getElementById('mig-name').value;
        const version = document.getElementById('mig-version').value;
        const sqlScript = document.getElementById('mig-sql').value;
        const createdBy = document.getElementById('mig-created-by').value;
        
        const payload = { migration_id: migId, name, version, sql_script: sqlScript, created_by: createdBy };
        const url = pkId ? `/api/migration-scripts/${pkId}` : '/api/migration-scripts';
        const method = pkId ? 'PUT' : 'POST';
        
        fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        })
        .then(res => res.json())
        .then(data => {
            if (data.error) {
                showToast('Save Failed', data.error, 'error');
            } else {
                showToast('Script Saved', pkId ? 'Migration script updated successfully.' : 'New migration script added.', 'success');
                closeModal('modal-migration');
                fetchMigrationScripts();
                fetchStats();
            }
        })
        .catch(err => showToast('Error', 'Connection failed.', 'error'));
    });

    // 4. View Code Modal elements
    document.getElementById('btn-copy-sql').addEventListener('click', () => {
        const codeText = document.getElementById('view-script-code').innerText;
        navigator.clipboard.writeText(codeText)
            .then(() => showToast('Copied', 'SQL script copied to clipboard.', 'info'))
            .catch(err => showToast('Copy Failed', 'Failed to copy script.', 'error'));
    });

    document.getElementById('btn-run-migration-action').addEventListener('click', () => {
        if (activeScriptIdForRun) {
            closeModal('modal-view-script');
            executeMigrationInSandbox(activeScriptIdForRun);
        }
    });

    // 5. Search Filters Live updates
    document.getElementById('search-schema').addEventListener('input', debounce(fetchSchemaChanges, 300));
    document.getElementById('filter-schema-type').addEventListener('change', fetchSchemaChanges);
    
    document.getElementById('search-migrations').addEventListener('input', debounce(fetchMigrationScripts, 300));
    
    document.getElementById('filter-exec-status').addEventListener('change', fetchExecutionHistory);
    
    document.getElementById('search-audit').addEventListener('input', debounce(fetchAuditLogs, 300));
    document.getElementById('filter-audit-action').addEventListener('change', fetchAuditLogs);
}


// --- RECORD INTERACTIONS ---

// Delete Schema change metadata
window.deleteSchemaChange = function(id) {
    if (confirm('Are you sure you want to delete this schema change record metadata? (This will not rollback any database tables)')) {
        fetch(`/api/schema-changes/${id}`, { method: 'DELETE' })
            .then(res => res.json())
            .then(data => {
                if (data.error) {
                    showToast('Delete Failed', data.error, 'error');
                } else {
                    showToast('Record Deleted', data.message, 'success');
                    fetchSchemaChanges();
                    fetchStats();
                }
            });
    }
};

// Edit Schema change metadata
window.editSchemaChange = function(id) {
    fetch('/api/schema-changes')
        .then(res => res.json())
        .then(data => {
            const record = data.find(r => r.id === id);
            if (record) {
                document.getElementById('schema-id-input').value = record.id;
                document.getElementById('schema-change-id').value = record.change_id;
                document.getElementById('schema-change-id').disabled = true; // unique immutable key
                document.getElementById('schema-table-name').value = record.table_name;
                document.getElementById('schema-change-type').value = record.change_type;
                document.getElementById('schema-description').value = record.description;
                document.getElementById('schema-changed-by').value = record.changed_by;
                
                document.getElementById('schema-modal-title').innerText = 'Edit Schema Change Record';
                openModal('modal-schema');
            }
        });
};

// View Script Code Details Modal
window.viewScript = function(id) {
    fetch('/api/migration-scripts')
        .then(res => res.json())
        .then(data => {
            const script = data.find(s => s.id === id);
            if (script) {
                activeScriptIdForRun = id;
                document.getElementById('view-script-title').innerText = script.name;
                document.getElementById('view-script-id').innerText = script.migration_id;
                document.getElementById('view-script-ver').innerText = `v${script.version}`;
                document.getElementById('view-script-author').innerText = script.created_by;
                document.getElementById('view-script-code').innerText = script.sql_script;
                
                // Hide run button if it has already completed successfully
                const runActionBtn = document.getElementById('btn-run-migration-action');
                if (script.has_run) {
                    runActionBtn.style.display = 'none';
                } else {
                    runActionBtn.style.display = 'inline-flex';
                }
                
                openModal('modal-view-script');
            }
        });
};

// Trigger sandbox execution from script list directly
window.runMigrationDirect = function(id) {
    executeMigrationInSandbox(id);
};

// Run Migration Execution Sandbox logic
function executeMigrationInSandbox(id) {
    showToast('Executing', 'Running migration script in sandbox SQLite database...', 'info');
    
    fetch(`/api/migration-scripts/${id}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: 'admin' }) // Pass current session user
    })
    .then(res => res.json())
    .then(data => {
        if (data.error) {
            showToast('Execution Error', data.error, 'error');
        } else if (data.status === 'SUCCESS') {
            showToast('Migration Success', `Applied script successfully in ${data.execution_time_ms}ms!`, 'success');
        } else {
            showToast('Execution Failed', `Syntax/Runtime Error: ${data.error_message}`, 'error');
        }
        refreshAllData();
    })
    .catch(err => {
        showToast('Error', 'Connection failed during sandbox execution.', 'error');
    });
}


// --- TOAST NOTIFICATIONS SYSTEM ---
function showToast(title, message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    // Choose emoji for toast
    let emoji = 'ℹ️';
    if (type === 'success') emoji = '✅';
    else if (type === 'error') emoji = '❌';
    else if (type === 'warning') emoji = '⚠️';
    
    toast.innerHTML = `
        <div class="toast-content">
            <div class="toast-title">${emoji} ${escapeHtml(title)}</div>
            <div class="toast-message">${escapeHtml(message)}</div>
        </div>
        <button class="toast-close" onclick="this.parentElement.remove()">✕</button>
    `;
    
    container.appendChild(toast);
    
    // Trigger transition
    setTimeout(() => {
        toast.classList.add('show');
    }, 50);
    
    // Auto-remove toast after 4s
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}


// --- MODAL UTILITIES ---
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('active');
    }
}

window.closeModal = function(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
    }
};


// --- UTILITY HELPERS ---
function escapeHtml(str) {
    if (!str) return '';
    return str.toString()
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function formatDate(dateStr) {
    if (!dateStr) return '-';
    try {
        const d = new Date(dateStr);
        // Format as YYYY-MM-DD HH:MM
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const hours = String(d.getHours()).padStart(2, '0');
        const minutes = String(d.getMinutes()).padStart(2, '0');
        return `${year}-${month}-${day} ${hours}:${minutes}`;
    } catch (e) {
        return dateStr;
    }
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}
