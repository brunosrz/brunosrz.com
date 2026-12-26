import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

const sconstruct = (await readFile("../../SConstruct", "utf8")).replaceAll(
  "\r\n",
  "\n",
);
const preCommitConfig = await readFile("../../.pre-commit-config.yaml", "utf8");
const ciWorkflow = await readFile("../../.github/workflows/ci.yml", "utf8");
const readme = (await readFile("README.md", "utf8")).replaceAll("\r\n", "\n");
const viteConfig = await readFile("vite.config.ts", "utf8");

interface PackageManifest {
  name: string;
  private: boolean;
  packageManager: string;
  scripts: { deploy: string; lint: string; test: string };
  devDependencies: { nitro: string; prettier: string };
}

const manifest: PackageManifest = JSON.parse(
  await readFile("package.json", "utf8"),
);

describe("scaffold tooling", () => {
  it("uses Bun and exposes the expected quality scripts", () => {
    expect(manifest.name).toMatch(/^@brunosrz\/(web|blog)$/);
    expect(manifest.private).toBe(true);
    expect(manifest.packageManager).toMatch(/^bun@/);
    expect(manifest.scripts.lint).toEqual(expect.any(String));
    expect(manifest.scripts.test).toMatch(/vitest run/);
    expect(manifest.devDependencies.prettier).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it("routes quality and update tasks through Bun in SCons", () => {
    for (const task of ["lint", "typecheck", "tests", "build"]) {
      expect(sconstruct).toContain(`"${task}"`);
      expect(sconstruct).toContain('f"{task}-{app}"');
    }
    expect(sconstruct).toContain('Alias("update"');
    expect(sconstruct).toContain('Alias("deploy"');
    expect(sconstruct).toContain('f"deploy-{app}"');
    expect(sconstruct).toContain(
      'return await _run_command(["bun", *arguments])',
    );
    expect(sconstruct).toContain(
      "return await _run_command([VERCEL, *arguments], cwd=cwd)",
    );
    expect(sconstruct).toContain('update_arguments.append("--latest")');
  });

  it("configures Nitro and Vercel deploy commands through SCons", () => {
    expect(viteConfig).toContain('import { nitro } from "nitro/vite"');
    expect(viteConfig).toContain("nitro(),");
    expect(manifest.devDependencies.nitro).toBe("3.0.261029-rc");
    expect(manifest.scripts.deploy).toBe("scons -C ../.. deploy-blog");
    expect(sconstruct).toContain('("vercel.cmd", "vercel.exe", "vercel")');
    expect(sconstruct).toContain('deploy_arguments = ["deploy", "--yes"]');
    expect(sconstruct).toContain('[VERCEL, "whoami"]');
    expect(sconstruct).toContain('".vercel", "project.json"');
    expect(sconstruct).toContain('"projectId"');
    expect(sconstruct).toContain('"orgId"');
    expect(sconstruct).toContain('"--format=json"');
    expect(sconstruct).toContain("action=_deploy_task(deploy_arguments)");
    expect(sconstruct).toContain('deploy_arguments.append("--prod")');
    expect(readme).toContain("vercel whoami");
    expect(readme).toContain("projeto\n`blog-brunosrz-com`");
    expect(readme).not.toContain("bunx vercel@65.9.0");
    expect(readme).toContain("bun run deploy` neste app também passa pelo");
    expect(readme).toContain("scons deploy-blog --prod");
    expect(readme).toContain("scons deploy-blog prod");
  });

  it("runs formatting and translation ordering hooks with the project config", () => {
    expect(preCommitConfig).toContain("minimum_pre_commit_version: 3.2.0");
    expect(preCommitConfig).toContain("entry: bun run prettier --write");
    expect(preCommitConfig).toContain(
      "entry: python utils/sort_translation_keys.py --check",
    );
    expect(preCommitConfig).toContain("entry: bun run oxlint");
  });

  it("installs Bun and reruns the pull request title check after edits", () => {
    expect(ciWorkflow).toContain(
      "uses: oven-sh/setup-bun@0c5077e51419868618aeaa5fe8019c62421857d6",
    );
    expect(ciWorkflow).toContain("run: bun install --frozen-lockfile");
    expect(ciWorkflow).toMatch(
      /pull_request:\s+types: \[opened, synchronize, reopened, edited\]/,
    );
  });
});

describe("portfolio project references", () => {
  it("links Vectora to its feature overview", () => {
    expect(readme).toMatch(/\[Vectora\]\(https:\/\/vectora\.chat\/features\)/);
  });

  it("does not misattribute Vectora as Delivery Express", () => {
    expect(readme).not.toMatch(/Delivery Express \([^)]*vectora\.chat/);
    expect(readme).toContain("Ability System e Delivery Express");
  });
});
