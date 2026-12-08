-- Ikon opsional untuk task: kunci ikon preset (sama dengan kategori) atau satu emoji.
ALTER TABLE tasks ADD COLUMN icon VARCHAR(30);

-- Judul custom untuk bagian checklist; NULL berarti memakai label default "Checklist".
ALTER TABLE tasks ADD COLUMN checklist_title VARCHAR(60);
