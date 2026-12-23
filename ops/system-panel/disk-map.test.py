"""python3 -I ops/system-panel/disk-map.test.py  (no root, no real disks, temp dir only)"""
import importlib.machinery, importlib.util, json, os, tempfile, unittest
here = os.path.dirname(os.path.abspath(__file__))
os.environ["DISK_MAP_OUT"] = tempfile.mkdtemp(); os.environ["DISK_MAP_MARKS"] = os.path.join(os.environ["DISK_MAP_OUT"], "marks")
import sys; sys.dont_write_bytecode = True
ld = importlib.machinery.SourceFileLoader("dm", os.path.join(here, "disk-map"))
dm = importlib.util.module_from_spec(importlib.util.spec_from_loader("dm", ld)); ld.exec_module(dm)
G = dm.GB

class T(unittest.TestCase):
    def test_tree_nests_and_drops_small(self):
        t = dm.tree({"/": 9*G, "/a": 5*G, "/a/b": 4*G, "/a/c": 1, "/ab": 3*G}, "/", 2)
        self.assertEqual([n["id"] for n in t], ["/a", "/ab"])
        self.assertEqual([c["id"] for c in t[0]["children"]], ["/a/b"])
    def test_personal_external_names_never_leave(self):
        out = dm.mask_external([{"id": "/mnt/storage/private name", "label": "private name", "bytes": 5*G, "children": [{"id": "x secret", "bytes": G}]},
                                {"id": "/mnt/storage/backups", "label": "b", "bytes": 9*G, "children": [{"id": "/mnt/storage/backups/secret", "label": "secret", "bytes": G}]}])
        self.assertNotIn("private", json.dumps(out)); self.assertNotIn("secret", json.dumps(out))
        self.assertEqual(sum(n["bytes"] for n in out), 14*G)
    def test_parts_add_up_to_used(self):
        parts, shared = dm.close_gap([{"id": "a", "bytes": 4*G}], 10*G)
        self.assertEqual((sum(n["bytes"] for n in parts), shared), (10*G, 0))
        self.assertEqual(dm.close_gap([{"id": "a", "bytes": 12*G}], 10*G)[1], 2*G)
    def test_levels(self):
        self.assertEqual([dm.level(p) for p in (74, 75, 90, 95)], ["ok", "warn", "bad", "crit"])
    def test_forecast_needs_history_then_measures(self):
        now, pts = 10_000_000, []
        for i in range(10):
            pts.append((now - (9 - i) * 43200, {"free": {"d": (100 - i) * G}}))
        self.assertIsNone(dm.forecast(pts[-3:], "d", 91*G, now))
        self.assertEqual(dm.forecast(pts, "d", 91*G, now), 46)   # 2G a day, 91G left
    def test_stray_and_broken_history_files_do_not_stop_a_scan(self):
        d = os.path.join(dm.OUT, "history"); os.makedirs(d, exist_ok=True)
        for name, body in (("notes.json", "{}"), ("100.json", "broken"), ("200.json", '{"walked": true, "free": {}}'), ("300.json", '{"walked": false, "free": {}}')):
            with open(os.path.join(d, name), "w") as f: f.write(body)
        pts = dm.points(dm.history())
        self.assertEqual([t for t, _ in pts], [200, 300])
        self.assertTrue(dm.at_or_before(pts, 999, True)["walked"])
        self.assertFalse(dm.at_or_before(pts, 999)["walked"])
    def test_write_never_follows_a_planted_link(self):
        victim = os.path.join(dm.OUT, "victim"); open(victim, "w").write("keep")
        path = os.path.join(dm.OUT, "x.json"); os.symlink(victim, path + ".tmp")
        dm.write(path, {"a": 1})
        self.assertEqual((open(victim).read(), json.load(open(path))), ("keep", {"a": 1}))
    def test_health_facts_can_fail(self):
        now = 1_000_000; ok = [{"id": "pool", "free": 60*G}, {"id": "external", "free": 200*G}]
        hist = [(now - 90000, {"free": {"pool": 400*G}}), (now - 3600, {"free": {"pool": 70*G, "external": 200*G}})]
        h = dm.health(ok, hist, now, now - 60)
        self.assertEqual((h["external_free_ok"], h["no_sudden_drop"], h["folders_fresh"]), (True, True, True))   # 400G is over a day old
        bad = dm.health([{"id": "pool", "free": 40*G}], hist, now, now - 9*3600)
        self.assertEqual((bad["external_free_ok"], bad["no_sudden_drop"], bad["folders_fresh"]), (False, False, False))
        self.assertFalse(dm.health(ok, [], now, None)["folders_fresh"])
    def test_expired_thins_old_points(self):
        now = 100 * 86400; d = 10800
        f = [f"{t}.json" for t in (d, 50*86400, 50*86400 + 900, 50*86400 + d, now - 60)]
        self.assertEqual(dm.expired(f, now), [f[0], f[2]])
    def test_hourly_report(self):
        now = 1_800_000_000; iso = dm.datetime.fromtimestamp(now - 600).astimezone().isoformat(timespec="seconds")
        doc = {"at": iso, "walked_at": iso, "errors": [], "disks": [
            {"id": "pool", "name": "P", "pct": 93, "level": "bad", "free": 59*G, "days_left": None, "kinds": {"use": 30*G}, "parts": [{"id": "a", "label": "A", "bytes": 30*G}]},
            {"id": "external", "name": "E", "pct": 96, "level": "crit", "free": 40*G, "days_left": None, "parts": []}]}
        for d in doc["disks"]:
            d["parts"] = dm.annotate(d["parts"], {})
        doc["picture"] = dm.picture(doc["disks"])
        pts = [(now - 5000, {"walked": True, "free": {"pool": 60*G, "external": 40*G}, "sizes": {"a": 28*G}}), (now - 600, {"walked": True, "free": {}, "sizes": {"a": 30*G}})]
        t = dm.report(doc, pts, now, {"no_staging": True, "data_avail_gib": 34})
        for want in ("-1.0GB", "a: +2.0GB", "אסורות כרגע", "חסרים 16GB", "לא נשמרת", "P: 59GB פנויים. צריך לפנות מקום.", "בשימוש 30GB", "נשארו פחות מ־50GB"):
            self.assertIn(want, t)
        t = dm.report({**doc, "walked_at": None}, [], now, {})      # first run, no guard data: said, not guessed
        self.assertIn("אין מדידה קודמת", t); self.assertIn("לא ידוע", t); self.assertNotIn("/data:", t)

    def test_every_part_gets_a_name_a_kind_and_a_line(self):
        with open(dm.MARKS, "wb") as f:
            f.write(b"\xff\xfe\n[]\nnull\n")       # an agent's damaged line must not stop the root scan
        with open(dm.MARKS, "a") as f:
            f.write("broken\n" + json.dumps({"path": "/data/scratch/cc-tmp/r1", "state": "done", "note": "בדיקות של עדכון 30"}) + "\n"
                    + json.dumps({"path": "/data/scratch/cc-tmp/r2", "state": "active", "note": "english"}) + "\n")
        kids = [{"id": f"/data/scratch/cc-tmp/{n}", "bytes": 2*G} for n in ("r1", "r2", "my-venv", "x")]
        a = dm.annotate([{"id": "/data/scratch/cc-tmp", "bytes": 10*G, "children": kids}, {"id": "/data/nekuda-old", "bytes": G}, {"id": "snap:tank/docker", "bytes": G}], dm.read_marks())
        self.assertEqual([c["kind"] for c in a[0]["children"]], ["done", "use", "temp", "temp"])
        self.assertEqual((a[0]["children"][0]["about"], "about" in a[0]["children"][1]), ("בדיקות של עדכון 30", False))
        self.assertEqual((a[1]["label"], a[1]["kind"], a[2]["kind"]), ("נקודה: old", "use", "backup"))
        wrap = dm.annotate([{"id": "/home", "bytes": 10*G, "children": [{"id": "/home/devuser", "bytes": 9*G, "children": [{"id": "/home/devuser/chats", "bytes": 5*G}]}]}], {})
        self.assertEqual([c["id"] for c in wrap[0]["children"]], ["/home/devuser/chats"])
        self.assertEqual(dm.by_kind(a), {"done": 2*G, "use": 3*G, "temp": 6*G, "backup": G})
    def test_catalog_is_complete(self):
        for i, (name, kind, line) in dm.CATALOG.items():
            self.assertTrue(name and kind in dm.KINDS and len(line) <= 90, i)
    def test_picture_says_what_grew_and_what_to_do(self):
        parts = [{"id": "/tmp", "bytes": 30*G, "d1": 5*G, "children": [{"id": "/tmp/a", "bytes": 5*G, "d1": 4*G}]}, {"id": "/home/x.old-1", "bytes": 9*G}]
        p = dm.picture([{"id": "root", "name": "R", "level": "warn", "free": 14*G, "days_left": 9, "parts": dm.annotate(parts, {})}])
        self.assertIn("יתמלא בעוד כ־9 ימים", p["state"][0]); self.assertEqual(p["grew"], ["קבצים זמניים בR: גדל ב־5GB ביממה, בעיקר a."])
        for want in ("9GB של עבודה גמורה", "30GB זמניים", "הכונן החיצוני לא מחובר"):
            self.assertIn(want, " ".join(p["todo"]))

unittest.main()
