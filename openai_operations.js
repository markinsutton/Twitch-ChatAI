import OpenAI from "openai";
import { buildChatRequest } from "./chat_utils.js";

export class OpenAIOperations {
    constructor(file_context, openai_key, model_name, history_length) {
        this.messages = [{ role: "system", content: file_context }];
        this.openai = new OpenAI({ apiKey: openai_key });
        this.model_name = model_name;
        const limit = Number(history_length);
        this.history_length = Number.isInteger(limit) && limit >= 0 ? limit : 5;
        this.pending = Promise.resolve();
    }

    check_history_length() {
        const storedTurns = (this.messages.length - 1) / 2;
        const excess = storedTurns - this.history_length;
        if (excess > 0) this.messages.splice(1, excess * 2);
    }

    async request(messages) {
        const response = await this.openai.chat.completions.create(
            buildChatRequest(this.model_name, messages)
        );
        const answer = response.choices?.[0]?.message?.content?.trim();
        if (!answer) {
            throw new Error("No assistant text returned (finish reason: " +
                (response.choices?.[0]?.finish_reason ?? "unknown") + ")");
        }
        console.log(`Agent Response: ${answer}`);
        return answer;
    }

    handleError(error) {
        console.error("OpenAI request failed:", {
            status: error?.status,
            code: error?.code,
            param: error?.param,
            message: error?.status === 401 ? "Authentication failed" : error?.message
        });
        return "Sorry, something went wrong. Please try again later.";
    }

    async make_openai_call(text) {
        // Serialize requests so parallel chat messages cannot corrupt conversation history.
        const task = this.pending.then(async () => {
            try {
                const userMessage = { role: "user", content: text };
                const answer = await this.request([...this.messages, userMessage]);
                this.messages.push(userMessage, { role: "assistant", content: answer });
                this.check_history_length();
                return answer;
            } catch (error) {
                return this.handleError(error);
            }
        });
        this.pending = task.then(() => undefined, () => undefined);
        return task;
    }

    async make_openai_call_completion(text) {
        // Prompt mode uses the configured modern model without storing history.
        try {
            return await this.request([{ role: "user", content: text }]);
        } catch (error) {
            return this.handleError(error);
        }
    }
}
