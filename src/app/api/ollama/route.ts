import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        const { messages, model, system } = await req.json();

        // Default System Prompt (Helpful Assistant)
        const defaultSystemPrompt = `You are an intelligent AI assistant for the "Second Brain RPG" app. 
Your goal is to help the user manage their tasks, habits, and knowledge base. 
Be concise, encouraging, and helpful. Use markdown for better formatting if needed.
Current User Context: The user is likely working on their productivity or learning goals.`;

        // Use provided system prompt or default
        const systemPrompt = system || defaultSystemPrompt;

        // Separate history and current prompt from the messages array
        // We assume the last message is the "User Request"
        const currentPrompt = messages[messages.length - 1];
        const history = messages.slice(0, -1);

        // Construct the full prompt with clear sections
        const prompt = `${systemPrompt}

Conversation History:
${history.map((m: any) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`).join('\n')}

User Request:
${currentPrompt?.content || ""}

Assistant:`;

        const response = await fetch('https://ollama.com/api/generate', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${process.env.OLLAMA_CLOUD_API_KEY}`,
                // 'Content-Type': 'text/plain', // User originally requested text/plain but JSON body works best with fetch default or app/json. 
                // Let's stick to simple fetch default or standard application/json unless strictly needed.
                // The user's curl used text/plain but sent JSON body. I'll use application/json to be safe/standard.
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: model || "gemma3:4b-cloud",
                prompt: prompt,
                stream: false
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            return NextResponse.json({ error: `Cloud API Error: ${response.status} - ${errorText}` }, { status: response.status });
        }

        const data = await response.json();

        // Map the "generate" response format to what GemmaChat expects (chat format)
        return NextResponse.json({
            message: {
                role: 'assistant',
                content: data.response // The 'generate' endpoint usually returns 'response' field
            }
        });

    } catch (error) {
        console.error('Cloud API Error:', error);
        return NextResponse.json({ error: 'Failed to connect to Cloud API' }, { status: 500 });
    }
}
