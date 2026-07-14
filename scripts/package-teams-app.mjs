// Builds appPackage/build/teams-app.zip — the file you upload to Teams
// (Apps > Manage your apps > Upload a custom app) or to the Developer Portal.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkgDir = join(root, "appPackage");
const buildDir = join(pkgDir, "build");
const zipPath = join(buildDir, "teams-app.zip");

// Regenerate icons so the package is always complete.
execFileSync(process.execPath, [join(root, "scripts", "generate-icons.mjs")], {
  stdio: "inherit",
});

const manifest = readFileSync(join(pkgDir, "manifest.json"), "utf8");
if (manifest.includes("YOUR-TUNNEL-DOMAIN")) {
  console.warn(
    "\nWARNING: appPackage/manifest.json still contains the YOUR-TUNNEL-DOMAIN placeholder.\n" +
      "Replace it with your https tunnel/hosting domain before uploading to Teams.\n"
  );
}

mkdirSync(buildDir, { recursive: true });
if (existsSync(zipPath)) rmSync(zipPath);
execFileSync("zip", ["-j", zipPath, "manifest.json", "color.png", "outline.png"], {
  cwd: pkgDir,
  stdio: "inherit",
});
console.log(`\nCreated ${zipPath}`);
