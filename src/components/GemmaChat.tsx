'use client';

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, Send } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { useWebLLM } from '@/components/providers/WebLLMProvider';

type Message = {
    role: 'user' | 'model';
    content: string;
};

export default function GemmaChat() {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [chatLoading, setChatLoading] = useState(false);

    // WebLLM Context
    const { engine, isLoading: isModelLoading, progress: downloadProgress, loadingText, loadModel, error: modelError } = useWebLLM();

    const scrollAreaRef = useRef<HTMLDivElement>(null);

    const [backend, setBackend] = useState<'webllm' | 'ollama'>('webllm');
    const [ollamaModel, setOllamaModel] = useState('gemma2:2b');

    useEffect(() => {
        // Scroll to bottom when messages change
        if (scrollAreaRef.current) {
            const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
            if (scrollContainer) {
                scrollContainer.scrollTop = scrollContainer.scrollHeight;
            }
        }
    }, [messages]);

    const handleSend = async () => {
        if (!input.trim()) return;
        if (backend === 'webllm' && !engine) return;

        const userMessage = input.trim();
        setInput('');
        setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
        setChatLoading(true);

        try {
            if (backend === 'webllm' && engine) {
                const response = await engine.chat.completions.create({
                    messages: [
                        ...messages.map(m => ({ role: m.role === 'model' ? 'assistant' : 'user', content: m.content })),
                        { role: 'user', content: userMessage }
                    ] as any,
                });
                const reply = response.choices[0]?.message?.content || "";
                setMessages(prev => [...prev, { role: 'model', content: reply }]);
            } else if (backend === 'ollama') {
                // Ollama Integration
                const response = await fetch('/api/ollama', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        model: ollamaModel,
                        messages: [...messages, { role: 'user', content: userMessage }]
                    })
                });

                const data = await response.json();
                if (data.error) throw new Error(data.error);

                setMessages(prev => [...prev, { role: 'model', content: data.message?.content || "No response" }]);
            }
        } catch (error: any) {
            console.error('Error generating response:', error);
            setMessages(prev => [...prev, { role: 'model', content: `Error: ${error.message || 'Unknown error'}` }]);
        } finally {
            setChatLoading(false);
        }
    };

    return (
        <Card className="w-full max-w-2xl mx-auto h-[700px] flex flex-col">
            <CardHeader>
                <div className="flex justify-between items-center mb-4">
                    <CardTitle>Gemma Chat</CardTitle>
                    <div className="flex gap-2">
                        <Button
                            variant={backend === 'webllm' ? "default" : "outline"}
                            onClick={() => setBackend('webllm')}
                            size="sm"
                        >
                            Browser (WebLLM)
                        </Button>
                        <Button
                            variant={backend === 'ollama' ? "default" : "outline"}
                            onClick={() => setBackend('ollama')}
                            size="sm"
                        >
                            Or (Ollama)
                        </Button>
                    </div>
                </div>

                {backend === 'webllm' && (
                    <>
                        {!engine && !isModelLoading && (
                            <div className="flex flex-col gap-4 p-4 border rounded-md bg-muted/20 items-center text-center">
                                <p className="text-sm text-muted-foreground">
                                    Load <b>Gemma (Edge Optimized)</b> directly in your browser using WebGPU.
                                    <br />
                                    First load will download ~1.4GB of data.
                                </p>
                                <Button onClick={loadModel} className="w-full">
                                    Load Model (WebLLM)
                                </Button>
                            </div>
                        )}
                        {isModelLoading && (
                            <div className="flex flex-col items-center justify-center gap-2 text-sm text-muted-foreground p-4">
                                <div className="flex items-center gap-2">
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    <span>{loadingText || "Initializing..."}</span>
                                </div>
                                <Progress value={downloadProgress} className="w-full" />
                                <span className="text-xs">{Math.round(downloadProgress)}%</span>
                            </div>
                        )}
                        {modelError && (
                            <div className="text-sm text-red-500 p-2 text-center">{modelError}</div>
                        )}
                    </>
                )}

                {backend === 'ollama' && (
                    <div className="flex gap-2 p-4 border rounded-md bg-muted/20 items-center">
                        <span className="text-sm font-medium">Model:</span>
                        <Input
                            value={ollamaModel}
                            onChange={(e) => setOllamaModel(e.target.value)}
                            className="h-8 w-40"
                        />
                        <div className="text-xs text-muted-foreground ml-2">
                            Ensure <code>ollama serve</code> is running.
                        </div>
                    </div>
                )}

            </CardHeader>
            <CardContent className="flex-1 overflow-hidden p-0">
                <ScrollArea className="h-full p-4" ref={scrollAreaRef}>
                    <div className="flex flex-col gap-4">
                        {messages.map((msg, index) => (
                            <div
                                key={index}
                                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'
                                    }`}
                            >
                                <div
                                    className={`max-w-[80%] rounded-lg p-3 ${msg.role === 'user'
                                        ? 'bg-primary text-primary-foreground'
                                        : 'bg-muted'
                                        }`}
                                >
                                    {msg.content}
                                </div>
                            </div>
                        ))}
                        {chatLoading && (
                            <div className="flex justify-start">
                                <div className="max-w-[80%] rounded-lg p-3 bg-muted flex items-center gap-2">
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Thinking...
                                </div>
                            </div>
                        )}
                    </div>
                </ScrollArea>
            </CardContent>
            <CardFooter className="p-4 pt-0">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        handleSend();
                    }}
                    className="flex w-full gap-2"
                >
                    <Input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder={
                            backend === 'webllm'
                                ? (engine ? "Type a message..." : "Load model to chat")
                                : "Message Ollama..."
                        }
                        disabled={chatLoading || (backend === 'webllm' && !engine)}
                    />
                    <Button type="submit" disabled={chatLoading || (backend === 'webllm' && !engine)}>
                        <Send className="h-4 w-4" />
                        <span className="sr-only">Send</span>
                    </Button>
                </form>
            </CardFooter>
        </Card>
    );
}
