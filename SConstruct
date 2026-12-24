"""SCons task entry point for the brunosrz.com monorepo.

Single SConstruct at the repository root orchestrating every app
(apps/web and apps/blog). Quality targets without a suffix run in
all apps; suffixed targets (lint-web, build-blog, deploy-web, ...)
run in one app only.
"""

import asyncio
import json
import os
import shlex
import shutil
import subprocess
import sys

from SCons.Script import Action, AddOption, Environment, GetOption

AddOption(
    "--latest",
    dest="latest",
    action="store_true",
    default=False,
    help="With update, allow dependency updates across declared version ranges.",
)
AddOption(
    "--prod",
    dest="prod",
    action="store_true",
    default=False,
    help="Deploy to the linked Vercel project's production environment.",
)

ROOT = Dir(".").abspath

# app name -> (workspace package, Vercel project, link directory relative to ROOT)
APPS = {
    "web": ("@brunosrz/web", "brunosrz", "."),
    "blog": ("@brunosrz/blog", "blog-brunosrz-com", os.path.join("apps", "blog")),
}
VERCEL = "vercel"
if sys.platform == "win32":
    for candidate in ("vercel.cmd", "vercel.exe", "vercel"):
        found = shutil.which(candidate)
        if found:
            VERCEL = found
            break
else:
    VERCEL = shutil.which("vercel") or VERCEL


async def _run_command(command: list[str], cwd: str = ROOT) -> int:
    """Run a command from the monorepo root and return its exit status."""
    if sys.platform == "win32":
        command_line = subprocess.list2cmdline(command)
        process = await asyncio.create_subprocess_shell(
            command_line,
            cwd=cwd,
            executable=os.environ.get("COMSPEC", "cmd.exe"),
        )
    else:
        process = await asyncio.create_subprocess_shell(
            shlex.join(command),
            cwd=cwd,
        )
    return await process.wait()


async def _run_bun(arguments: list[str]) -> int:
    """Run a Bun task asynchronously and return its exit status."""
    return await _run_command(["bun", *arguments])


async def _run_vercel(arguments: list[str], cwd: str = ROOT) -> int:
    """Run the authenticated Vercel CLI found on PATH."""
    return await _run_command([VERCEL, *arguments], cwd=cwd)


def _check_vercel_auth() -> int:
    """Fail before deploy when the Vercel CLI on PATH has no active login."""
    try:
        result = subprocess.run(
            [VERCEL, "whoami"],
            cwd=ROOT,
            stdin=subprocess.DEVNULL,
            check=False,
        )
    except OSError:
        print(
            "\n[scons deploy] Não encontrei o Vercel CLI no PATH.\n"
            "  Instale-o globalmente e confirme com `vercel --version`.\n"
        )
        return 127
    if result.returncode != 0:
        print(
            "\n[scons deploy] O CLI Vercel encontrado no PATH não está autenticado.\n"
            "  Autentique essa mesma instalação com `vercel login` e confirme\n"
            "  com `vercel whoami` antes de repetir o deploy.\n"
        )
    return result.returncode


def _check_vercel_link(app: str = "web") -> bool:
    """Ensure the app is linked to its own Vercel project."""
    _, project_name, link_dir = APPS[app]
    link_root = os.path.join(ROOT, link_dir)
    link_path = os.path.join(link_root, ".vercel", "project.json")
    if not os.path.isfile(link_path):
        print(
            f"\n[scons deploy] O app `{app}` não está linkado à Vercel.\n"
            f"  Rode `vercel link` em `{link_dir}` e selecione o projeto "
            f"`{project_name}`.\n"
        )
        return False

    try:
        with open(link_path, encoding="utf-8") as link_file:
            project_config = json.load(link_file)
            project_id = (
                project_config.get("projectId", "")
                if isinstance(project_config, dict)
                else ""
            )
            org_id = (
                project_config.get("orgId", "")
                if isinstance(project_config, dict)
                else ""
            )
    except (OSError, json.JSONDecodeError):
        project_id = ""
        org_id = ""

    if not isinstance(project_id, str) or not project_id:
        print(
            "\n[scons deploy] O arquivo de vínculo Vercel não contém projectId válido.\n"
            f"  Rode `vercel link` em `{link_dir}` e selecione o projeto "
            f"`{project_name}`.\n"
        )
        return False

    if not isinstance(org_id, str) or not org_id:
        print(
            "\n[scons deploy] O arquivo de vínculo Vercel não contém orgId válido.\n"
            f"  Rode `vercel link` em `{link_dir}` e selecione o escopo do projeto.\n"
        )
        return False

    try:
        result = subprocess.run(
            [
                VERCEL,
                "project",
                "ls",
                "--format=json",
                "--filter",
                project_name,
                "--scope",
                org_id,
            ],
            cwd=ROOT,
            stdin=subprocess.DEVNULL,
            capture_output=True,
            check=False,
            text=True,
        )
    except OSError:
        print(
            "\n[scons deploy] Não foi possível consultar o projeto na conta Vercel.\n"
            "  Confirme a instalação do CLI e a sessão com `vercel whoami`.\n"
        )
        return False

    if result.returncode != 0:
        print(
            "\n[scons deploy] Não foi possível consultar os projetos no escopo Vercel.\n"
            "  Confirme as permissões da conta com `vercel whoami`.\n"
        )
        return False

    try:
        project_list = json.loads(result.stdout)
        projects = (
            project_list.get("projects", [])
            if isinstance(project_list, dict)
            else []
        )
        if not isinstance(projects, list):
            projects = []
    except json.JSONDecodeError:
        projects = []

    linked_project = next(
        (
            project
            for project in projects
            if isinstance(project, dict) and project.get("id") == project_id
        ),
        None,
    )
    if not linked_project or linked_project.get("name") != project_name:
        print(
            f"\n[scons deploy] O app `{app}` não está linkado ao projeto "
            f"Vercel `{project_name}`.\n"
            f"  Rode `vercel link` em `{link_dir}` e selecione o projeto correto.\n"
        )
        return False
    return True


def _task(
    arguments: list[str],
    runner=_run_bun,
) -> Action:
    """Create an SCons action for a fixed command."""

    def run(target: object, source: object, env: object) -> int:
        return asyncio.run(runner(arguments))

    return Action(run)


def _deploy_task(arguments: list[str], app: str = "web") -> Action:
    """Create a deployment action with auth and project-link preflights."""

    def run(target: object, source: object, env: object) -> int:
        auth_status = _check_vercel_auth()
        if auth_status != 0:
            return auth_status
        if not _check_vercel_link(app):
            return 1
        link_dir = APPS[app][2]
        return asyncio.run(
            _run_vercel(arguments, cwd=os.path.join(ROOT, link_dir))
        )

    return Action(run)


env = Environment()

# Quality targets: no suffix runs in every app through the root scripts;
# a suffix (lint-web, build-blog, ...) runs in a single app.
for task, script in (
    ("lint", "lint"),
    ("typecheck", "typecheck"),
    ("tests", "test"),
    ("build", "build"),
):
    env.AlwaysBuild(env.Alias(task, action=_task(["run", script])))
    for app, (package, _project, _link_dir) in APPS.items():
        env.AlwaysBuild(
            env.Alias(
                f"{task}-{app}",
                action=_task(["run", "--filter", package, script]),
            )
        )

deploy_arguments = ["deploy", "--yes"]
if GetOption("prod"):
    deploy_arguments.append("--prod")
# `deploy` keeps deploying the portfolio (web); use the suffixed
# targets to be explicit about which app goes to Vercel.
env.AlwaysBuild(
    env.Alias("deploy", action=_deploy_task(deploy_arguments))
)
for app in APPS:
    env.AlwaysBuild(
        env.Alias(
            f"deploy-{app}",
            action=_deploy_task(deploy_arguments, app),
        )
    )

update_arguments = ["update"]
if GetOption("latest"):
    update_arguments.append("--latest")
env.AlwaysBuild(env.Alias("update", action=_task(update_arguments)))
