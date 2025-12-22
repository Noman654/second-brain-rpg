
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        const { model, messages, stream } = await req.json();

        // Default to a Gemma model if not specified, but usually passed from client
        const ollamaModel = model || 'gemma2:2b';

        const response = await fetch('http://127.0.0.1:11434/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: ollamaModel,
                messages: messages, // Ollama expects { role: 'user'|'assistant', content: string }[]
                stream: stream ?? false, // Disable streaming for first pass simplicity, or pass valid bool
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            return NextResponse.json({ error: `Ollama Error: ${response.status} - ${errorText}` }, { status: response.status });
        }

        const data = await response.json();
        return NextResponse.json(data);

    } catch (error) {
        console.error('Proxy Error:', error);
        return NextResponse.json({ error: 'Failed to connect to Ollama' }, { status: 500 });
    }
}
