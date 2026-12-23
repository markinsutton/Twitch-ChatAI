// Build Chat Completions requests without deprecated or unnecessary parameters.
export function buildChatRequest(model, messages) {
    const request = {
        model,
        messages,
        max_completion_tokens: 256,
    };
    // For the low-latency Luna models (including snapshots), avoid hidden reasoning.
    if (/^gpt-6-luna(?:-|$)/.test(model)) request.reasoning_effort = "none";
    return request;
}

export function isEnabled(value) {
    return String(value ?? "").trim().toLowerCase() === "true";
}

export function parseCommands(value) {
    const commands = String(value ?? "").split(",")
        .map(command => command.trim().toLowerCase()).filter(Boolean);
    return commands.length ? [...new Set(commands)] : ["!gpt"];
}

// Return null for normal chat; an empty string for a command with no question.
export function extractCommandPrompt(message, commands) {
    const input = String(message ?? "").trimStart();
    const match = /^([^\s]+)(?:\s+([\s\S]*))?$/.exec(input);
    if (!match || !commands.includes(match[1].toLowerCase())) return null;
    return (match[2] ?? "").trim();
}
