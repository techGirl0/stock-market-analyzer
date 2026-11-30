"""Generate the SAD 5.2 class diagram from code (SCRUM-91).

Steps (all automatic, no manual drawing):
  1. Run pyreverse (part of pylint) on the FastAPI backend modules of the
     Watchlist, Portfolio, Alerts and authentication use cases -> raw PlantUML files.
  2. Group the generated classes into coloured Model / View / Controller
     regions, based on the package each class lives in.
  3. FastAPI routers are plain functions, so pyreverse has no class to draw for
     the Controller layer. The router endpoints (HTTP method, path, handler) and
     their dependencies are read from the controller source code with ``ast``
     and added as <<APIRouter>> boxes.
  4. Write the full diagram (SAD 5.2) and, by default, one smaller diagram per
     use case (``class-diagram-<use case>.puml``, see ``USE_CASES``). The
     use-case diagrams are filtered views of the same generated classes, small
     enough to read on the blog. Skip them with ``--no-use-cases``.
  5. Optionally render PNG/SVG with PlantUML (``--plantuml path/to/plantuml.jar``).

Run from the repository root:
    python documentation/architecture/generate_class_diagram.py --plantuml plantuml.jar
"""

from __future__ import annotations

import argparse
import ast
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BACKEND = ROOT / "backend"
OUT = Path(__file__).resolve().parent
MEDIA = ROOT / "documentation" / "Media"
GENERATED = OUT / "generated"
PROJECT = "WolfStreetSignal"

MODULES = [
    "app.models.base",
    "app.models.user",
    "app.models.refresh_token",
    "app.models.watchlist",
    "app.models.portfolio",
    "app.models.alert",
    "app.schemas.watchlists",
    "app.schemas.portfolio",
    "app.schemas.alerts",
    "app.schemas.auth",
    "app.services.watchlists",
    "app.services.portfolio",
    "app.services.alerts",
    "app.services.auth",
    "app.services.instruments",
    "app.connectors.market",
    "app.controllers.watchlists",
    "app.controllers.portfolio",
    "app.controllers.alerts",
    "app.controllers.auth",
]

# Module prefix -> (region title, colour). Order matters: first match wins.
REGIONS = [
    ("app.controllers.", "CONTROLLER - FastAPI routers (app/controllers)", "#FFE0B2"),
    ("app.schemas.", "VIEW - Pydantic schemas = API contract rendered by Next.js (app/schemas)", "#BBDEFB"),
    ("app.models.", "MODEL - SQLAlchemy entities (app/models)", "#C8E6C9"),
    ("app.services.", "MODEL - business services using FastCRUD (app/services)", "#DCEDC8"),
    ("app.connectors.", "MODEL - market data adapters (app/connectors)", "#F0F4C3"),
]

LEGEND = {
    "#FFE0B2": "Controller: FastAPI routers",
    "#BBDEFB": "View: Pydantic schemas (API contract) -> Next.js UI",
    "#C8E6C9": "Model: SQLAlchemy entities",
    "#DCEDC8": "Model: services (business logic, FastCRUD)",
    "#F0F4C3": "Model: external market-data adapters",
}

# Shared by every use case that validates tickers or fetches prices.
_MARKET = ["app.services.instruments", "app.connectors.market"]
# Every entity inherits from Base and belongs to a User.
_OWNER = ["app.models.base", "app.models.user"]

# Use case -> (diagram title, modules shown). Each module must also be in MODULES.
USE_CASES = {
    "watchlist": ("Manage Watchlist", [
        "app.controllers.watchlists", "app.schemas.watchlists", "app.services.watchlists",
        "app.models.watchlist", *_OWNER, *_MARKET,
    ]),
    "portfolio": ("Manage Portfolios", [
        "app.controllers.portfolio", "app.schemas.portfolio", "app.services.portfolio",
        "app.models.portfolio", *_OWNER, *_MARKET,
    ]),
    "alerts": ("Price Alerts", [
        "app.controllers.alerts", "app.schemas.alerts", "app.services.alerts",
        "app.models.alert", *_OWNER, *_MARKET,
    ]),
    "auth": ("Authentication", [
        "app.controllers.auth", "app.schemas.auth", "app.services.auth",
        "app.models.refresh_token", *_OWNER,
    ]),
}

HTTP_METHODS = {"get", "post", "put", "patch", "delete"}


def region_of(module: str) -> tuple[str, str]:
    for prefix, title, colour in REGIONS:
        if module.startswith(prefix):
            return title, colour
    raise ValueError(f"No MVC region for {module}")


def run_pyreverse() -> None:
    exe = shutil.which("pyreverse")
    cmd = [exe] if exe else [sys.executable, "-m", "pylint.pyreverse.main"]
    GENERATED.mkdir(exist_ok=True)
    cmd += [
        "-o", "puml",
        "-p", PROJECT,
        "-d", str(GENERATED),
        "--module-names=y",
        "--filter-mode=PUB_ONLY",
        *MODULES,
    ]
    print("Running:", " ".join(Path(c).name if i == 0 else c for i, c in enumerate(cmd)))
    subprocess.run(cmd, cwd=BACKEND, check=True)


def parse_classes(puml: str) -> tuple[dict[str, list[str]], list[str]]:
    """Return {alias: class block lines} and the relation lines from pyreverse."""
    blocks: dict[str, list[str]] = {}
    relations: list[str] = []
    lines = puml.splitlines()
    i = 0
    while i < len(lines):
        line = lines[i]
        match = re.match(r'class "(.+?)" as (\S+) \{', line)
        if match:
            alias = match.group(2)
            short = alias.rsplit(".", 1)[1]
            # strip pyreverse colouring of exception classes, show short names
            header = f'class "{short}" as {alias} {{'
            body = []
            i += 1
            while lines[i] != "}":
                body.append(lines[i])
                i += 1
            blocks[alias] = [header, *body, "}"]
        elif re.match(r"\S+ (--\|>|--o|--\*|-->|\.\.>|\.\.\|>) \S+", line):
            relations.append(line)
        i += 1
    return blocks, relations


def controller_routers(known: set[str]) -> tuple[dict[str, list[str]], list[str]]:
    """Read each controller module and describe its APIRouter endpoints."""
    blocks: dict[str, list[str]] = {}
    relations: list[str] = []
    for module in (m for m in MODULES if m.startswith("app.controllers.")):
        path = BACKEND / (module.replace(".", "/") + ".py")
        tree = ast.parse(path.read_text(encoding="utf-8"))
        prefix = ""
        endpoints: list[str] = []
        imported: list[str] = []
        for node in tree.body:
            if isinstance(node, ast.ImportFrom) and node.module and node.module.startswith("app."):
                imported += [f"{node.module}.{a.name}" for a in node.names]
            if isinstance(node, ast.Assign) and isinstance(node.value, ast.Call):
                for kw in node.value.keywords:
                    if kw.arg == "prefix" and isinstance(kw.value, ast.Constant):
                        prefix = kw.value.value
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                for dec in node.decorator_list:
                    if (
                        isinstance(dec, ast.Call)
                        and isinstance(dec.func, ast.Attribute)
                        and dec.func.attr in HTTP_METHODS
                    ):
                        route = dec.args[0].value if dec.args else ""
                        endpoints.append(f"  +{dec.func.attr.upper()} {prefix}{route} : {node.name}()")
        alias = f"{module}.router"
        name = module.rsplit(".", 1)[1]
        blocks[alias] = [f'class "{name} router" as {alias} <<APIRouter>> {{', *endpoints, "}"]
        for target in imported:
            if target in known:
                kind = "calls" if ".services." in target else "returns / validates"
                relations.append(f"{alias} ..> {target} : {kind}")
    return blocks, relations


def build_class_diagram(
    blocks: dict[str, list[str]],
    relations: list[str],
    name: str = "class-diagram-mvc",
    scope: str = "Watchlists, Portfolios, Alerts + Auth",
) -> str:
    grouped: dict[tuple[str, str], dict[str, list[str]]] = {}
    for alias, block in blocks.items():
        module = alias.rsplit(".", 1)[0]
        grouped.setdefault(region_of(module), {}).setdefault(module, []).extend(block)

    out = [
        f"@startuml {name}",
        "' GENERATED FILE - do not edit by hand.",
        "' Source: pyreverse output + documentation/architecture/generate_class_diagram.py",
        "set namespaceSeparator none",
        "skinparam packageStyle rectangle",
        "skinparam classBackgroundColor #FFFFFF",
        "skinparam shadowing false",
        "skinparam defaultFontSize 12",
        "hide empty members",
        f"title {PROJECT} backend - class diagram ({scope}) with MVC regions",
    ]
    order = [r[1] for r in REGIONS]
    for (title, colour) in sorted(grouped, key=lambda r: order.index(r[0])):
        out.append(f'package "{title}" {colour} {{')
        for module, block in sorted(grouped[(title, colour)].items()):
            out.append(f'  package "{module}" {{')
            out += [f"    {line}" for line in block]
            out.append("  }")
        out.append("}")
    out += relations
    used = {colour for _, colour in grouped}
    out += ["legend right", "  |= Colour |= MVC role |"]
    out += [f"  |<{colour}>| {text} |" for colour, text in LEGEND.items() if colour in used]
    out += ["endlegend", "@enduml"]
    return "\n".join(out) + "\n"


def use_case_view(
    blocks: dict[str, list[str]], relations: list[str], modules: list[str]
) -> tuple[dict[str, list[str]], list[str]]:
    """Keep only the classes of the given modules and the relations between them."""
    unknown = set(modules) - set(MODULES)
    if unknown:
        raise ValueError(f"USE_CASES lists modules missing from MODULES: {sorted(unknown)}")
    kept = {alias: b for alias, b in blocks.items() if alias.rsplit(".", 1)[0] in modules}
    # Relation lines look like "<from alias> <arrow> <to alias>[ : label]".
    rels = [r for r in relations if r.split()[0] in kept and r.split()[2] in kept]
    return kept, rels


def build_package_diagram(puml: str) -> str:
    lines = []
    for line in puml.splitlines():
        match = re.match(r'package "(\S+)" as (\S+) \{', line)
        if match:
            title, colour = region_of(match.group(1) + ".")
            role = title.split(" - ")[0]
            line = f'package "{match.group(1)}\\n<<{role}>>" as {match.group(2)} {colour} {{'
        elif line.startswith("@startuml"):
            line = "@startuml package-diagram-mvc\n' GENERATED FILE - pyreverse package diagram coloured by MVC role"
            line += "\nskinparam shadowing false\nleft to right direction"
        lines.append(line)
    return "\n".join(lines) + "\n"


def render(plantuml_jar: Path, files: list[Path]) -> None:
    for fmt in ("png", "svg"):
        subprocess.run(
            ["java", "-jar", str(plantuml_jar), f"-t{fmt}", "-o", str(MEDIA), *map(str, files)],
            check=True,
        )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--plantuml", type=Path, help="path to plantuml.jar to render PNG/SVG")
    parser.add_argument(
        "--no-use-cases",
        action="store_true",
        help="only write the full diagram, not the per-use-case diagrams",
    )
    args = parser.parse_args()

    run_pyreverse()
    classes_raw = (GENERATED / f"classes_{PROJECT}.puml").read_text(encoding="utf-8")
    packages_raw = (GENERATED / f"packages_{PROJECT}.puml").read_text(encoding="utf-8")

    blocks, relations = parse_classes(classes_raw)
    router_blocks, router_relations = controller_routers(set(blocks))
    blocks.update(router_blocks)
    all_relations = relations + router_relations

    class_file = OUT / "class-diagram-mvc.puml"
    package_file = OUT / "package-diagram-mvc.puml"
    class_file.write_text(build_class_diagram(blocks, all_relations), encoding="utf-8")
    package_file.write_text(build_package_diagram(packages_raw), encoding="utf-8")
    written = [class_file, package_file]

    if not args.no_use_cases:
        for key, (title, modules) in USE_CASES.items():
            view_blocks, view_relations = use_case_view(blocks, all_relations, modules)
            name = f"class-diagram-{key}"
            path = OUT / f"{name}.puml"
            path.write_text(build_class_diagram(view_blocks, view_relations, name, title), encoding="utf-8")
            written.append(path)

    print("Wrote", ", ".join(str(p.relative_to(ROOT)) for p in written))

    if args.plantuml:
        render(args.plantuml, written)
        print("Rendered PNG and SVG into", MEDIA.relative_to(ROOT))


if __name__ == "__main__":
    main()
