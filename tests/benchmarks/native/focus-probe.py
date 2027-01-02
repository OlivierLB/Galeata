#!/usr/bin/env python3
"""Exercise the actual AT-SPI GrabFocus call in an isolated test session."""
import argparse
import time
import pyatspi

def find(name):
    deadline = time.monotonic() + 8
    while time.monotonic() < deadline:
        stack = list(pyatspi.Registry.getDesktop(0))
        seen = 0
        while stack and seen < 100:
            node = stack.pop()
            seen += 1
            if node is None:
                continue
            try:
                state = node.getState()
                if state.contains(pyatspi.STATE_DEFUNCT):
                    continue
                if node.name == name and state.contains(pyatspi.STATE_SHOWING):
                    return node
                stack.extend(reversed(list(node)))
            except (RuntimeError, ValueError, TypeError, AttributeError):
                continue
        time.sleep(0.05)
    raise RuntimeError(f"not exposed: {name}")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("case")
    args = parser.parse_args()
    if not args.case.startswith("plain"):
        node = find("Rename")
        assert node.queryAction().doAction(0), "rename action rejected"
    field = find("Conversation name")
    focused = field.getState().contains(pyatspi.STATE_FOCUSED)
    print(f"before_grab_focus focused={focused}", flush=True)
    # Always invoke GrabFocus, including when the DOM already focused the field.
    # This is the actual call that failed in the packaged application.
    accepted = field.queryComponent().grabFocus()
    print(f"grab_focus returned={accepted}", flush=True)
    assert accepted, "GrabFocus rejected"
    assert find("Conversation name").getState().contains(pyatspi.STATE_FOCUSED)
    print("verified_focus", flush=True)

if __name__ == "__main__":
    main()
