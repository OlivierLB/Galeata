#!/usr/bin/env python3
"""Install a reviewed policy data release; never derives capabilities from prose."""
import argparse
import json
import math
import os
from pathlib import Path
import tempfile
import time
import urllib.request

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--catalog", type=Path, default=Path(__file__).resolve().parents[1] / "resources/model-metadata.json")
parser.add_argument("--output", type=Path, default=Path(os.environ.get("XDG_DATA_HOME", Path.home() / ".local/share")) / "dev.olivierlb.galeata/model-metadata.json")
parser.add_argument("--verify-sources", action="store_true", help="Check reviewed official references with 10s timeout and 2MiB limit; sends no task data")
args = parser.parse_args()
raw = args.catalog.read_bytes()
if len(raw) > 262144:
    parser.error("catalog exceeds 256 KiB")
catalog = json.loads(raw)
if catalog.get("schemaVersion") != 1 or not catalog.get("version") or not catalog.get("models"):
    parser.error("expected nonempty reviewed v1 catalog")
if set(catalog) != {"schemaVersion", "version", "models"} or len(catalog["models"]) > 1024:
    parser.error("invalid catalog shape")
seen = set()
for model in catalog["models"]:
    required = {"provider", "modelId", "provenance", "asOf", "expiresAt", "capabilities"}
    if not required <= set(model) or set(model) - required - {"cost", "policy"}:
        parser.error("invalid model shape")
    if any(not isinstance(model[k], str) or not model[k] for k in ("provider", "modelId", "provenance")) or not isinstance(model["capabilities"], list) or len(model["capabilities"]) > 32 or any(not isinstance(v, str) for v in model["capabilities"]):
        parser.error("invalid model metadata")
    cost = model.get("cost")
    if cost is not None:
        if set(cost) != {"billing", "currency", "unit", "input", "output"} or cost["billing"] not in ("api", "subscription") or any(not isinstance(cost[k], str) or not cost[k] for k in ("currency", "unit")) or any(not isinstance(cost[k], (float, int)) or not math.isfinite(cost[k]) or cost[k] < 0 for k in ("input", "output")):
            parser.error("invalid cost")
    policy = model.get("policy")
    if policy is not None and (set(policy) != {"billingScope", "rank"} or not isinstance(policy["billingScope"], str) or not policy["billingScope"] or type(policy["rank"]) is not int or not 0 <= policy["rank"] <= 100):
        parser.error("invalid policy")
    if any(type(model[k]) is not int or model[k] < 0 for k in ("asOf", "expiresAt")):
        parser.error("invalid timestamp")
    key = (model["provider"], model["modelId"])
    if key in seen or not model["asOf"] <= time.time() < model["expiresAt"] or model["expiresAt"] - model["asOf"] > 2678400:
        parser.error("duplicate, future or expired review; maintainer must review data, not merely renew its date")
    seen.add(key)
if args.verify_sources:
    for url in sorted({m["provenance"] for m in catalog["models"]}):
        if not url.startswith(("https://developers.openai.com/", "https://openai.com/", "https://www.anthropic.com/", "https://platform.claude.com/", "https://chatgpt.com/")):
            parser.error("only reviewed official HTTPS references may be checked")
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Galeata-Metadata-Review/1"}), timeout=10) as response:
            if len(response.read(2097153)) > 2097152:
                parser.error("official reference exceeds verification size limit")
args.output.parent.mkdir(parents=True, exist_ok=True)
fd, name = tempfile.mkstemp(prefix=".model-metadata-", dir=args.output.parent)
try:
    with os.fdopen(fd, "wb") as stream:
        stream.write(raw)
        stream.flush()
        os.fsync(stream.fileno())
    os.replace(name, args.output)
finally:
    if os.path.exists(name):
        os.unlink(name)
print(str(args.output) + " : " + catalog["version"])
