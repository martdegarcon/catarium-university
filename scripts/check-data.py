"""Run with Python 3 against an extracted personal data archive."""
import csv
import sqlite3
import sys
from pathlib import Path

root = Path(sys.argv[1]).resolve()
with (root / "dictionary.csv").open(encoding="utf-8-sig", newline="") as stream:
    fields = list(csv.DictReader(stream, delimiter=";"))
counts = {f["Таблица"]: int(f["Строк"]) for f in fields}
db = sqlite3.connect((root / "data.sqlite").as_uri() + "?mode=ro", uri=True)
actual = {r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
assert actual == {t for t in counts if counts[t]}
assert not actual.intersection({"users", "homework", "homework_attempts", "study_assignments"})
for table in actual:
    assert table.isascii() and table.replace("_", "").isalpha()
    with (root / (table + ".csv")).open(encoding="utf-8-sig", newline="") as stream:
        data = csv.reader(stream, delimiter=";")
        header = next(data)
        assert header == [f["Поле"] for f in fields if f["Таблица"] == table]
        assert sum(1 for row in data) == counts[table]
        assert db.execute(f'SELECT count(*) FROM "{table}"').fetchone()[0] == counts[table]
assert db.execute('SELECT count(distinct "ID политика") FROM people').fetchone()[0] == counts["people"]
assert not {"storyLinks", "connections"}.intersection(counts)
print("CSV and SQLite OK", len(actual))
db.close()
