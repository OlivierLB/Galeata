# Native performance baseline (#170)

Opt-in benchmark; no production instrumentation, no agent account, no network inference, no changes to required CI gates. Use a disposable Linux x86-64 session with an installed release-mode `.deb` and the matching MCP bridge. The workflow `Native benchmark evidence` builds and installs the exact PR head, runs on Ubuntu 22.04, and uploads raw JSON even on failure. The first baseline starts from release `e9f53a7b4802593e708556b6d7bedb5e7dce5269`; the first attempt exposed a release-blocking regression: the frontend still reads `preferences.get` on first open, but v0.2.0 removed that native read handler. The first valid baseline will include its narrowly scoped restoration (desktop only, legacy layout read; no write or agent access). Failed runs remain evidence of the original checkout, not a performance baseline.

## Run

With Node 24, Rust, Git, ripgrep, GTK/WebKitGTK, Xvfb, Xauth, DBus, Openbox, xdotool and the OS Python `pyatspi` installed, build `npm run package -- --bundles deb`. Install the package in a disposable VM, not over a working user installation. From the repository:

```sh
/usr/bin/python3 -m unittest discover -s tests/benchmarks/native -p 'test_*.py' -v
# Set PACKAGE and BRIDGE to the exact paths of the installed package and embedded galeata-mcp.
export PACKAGE BRIDGE
export SHA=$(git rev-parse HEAD)
xvfb-run -a -s '-screen 0 1600x1000x24' dbus-run-session -- bash -c '
  openbox >/tmp/galeata-bench-wm.log 2>&1 & wm=$!; trap "kill $wm 2>/dev/null || true" EXIT
  /usr/bin/python3 tests/benchmarks/native/bench.py --binary /usr/bin/galeata --bridge "$BRIDGE" --source-sha "$SHA" --package "$PACKAGE" --output test-results/native-benchmarks/baseline.json
'
```

Defaults: five fresh-profile and five warm-profile relaunches for each deterministic 1,000/20,000 tracked-file repository. `--profiles small --repeats 1` is a smoke only, not a baseline. Fresh profiles do **not** flush the kernel page cache; label these results as fresh profile, not cold machine. No global user profile or Git settings are reused. The fake CLI sends two overlapping streams, 64 finalized messages of 256 bytes each. Search, Git and mission scopes use the real app/MCP. The file edit and save use native UI. Timings use monotonic clocks, AT-SPI visibility, and verified output, not a fixed sleep or browser preview. Process-tree measurements sample `/proc` at 100 ms; RSS sums shared pages, CPU is a lower bound, short-lived/external processes can be missed. UI accessibility observation is not frame/pixel timing. First run seeds no real account; no paid calls.

## Renderer failure diagnosis (#186)

The default automatic-rendering benchmark remains strict. The initial renderer diagnostic run tested 20 launches in automatic mode and 20 in explicit software mode, all clean ([run and artifacts](https://github.com/OlivierLB/Galeata/actions/runs/53277831107)). No crash stack was produced; this does not establish a fix. `--rendering-mode software` allows a separate diagnostic cohort; never compare unlike modes.

The next stress workload uses `--profiles large --repeats 1 --soak-cycles 50`: in one long-lived installed app, each cycle starts a real fixture process, verifies 64 exact messages, switches between conversations, closes the new tab and checks the owned child exited. Record RSS, FD/thread/process counts, DB sizes, idle samples and cycle latency; no hard shared-runner performance threshold. The baseline and soak both must pass separately. Failure preserves the current phase and raw partial observations. This is not exhaustive workspace switching, cancellation, storage fault or recovery coverage.

The [50-cycle run](https://github.com/OlivierLB/Galeata/actions/runs/53280354636) passed: 20 normal launches, 50 native conversation lifecycles in one large fresh profile, and one warm relaunch. No real renderer crash occurred. The observed process count stayed at 6 and FD count at 131; threads went from 80 to 86, sampled RSS from 1,210,552,320 to 1,279,041,536 bytes, database files from 597,216 to 4,296,160 bytes. These measurements do not prove a leak or bound long-term resource growth.

Distinct `--recovery-mode accept` and `--recovery-mode decline` cohorts are restricted to disposable GitHub CI, using fresh synthetic profiles in automatic mode. They send SIGKILL via a pidfd to the single identified renderer descendant, not the desktop process or any unrelated process. Verify the native dialog and absence of reload or marker before consent. Acceptance must stop old agents, restore the saved draft and file, resume the same synthetic session, process a new message and use the persisted software marker at warm launch. Declining must leave the app and agents open, with no reload or marker. The synthetic CLI does not implement full historical conversation restoration. Intentional termination is not evidence of reproducing the intermittent crash, and fault-injection output is excluded from performance comparisons.

The [first recovery run](https://github.com/OlivierLB/Galeata/actions/runs/53283123896) passed 20 normal launches and 50 soak cycles, but both recovery cohorts crashed **before** the intentional termination (phase recovery:prepare). Both renderer cores ended with SIGABRT at identical WebKit-relative PCs. The exact Ubuntu package 2.50.4-0ubuntu0.22.04.1 was inspected independently (ELF build ID 5453dc26598bc698bee8376a0266f979a653dac7, .text at 0x7056b0). The return PCs at ELF offsets 0x20e1f6f and 0x20e449c correspond to the virtual focus call and GDBus dispatch of `GrabFocus`: the latter compares the method name with the literal at 0x40f24ab before calling the former. [WebKitGTK 2.50.4 source](https://github.com/WebKit/WebKit/blob/webkitgtk-2.50.4/Source/WebCore/accessibility/atspi/AccessibilityObjectComponentAtspi.cpp#L70) matches this path. Full debug symbols were unavailable; the underlying assertion remains unconfirmed. This is a genuine renderer abort, not an injected one or a timeout. It may explain the earlier intermittent failures, but those had no stack.

The next run distinguishes normal mouse focus (default `--focus-mode pointer`) from an explicit AT-SPI focus diagnostic (`--focus-mode atspi`). Accessibility remains enabled and inspected in both; there is no product accessibility or rendering toggle. Both cohorts keep strict failures visible. The old AT-SPI input benchmark is not comparable to the pointer-input benchmark.

On the disposable GitHub runner only, a core is inspected for a bounded WebKit stack and immediately deleted. No raw core or memory is uploaded. A missing stack is inconclusive; the native termination log and failing UI verification still count as failure.

## Evidence and gate

Frozen first Linux run: [baseline report](baselines/linux-20270102.md) and [raw JSON archive](baselines/linux-20270102.zip). Warm relaunch restores the three synthetic conversations and previous editor layout. The idle sample is the first two seconds after the file tree becomes usable, not steady-state idle. Extract the baseline JSON before comparison.

JSON includes executable, bridge and package hashes, environment, exact git SHA, fixture checksum, raw timings, errors, observed resources, actual cleanup. Each recorded sample must pass its workload assertion. Both streams must actually overlap; the mission copy must exist outside the project. Process and socket cleanup must pass. Failure exits non-zero; keep the partial JSON, never infer unavailable measurements. For n<20, p95 is explicitly null; report median and range, not fabricated tails. Shared-runner timings are report-only. Compare only the same profile, mode, workload and host/OS/versions: `/usr/bin/python3 tests/benchmarks/native/compare.py baseline.json candidate.json`. The report flags medians above the baseline maximum plus its full observed range, a review signal only; never enforces timing on a shared runner. Freeze numerical budgets from the retained raw baseline and confirm on a dedicated matched host before optimizing; no claimed improvement across hardware. Actual per-frame responsiveness, long-history scale tiers, real provider calls, and Apple Silicon baseline remain separate measurements; do not use this harness's accessibility latency as paint latency. Mac #270 awaits actual M2 acceptance.
