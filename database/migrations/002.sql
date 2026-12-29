CREATE TABLE IF NOT EXISTS product_files(
 product INTEGER PRIMARY KEY,
 name TEXT NOT NULL,
 content BLOB NOT NULL CHECK(length(content) BETWEEN 1 AND 104857600)
);
PRAGMA user_version=2;
