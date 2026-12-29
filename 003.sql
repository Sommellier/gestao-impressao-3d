ALTER TABLE accounts ADD COLUMN fullname TEXT NOT NULL DEFAULT '';
ALTER TABLE accounts ADD COLUMN recovery BLOB;
ALTER TABLE accounts ADD COLUMN algorithm TEXT NOT NULL DEFAULT 'scrypt';
CREATE TABLE preferences(id INTEGER PRIMARY KEY CHECK(id=1),body TEXT NOT NULL CHECK(json_valid(body)));
INSERT INTO preferences VALUES(1,'{}');
CREATE TABLE backup_log(id INTEGER PRIMARY KEY,created TEXT NOT NULL,kind TEXT NOT NULL,path TEXT NOT NULL);
PRAGMA user_version=3;
