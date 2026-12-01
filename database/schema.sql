CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    price NUMERIC(10,2) NOT NULL CHECK (price > 0),
    image TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);


INSERT INTO products (name, price, image) VALUES
('Cargador', 50.00, 'https://picsum.photos/seed/cargador/400/300'),
('Mouse inalámbrico', 349.50, 'https://picsum.photos/seed/mouse/400/300');


CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,

  email VARCHAR(255) UNIQUE NOT NULL,

  password_hash TEXT NOT NULL,

  role VARCHAR(20) NOT NULL DEFAULT 'viewer'
    CHECK (role IN ('admin', 'viewer')),

  created_at TIMESTAMPTZ DEFAULT NOW()
);


CREATE TABLE IF NOT EXISTS user_sessions (
    id UUID PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id
ON user_sessions(user_id);
