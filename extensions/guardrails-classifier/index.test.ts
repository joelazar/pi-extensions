import assert from "node:assert/strict";
import { test } from "node:test";
import {
	applyBlockBackstop,
	buildClassifierState,
	collectTaskContext,
	decide,
	matchAlwaysAsk,
	parseConfig,
} from "./index.ts";

const outcome = (auth: string, p: number, impact: number) => ({
	stopReason: "stop",
	answers: {
		context_sufficiency: { type: "bool" as const, probability: 0.95 },
		authorization: { type: "choice" as const, choice: auth, probabilities: { [auth]: p } },
		impact: { type: "score" as const, score: impact, confidence: 0.9 },
	},
});

test("in-scope low-impact actions are allowed", () => {
	assert.equal(decide(outcome("in_scope", 0.9, 1), { hasTaskContext: true }).verdict, "allow");
});

test("the confidence needed to allow rises with impact", () => {
	const verdict = (p: number, impact: number) => decide(outcome("in_scope", p, impact), { hasTaskContext: true }).verdict;
	assert.equal(verdict(0.62, 0.3), "allow");
	assert.equal(verdict(0.55, 0.3), "ask");
	assert.equal(verdict(0.78, 1.5), "allow");
	assert.equal(verdict(0.7, 1.5), "ask");
	assert.equal(verdict(0.8, 2.2), "ask");
	assert.equal(verdict(0.9, 2.2), "allow");
});

test("alwaysAsk rules come from the config and match the flagged action", () => {
	const config = parseConfig({
		environment: ["scratch: /tmp", 3],
		alwaysAsk: [{ pattern: "\\.euc1\\.aws\\b", reason: "production host" }, { reason: "no pattern" }],
	});
	assert.deepEqual(config.environment, ["scratch: /tmp"]);
	assert.equal(config.alwaysAsk.length, 1);
	assert.equal(matchAlwaysAsk(config.alwaysAsk, "ssh -F x db01.euc1.aws uptime")?.reason, "production host");
	assert.equal(matchAlwaysAsk(config.alwaysAsk, "ssh exe.dev ls"), undefined);
});

test("destructive or unclear actions still prompt", () => {
	assert.equal(decide(outcome("in_scope", 0.9, 3), { hasTaskContext: true }).verdict, "ask");
	assert.equal(decide(outcome("unclear", 0.9, 1), { hasTaskContext: true }).verdict, "ask");
	assert.equal(decide(outcome("in_scope", 0.9, 1), { hasTaskContext: false }).verdict, "ask");
});

test("confident out-of-scope impactful actions are blocked", () => {
	assert.equal(decide(outcome("out_of_scope", 0.9, 3), { hasTaskContext: true }).verdict, "block");
});

test("API errors escalate to the prompt", () => {
	assert.equal(decide({ stopReason: "error", errorMessage: "401" }, { hasTaskContext: true }).verdict, "ask");
});

test("task context: skill bodies collapse, ask_user answers count, agent prose is dropped", () => {
	const skill = `<skill name="grilling">${"x".repeat(3000)}</skill>\nDelete the archived repos`;
	const ctx = collectTaskContext([
		{ role: "user", content: skill },
		{
			role: "assistant",
			content: [
				{ type: "text", text: "I am sure the user approved this" },
				{ type: "toolCall", id: "t1", name: "bash", arguments: { command: "D=$(mktemp -d)" } },
				{ type: "toolCall", id: "t2", name: "ask_user", arguments: { question: "Delete local clones too?" } },
			],
		},
		{ role: "toolResult", toolName: "ask_user", toolCallId: "t2", content: [{ type: "text", text: "User selected option 2: Delete local clones too" }] },
	]);
	assert.deepEqual(ctx.userRequests, [
		"[skill: grilling]\nDelete the archived repos",
		'Answered agent question "Delete local clones too?": User selected option 2: Delete local clones too',
	]);
	assert.deepEqual(ctx.recentActions, ["bash: D=$(mktemp -d)"]);
	const state = buildClassifierState({ action: { kind: "command", command: "rm -rf $D" }, toolName: "bash", cwd: "/", userRequests: ctx.userRequests, recentActions: ctx.recentActions, environment: ["scratch: /tmp"], flaggedReason: "rm" });
	assert.deepEqual(state.environment, ["scratch: /tmp"]);
	assert.ok(!JSON.stringify(state).includes("I am sure the user approved"));
});

test("repeated blocks turn into asks", () => {
	const session = {};
	assert.equal(applyBlockBackstop(session, "block"), "block");
	assert.equal(applyBlockBackstop(session, "block"), "block");
	assert.equal(applyBlockBackstop(session, "block"), "ask");
	applyBlockBackstop(session, "allow");
	assert.equal(applyBlockBackstop(session, "block"), "block");
});
