CREATE TABLE IF NOT EXISTS docs (
  coll    TEXT    NOT NULL,
  id      TEXT    NOT NULL,
  data    TEXT    NOT NULL,
  updated INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (coll, id)
);
