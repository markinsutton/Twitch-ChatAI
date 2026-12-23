import test from "node:test";
import assert from "node:assert/strict";
import { OpenAIOperations } from "../openai_operations.js";

test("requests are serialized and keep only complete successful turns", async () => {
    const bot = new OpenAIOperations("System context", "test-key", "gpt-6-luna", 1);
    const requests = [];
    bot.openai = { chat: { completions: { create: async request => {
        requests.push(structuredClone(request));
        return { choices: [{ message: { content: "Reply " + requests.length } }] };
    } } } };
    assert.deepEqual(await Promise.all([bot.make_openai_call("First"), bot.make_openai_call("Second")]), ["Reply 1", "Reply 2"]);
    assert.deepEqual(requests[1].messages.map(m => m.content), ["System context", "First", "Reply 1", "Second"]);
    assert.deepEqual(bot.messages.map(m => m.content), ["System context", "Second", "Reply 2"]);
    assert.equal(requests[0].reasoning_effort, "none");
});

test("empty model replies do not corrupt conversation history", async () => {
    const bot = new OpenAIOperations("Context", "test-key", "gpt-6-luna", 3);
    bot.openai = { chat: { completions: { create: async () => ({ choices: [{ message: { content: null }, finish_reason: "length" }] }) } } };
    assert.match(await bot.make_openai_call("Question"), /Sorry/);
    assert.deepEqual(bot.messages, [{ role: "system", content: "Context" }]);
});

test("prompt mode uses the configured model without storing conversation history", async () => {
    const bot = new OpenAIOperations("Context", "test-key", "gpt-6-luna", 3);
    let request;
    bot.openai = { chat: { completions: { create: async r => {
        request = r;
        return { choices: [{ message: { content: "Answer" } }] };
    } } } };
    assert.equal(await bot.make_openai_call_completion("Prompt"), "Answer");
    assert.equal(request.model, "gpt-6-luna");
    assert.deepEqual(request.messages, [{ role: "user", content: "Prompt" }]);
    assert.equal(bot.messages.length, 1);
});
