-- Hierarki task: task induk (parent_id NULL) dan sub-task (parent_id = id task induk).
-- Kedalaman dibatasi satu level oleh service.
ALTER TABLE tasks ADD COLUMN parent_id UUID REFERENCES tasks (id) ON DELETE CASCADE;

-- Tanggal mulai untuk tampilan timeline; deadline menjadi tanggal akhir.
ALTER TABLE tasks ADD COLUMN start_date DATE;

ALTER TABLE tasks
  ADD CONSTRAINT tasks_date_range_check CHECK (start_date IS NULL OR deadline IS NULL OR start_date <= deadline);

ALTER TABLE tasks ADD CONSTRAINT tasks_not_own_parent CHECK (parent_id IS NULL OR parent_id <> id);

CREATE INDEX tasks_parent_idx ON tasks (parent_id, status, position);
