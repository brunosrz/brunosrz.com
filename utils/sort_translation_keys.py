"""Validate and deterministically sort locale translation message keys."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Final

METADATA_KEYS: Final = ("$schema", "$comment")
ROOT: Final = Path(__file__).resolve().parent.parent
APPS: Final = ("web", "blog")


def default_files(app: str | None) -> tuple[Path, ...]:
    """Translation files for one app, or every app when none is given."""
    apps = (app,) if app else APPS
    return tuple(
        sorted(
            path
            for name in apps
            for path in (ROOT / "apps" / name / "messages").glob("*.json")
        )
    )


def sorted_messages(data: dict[str, object]) -> dict[str, object]:
    """Keep metadata first and sort every translation key lexicographically."""
    metadata = {key: data[key] for key in METADATA_KEYS if key in data}
    messages = {key: data[key] for key in data if key not in metadata}
    return {**metadata, **dict(sorted(messages.items(), key=lambda item: item[0]))}


def check_file(path: Path, *, write: bool) -> bool:
    """Return whether a file is ordered; optionally rewrite it."""
    original = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(original, dict):
        raise ValueError(f"arquivo de traduções inválido: {path}")
    ordered = sorted_messages(original)
    content = json.dumps(ordered, ensure_ascii=False, indent=2) + "\n"
    if list(original) == list(ordered):
        return True
    if write:
        path.write_text(content, encoding="utf-8")
        return True
    print(f"chaves de tradução fora de ordem: {path}")
    return False


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("paths", nargs="*", type=Path)
    parser.add_argument("--app", choices=APPS, help="limit to one app")
    parser.add_argument("--write", action="store_true")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    paths = tuple(args.paths) or default_files(args.app)
    results = [check_file(path, write=args.write) for path in paths]
    return 0 if all(results) else 1


if __name__ == "__main__":
    raise SystemExit(main())
