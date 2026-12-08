-- Grup status (kolom board) yang bisa diatur per kategori.
-- `key` disimpan di tasks.status. Grup default memakai key lama (new/progress/complete),
-- jadi data task yang sudah ada tidak perlu diubah.
-- `name` NULL berarti memakai label default yang diterjemahkan di frontend.
-- `kind` menentukan arti grup: todo (belum mulai), progress (dikerjakan), complete (selesai).
CREATE TABLE task_statuses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES categories (id) ON DELETE CASCADE,
  key VARCHAR(40) NOT NULL,
  name VARCHAR(40),
  color VARCHAR(20) NOT NULL,
  kind VARCHAR(10) NOT NULL CHECK (kind IN ('todo', 'progress', 'complete')),
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT task_statuses_category_key_unique UNIQUE (category_id, key)
);

CREATE INDEX task_statuses_category_idx ON task_statuses (category_id, position);

INSERT INTO task_statuses (category_id, key, color, kind, position)
SELECT c.id, s.key, s.color, s.kind, s.position
FROM categories c
CROSS JOIN (
  VALUES ('new', 'sky', 'todo', 0), ('progress', 'amber', 'progress', 1), ('complete', 'emerald', 'complete', 2)
) AS s (key, color, kind, position);

-- Status task kini divalidasi oleh service terhadap grup milik kategorinya.
ALTER TABLE tasks DROP CONSTRAINT tasks_status_check;
ALTER TABLE tasks ALTER COLUMN status TYPE VARCHAR(40);
