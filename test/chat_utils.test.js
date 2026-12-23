import test from "node:test";
import assert from "node:assert/strict";
import { buildChatRequest, isEnabled, parseCommands, extractCommandPrompt } from "../chat_utils.js";

test("Luna uses modern parameters with reasoning disabled", () => {
    const messages = [{ role: "user", content: "Hello" }];
    assert.deepEqual(buildChatRequest("gpt-6-luna", messages), {
        model: "gpt-6-luna", messages, max_completion_tokens: 256, reasoning_effort: "none"
    });
});

test("Luna snapshots use modern parameters and legacy models omit reasoning_effort", () => {
    assert.equal(buildChatRequest("gpt-6-luna-2026-09-22", []).reasoning_effort, "none");
    const legacy = buildChatRequest("gpt-4o-mini", []);
    assert.equal(legacy.max_completion_tokens, 256);
    assert.equal("max_tokens" in legacy, false);
    assert.equal("reasoning_effort" in legacy, false);
});

test("commands accept case-insensitive aliases and strip the entire command", () => {
    const commands = parseCommands("!GPT, !ask, !gpt ");
    assert.deepEqual(commands, ["!gpt", "!ask"]);
    assert.equal(extractCommandPrompt("!GPT Hello there", commands), "Hello there");
    assert.equal(extractCommandPrompt("!ask   How are you?", commands), "How are you?");
    assert.equal(extractCommandPrompt("!gpt", commands), "");
    assert.equal(extractCommandPrompt("!gptxyz Hello", commands), null);
    assert.equal(extractCommandPrompt("Normal chat", commands), null);
    assert.deepEqual(parseCommands(""), ["!gpt"]);
});

test("environment flags handle string false, true and missing values", () => {
    assert.equal(isEnabled("false"), false);
    assert.equal(isEnabled(undefined), false);
    assert.equal(isEnabled(" TRUE "), true);
});
