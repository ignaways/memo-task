-- Teks detail singkat di bawah judul task, diisi manual oleh pengguna.
ALTER TABLE tasks ADD COLUMN summary VARCHAR(200) NOT NULL DEFAULT '';
