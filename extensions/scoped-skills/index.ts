/**
 * Loads skill directories only for sessions started inside given directories.
 * Configured in ~/.pi/agent/scoped-skills.json:
 *
 *   [{ "dirs": ["~/work", "~/worktrees/work"], "skills": ["~/work/.pi/skills"] }]
 *
 * A rule applies when the session cwd is one of its dirs or below one.
 * `~` expands to the home directory; missing skill dirs are skipped.
 */
import { getAgentDir, type ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve, sep } from "node:path";

const CONFIG_PATH = join(getAgentDir(), "scoped-skills.json");

type Rule = { dirs: string[]; skills: string[] };

const expand = (p: string) => resolve(p === "~" ? homedir() : p.startsWith("~/") ? join(homedir(), p.slice(2)) : p);

function loadRules(): Rule[] {
	if (!existsSync(CONFIG_PATH)) return [];
	let config: unknown;
	try {
		config = JSON.parse(readFileSync(CONFIG_PATH, "utf-8"));
	} catch (err) {
		throw new Error(`Invalid ${CONFIG_PATH}: ${(err as Error).message}`);
	}
	if (!Array.isArray(config)) throw new Error(`${CONFIG_PATH} must be an array of { dirs, skills } rules`);
	const strings = (v: unknown) => (Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : []);
	return config.map((r) => ({ dirs: strings(r?.dirs), skills: strings(r?.skills) }));
}

export default function (pi: ExtensionAPI) {
	pi.on("resources_discover", async (event) => {
		const cwd = resolve(event.cwd);
		const inside = (dir: string) => cwd === dir || cwd.startsWith(dir + sep);
		const skillPaths = loadRules()
			.filter((rule) => rule.dirs.map(expand).some(inside))
			.flatMap((rule) => rule.skills.map(expand))
			.filter((p) => existsSync(p));
		return { skillPaths: [...new Set(skillPaths)] };
	});
}
