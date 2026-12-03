import type { AssistantMessage } from "@earendil-works/pi-ai/compat";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

// Side calls through ctx.modelRegistry don't land in the session's messages, so
// the footer cost and /session stats miss them unless recorded here.
export function recordUsage(pi: ExtensionAPI, kind: string, response: AssistantMessage, note?: string): void {
	if (!response.usage?.totalTokens) return;
	try {
		pi.appendUsage({ kind, provider: response.provider, model: response.model, usage: response.usage, note });
	} catch {
		// Session gone (shutdown or switch mid-call); nothing to attribute to.
	}
}
