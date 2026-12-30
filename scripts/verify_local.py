"""Run Huazizai checks on a disposable local copy of the Git-tracked files."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import time

ROOT = Path(__file__).resolve().parents[1]
TOOLBOX = "tools/化自在工具箱.html"
KEEP_TESTS = (
    "backup collections cover dinner direct meals medals milestones month "
    "pet_custom poster profiles year_history"
).split()


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def snapshot(site):
    # Test edits to tracked files, without copying .git, local credentials or old reports.
    names = git("ls-files", "--cached", "-z").decode("utf-8").split("\0")
    for name in filter(None, names):
        src = ROOT / name
        if not src.is_file() or src.is_symlink() or not src.resolve().is_relative_to(ROOT):
            raise ValueError(f"Missing or unsafe source: {name}")
        dest = site / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, dest)


def is_cjs_test(path):
    name = path.name
    return (
        path.is_file()
        and name.endswith(".cjs")
        and (
            name.startswith("test-")
            or name.endswith((".test.cjs", "_test.cjs"))
        )
    )


def discover_cjs_tests(site):
    return sorted(
        p.relative_to(site).as_posix()
        for p in site.rglob("*.cjs")
        if is_cjs_test(p)
    )


def verify_node(site, out, run):
    node = shutil.which("node")
    if not node:
        raise RuntimeError("Node.js is required")
    run(node, "--version")
    scripts = sorted(p.relative_to(site).as_posix() for p in site.rglob("*")
                     if p.is_file() and p.suffix in {".js", ".mjs", ".cjs"})
    for path in scripts:
        run(node, "--check", path, quiet=True)
    print(f"JavaScript syntax OK ({len(scripts)} files)", flush=True)

    tests = sorted(p.relative_to(site).as_posix() for p in site.rglob("*.mjs")
                   if p.name.endswith((".test.mjs", "_test.mjs")) and
                   p.name != "manifest_test.mjs")
    if not tests:
        raise RuntimeError("No Node tests found")
    run(node, "--test", "--test-concurrency=2", *tests)
    run(node, "pocket/manifest_test.mjs")
    run(node, "scripts/verify_static_contracts.mjs")
    run(node, "games/chat-stories/validation/validate_scripts.mjs")
    cjs_tests = discover_cjs_tests(site)
    if not cjs_tests:
        raise RuntimeError("No CommonJS tests found")
    for test in cjs_tests:
        run(node, test)

    album = out / "keepsakes-standalone"
    run(node, "keepsakes/build.mjs", "--standalone", album)
    if len(list(album.glob("*.html"))) != 4:
        raise RuntimeError("Expected four standalone keepsakes")
    original = (site / TOOLBOX).read_bytes()
    run(node, "tools/build.mjs")
    generated = (site / TOOLBOX).read_bytes()
    (out / "化自在工具箱.html").write_bytes(generated)
    if generated != original.replace(b"\r\n", b"\n"):
        raise RuntimeError("Stale toolbox. Review the output of node tools/build.mjs and commit the updated HTML.")
    print("Toolbox matches the tracked file (LF).", flush=True)


def verify_browser(site, out, run):
    shots = out / "shots"
    shots.mkdir()
    tests = [
        ("pocket/works_test.py",),
        ("pocket/offline_exports_test.py",),
        ("pocket/storage_test.py",),
        *[(f"keepsakes/test_{name}.py",) for name in KEEP_TESTS],
        ("shared/showroom_test.py", (site / "index.html").as_uri(), shots),
        ("shared/film_gallery_test.py", (site / "products/film/index.html").as_uri(), shots),
        ("shared/edition_gallery_test.py",),
        ("shared/test_corrupt_storage.py",),
        ("tools/nav_test.py", shots, "tools/index.html", TOOLBOX),
        *[(f"tools/{name}_test.py",) for name in ("costs", "ledger", "shift", "storage")],
    ]
    failures = []
    for test in tests:
        try:
            run(sys.executable, "-X", "utf8", "-B", *test)
        except RuntimeError as err:
            print(err, flush=True)
            failures.append(test[0])
    if failures:
        raise RuntimeError("Browser failures: " + ", ".join(failures))
    print(f"Browser checks OK ({len(tests)} scripts)", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, help="Parent for a new report directory outside the checkout")
    parser.add_argument("--only", choices=["node", "browser"], help="Run a subset for diagnosis")
    args = parser.parse_args()
    parent = (args.out or Path(tempfile.gettempdir())).resolve()
    if parent.is_relative_to(ROOT):
        parser.error("--out must be outside the checkout")
    parent.mkdir(parents=True, exist_ok=True)
    out = Path(tempfile.mkdtemp(prefix="huazizai-", dir=parent))
    print(f"Local report: {out}", flush=True)
    report = {
        "base": git("rev-parse", "HEAD").decode().strip(),
        "tracked_edits": bool(git("status", "--porcelain", "--untracked-files=no")),
        "scope": args.only or "all", "status": "failed", "checks": [],
    }
    env = {**os.environ, "PYTHONUTF8": "1", "PYTHONIOENCODING": "utf-8"}
    for key in ("PYTHONOPTIMIZE", "PWDEBUG", "PW_IGNORE_CHANNEL"):
        env.pop(key, None)
    try:
        with tempfile.TemporaryDirectory(prefix="site-", dir=out) as folder, \
                (out / "checks.log").open("wb") as log:
            site = Path(folder)
            snapshot(site)

            def run(*args, quiet=False):
                command = list(map(str, args))
                title = " ".join([Path(command[0]).name, *command[1:]])
                if not quiet:
                    print(title, flush=True)
                log.write(("\n$ " + title + "\n").encode("utf-8"))
                log.flush()
                start = time.monotonic()
                result = subprocess.run(command, cwd=site, env=env, stdout=log,
                                        stderr=subprocess.STDOUT)
                report["checks"].append({"command": title, "exit": result.returncode,
                                         "seconds": round(time.monotonic() - start, 2)})
                if result.returncode:
                    raise RuntimeError(f"{title} exited {result.returncode}")

            if args.only != "browser":
                verify_node(site, out, run)
            if args.only != "node":
                verify_browser(site, out, run)
        report["status"] = "passed"
        print(f"PASS ({report['scope']}): {out}", flush=True)
    except (OSError, ValueError, RuntimeError, subprocess.CalledProcessError) as error:
        report["error"] = str(error)
        print(f"FAIL: {error}\nSee {out / 'checks.log'}", file=sys.stderr)
        return 1
    finally:
        (out / "result.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n",
                                        encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
