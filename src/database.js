import pg from 'pg';

const { Pool } = pg;

let pool;

const getConnectionConfig = () => {
  const dbUser = process.env.DB_USER || process.env.PGUSER || 'postgres';
  const dbPassword = process.env.DB_PASSWORD || process.env.PGPASSWORD || 'postgres';
  const dbHost = process.env.DB_HOST || process.env.PGHOST || '127.0.0.1';
  const dbPort = process.env.DB_PORT || process.env.PGPORT || 5432;
  const dbName = process.env.DB_NAME || process.env.PGDATABASE || 'hospital_db';

  return {
    connectionString:
      process.env.DATABASE_URL ||
      `postgresql://${dbUser}:${encodeURIComponent(dbPassword)}@${dbHost}:${dbPort}/${dbName}`,
  };
};

export const initDatabase = async () => {
  if (!pool) {
    pool = new Pool(getConnectionConfig());
  }

  await pool.query('SELECT NOW()');

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role VARCHAR(50) NOT NULL DEFAULT 'patient',
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS patients (
      id SERIAL PRIMARY KEY,
      user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      phone VARCHAR(50) DEFAULT '',
      gender VARCHAR(20) DEFAULT 'other',
      age INTEGER,
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS departments (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) UNIQUE NOT NULL,
      description TEXT DEFAULT '',
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS doctors (
      id SERIAL PRIMARY KEY,
      user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      specialization VARCHAR(255) NOT NULL,
      experience_years INTEGER DEFAULT 0,
      department_id INTEGER NOT NULL REFERENCES departments(id),
      consultation_fee NUMERIC DEFAULT 0,
      availability VARCHAR(50) DEFAULT 'available',
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id SERIAL PRIMARY KEY,
      patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
      doctor_id INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
      time_slot TIMESTAMPTZ NOT NULL,
      status VARCHAR(50) DEFAULT 'scheduled',
      reason TEXT DEFAULT '',
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  return pool;
};

export const getDatabase = () => pool;
