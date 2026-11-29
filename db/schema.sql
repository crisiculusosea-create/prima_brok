-- PRIMA Multi-Service Brokerage Management System
-- Relational Database Schema (Cloudflare D1 / SQLite & PostgreSQL compatible)

CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY,
  company_name TEXT NOT NULL,
  contact_person TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  tin TEXT DEFAULT '',
  entity_type TEXT DEFAULT 'Corporation',
  remarks TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT DEFAULT '',
  role TEXT NOT NULL CHECK (role IN ('client', 'employee', 'admin')),
  title TEXT NOT NULL,
  client_id TEXT REFERENCES clients(id) ON DELETE SET NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS services (
  code TEXT PRIMARY KEY CHECK (code IN ('Customs Brokerage', 'Logistics and Trucking', 'Tariff Classification', 'Importer Accreditation')),
  prefix TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  allowed_extensions TEXT NOT NULL DEFAULT 'pdf,png,jpg,jpeg,tif,tiff,xls,xlsx,doc,docx',
  max_file_size_mb INTEGER NOT NULL DEFAULT 25
);

CREATE TABLE IF NOT EXISTS service_doc_requirements (
  id TEXT PRIMARY KEY,
  service_code TEXT NOT NULL REFERENCES services(code) ON DELETE CASCADE,
  doc_type TEXT NOT NULL,
  required INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE(service_code, doc_type)
);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
  service TEXT NOT NULL REFERENCES services(code),
  type TEXT NOT NULL,
  desc TEXT NOT NULL,
  ref TEXT NOT NULL,
  staff TEXT NOT NULL,
  created TEXT NOT NULL,
  updated TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN (
    'Request Submitted',
    'Document Collection',
    'For Client Compliance',
    'For Employee Review',
    'Processing',
    'Completed',
    'Cancelled'
  )),
  status_entered_at TEXT NOT NULL,
  waiting_on TEXT CHECK (waiting_on IN ('client', 'employee') OR waiting_on IS NULL),
  completed_at TEXT,
  remarks TEXT DEFAULT '',
  service_data_json TEXT NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS transaction_status_history (
  id TEXT PRIMARY KEY,
  txn_id TEXT NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  waiting_on TEXT,
  entered_at TEXT NOT NULL,
  exited_at TEXT,
  by_user TEXT NOT NULL,
  note TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  txn_id TEXT NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  name TEXT NOT NULL,
  by_user TEXT NOT NULL,
  uploaded_at TEXT NOT NULL,
  file_size_kb INTEGER NOT NULL DEFAULT 120,
  mime_type TEXT NOT NULL DEFAULT 'application/pdf',
  storage_key TEXT,
  review TEXT NOT NULL CHECK (review IN ('Submitted', 'Needs Review', 'Approved', 'Rejected', 'Correction Requested')),
  validation TEXT NOT NULL CHECK (validation IN ('Passed', 'Needs Review', 'Failed', 'Not Checked')),
  reviewed INTEGER NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 1,
  issues_json TEXT NOT NULL DEFAULT '[]',
  remarks_json TEXT NOT NULL DEFAULT '[]',
  versions_json TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  recipient_role TEXT NOT NULL CHECK (recipient_role IN ('client', 'employee', 'admin', 'all_internal')),
  recipient_client_id TEXT REFERENCES clients(id) ON DELETE CASCADE,
  txn_id TEXT REFERENCES transactions(id) ON DELETE CASCADE,
  doc_id TEXT,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  ts TEXT NOT NULL,
  read INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  txn_id TEXT,
  entity_type TEXT NOT NULL DEFAULT 'Transaction',
  entity_id TEXT NOT NULL,
  ts TEXT NOT NULL,
  text TEXT NOT NULL,
  by_user TEXT NOT NULL,
  actor_role TEXT NOT NULL DEFAULT 'admin',
  kind TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_txns_client ON transactions(client_id);
CREATE INDEX IF NOT EXISTS idx_txns_service ON transactions(service);
CREATE INDEX IF NOT EXISTS idx_txns_status ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_docs_txn ON documents(txn_id);
CREATE INDEX IF NOT EXISTS idx_notifs_client ON notifications(recipient_client_id, read);
CREATE INDEX IF NOT EXISTS idx_audit_ts ON audit_logs(ts DESC);
