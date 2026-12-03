import json
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

class MetadataUpdateTests(unittest.TestCase):
    def test_installs_data_and_refuses_invalid_replacement(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "installed.json"
            seed = Path(directory) / "reviewed-fixture.json"
            data = json.loads((ROOT / "resources/model-metadata.json").read_bytes())
            for model in data["models"]:
                model["asOf"] = int(time.time()) - 1
                model["expiresAt"] = int(time.time()) + 3600
            seed.write_text(json.dumps(data))
            command = [sys.executable, str(ROOT / "scripts/update-model-metadata.py"), "--catalog", str(seed), "--output", str(output)]
            subprocess.run(command, check=True, capture_output=True)
            before = output.read_bytes()
            self.assertTrue(json.loads(before)["models"])
            bad = Path(directory) / "bad.json"
            data = json.loads(before)
            data["models"][0]["policy"]["rank"] = -1
            bad.write_text(json.dumps(data))
            result = subprocess.run(command + ["--catalog", str(bad)], capture_output=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertEqual(output.read_bytes(), before)
            data = json.loads(before)
            data["models"][0]["expiresAt"] = 1
            bad.write_text(json.dumps(data))
            self.assertNotEqual(subprocess.run(command + ["--catalog", str(bad)], capture_output=True).returncode, 0)
            self.assertEqual(output.read_bytes(), before)

if __name__ == "__main__":
    unittest.main()
