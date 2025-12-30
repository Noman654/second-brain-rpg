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
    const { isModelLoaded, isLoading: isModelLoading, progress: downloadProgress, loadingText, loadModel, error: modelError, generateResponse } = useWebLLM();

    const scrollAreaRef = useRef<HTMLDivElement>(null);

    const [backend, setBackend] = useState<'webllm' | 'ollama'>('webllm');
    const [ollamaModel, setOllamaModel] = useState('gemma3:4b-cloud'); // Default to cloud model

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
        if (backend === 'webllm' && !isModelLoaded) return;

        const userMessage = input.trim();
        setInput('');
        setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
        setChatLoading(true);

        try {
            if (backend === 'webllm' && isModelLoaded) {
                // Use remote API via provider (WebLLM)
                const reply = await generateResponse([
                    ...messages.map(m => ({ role: m.role === 'model' ? 'assistant' : 'user', content: m.content })),
                    { role: 'user', content: userMessage }
                ]);
                setMessages(prev => [...prev, { role: 'model', content: reply }]);
            } else if (backend === 'ollama') {
                // Cloud Ollama API (now at /api/ollama)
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
                            Cloud (Ollama)
                        </Button>
                    </div>
                </div>

                {backend === 'webllm' && (
                    <>
                        {!isModelLoaded && !isModelLoading && (
                            <div className="flex flex-col gap-4 p-4 border rounded-md bg-muted/20 items-center text-center">
                                <p className="text-sm text-muted-foreground">
                                    Connect to <b>Remote AI Helper</b> (Powered by Hugging Face).
                                    <br />
                                    Instant access, no download required.
                                </p>
                                <Button onClick={loadModel} className="w-full">
                                    Connect Remote AI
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
                        <div className="text-xs text-muted-foreground ml-auto">
                            Requires <code> OLLAMA_CLOUD_API_KEY</code> env var.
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
                                ? (isModelLoaded ? "Type a message..." : "Connect to AI to chat")
                                : "Message Cloud Ollama..."
                        }
                        disabled={chatLoading || (backend === 'webllm' && !isModelLoaded)}
                    />
                    <Button type="submit" disabled={chatLoading || (backend === 'webllm' && !isModelLoaded)}>
                        <Send className="h-4 w-4" />
                        <span className="sr-only">Send</span>
                    </Button>
                </form>
            </CardFooter>
        </Card>
    );
}
