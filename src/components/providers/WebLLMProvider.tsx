'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

// Remote API Configuration
const API_URL = 'https://nauman-tih-small-llm.hf.space/chat';
const API_TOKEN = process.env.NEXT_PUBLIC_HF_API_TOKEN || '';

interface WebLLMContextType {
    // Legacy properties for compatibility during migration (will be deprecated)
    engine: any | null;
    isLoading: boolean;
    isModelLoaded: boolean;
    progress: number;
    loadingText: string;
    loadModel: () => Promise<void>;

    // Core functionality
    generateResponse: (messages: any[]) => Promise<string>;
    error: string | null;
}

const WebLLMContext = createContext<WebLLMContextType | undefined>(undefined);

export function WebLLMProvider({ children }: { children: ReactNode }) {
    // Remote API is always ready
    const [isLoading, setIsLoading] = useState(false);
    const [isModelLoaded, setIsModelLoaded] = useState(true);
    const [progress, setProgress] = useState(0);
    const [loadingText, setLoadingText] = useState('');
    const [error, setError] = useState<string | null>(null);

    // Dummy loadModel (remote AI is always "ready")
    const loadModel = async () => {
        // No-op for remote API
    };

    const generateResponse = async (messages: any[]) => {
        // Convert chat history to a simplified prompt string
        const lastMessage = messages[messages.length - 1];
        const promptText = lastMessage?.content || "Hello";

        const makeRequest = async (retryCount = 0): Promise<string> => {
            try {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

                const response = await fetch(API_URL, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ prompt: promptText }),
                    signal: controller.signal
                });

                clearTimeout(timeoutId);

                if (!response.ok) {
                    const errText = await response.text();
                    throw new Error(`API Error: ${response.status} ${errText}`);
                }

                const data = await response.json();

                // DEBUG LOGGING
                console.log("=== API DEBUG ===");
                console.log("PROMPT SENT:", promptText);
                console.log("RAW API RESPONSE:", JSON.stringify(data, null, 2));
                console.log("================");

                let generatedText = "";

                // Handle /chat endpoint format: { response: "...", prompt: "..." }
                if (data.response) {
                    generatedText = data.response;
                }
                // Handle array response (common in HF TGI)
                else if (Array.isArray(data) && data.length > 0) {
                    generatedText = data[0].generated_text || JSON.stringify(data);
                }
                // Handle standard HF format
                else {
                    generatedText = data.generated_text || (typeof data === 'string' ? data : JSON.stringify(data));
                }

                // Cleanup: The /chat endpoint returns conversation format like:
                // "user\n<prompt>\nmodel\n<response>"
                // We need to extract only the part after "model\n"

                // Split by lines and remove role markers
                const lines = generatedText.split('\n');
                const cleanedLines: string[] = [];
                let skipUntilModel = true;

                for (const line of lines) {
                    const trimmed = line.trim();
                    if (trimmed === 'model') {
                        skipUntilModel = false;
                        continue;
                    }
                    if (trimmed === 'user' || trimmed === 'json' || trimmed.startsWith('```')) {
                        continue;
                    }
                    if (!skipUntilModel && trimmed) {
                        cleanedLines.push(trimmed);
                    }
                }

                return cleanedLines.join('\n').trim();

            } catch (err: any) {
                console.error(`Remote AI Error (Attempt ${retryCount + 1}):`, err);

                if (retryCount < 1) {
                    alert("Unable to connect to AI. Retrying now...");
                    return makeRequest(retryCount + 1);
                }

                setError(err.message);
                throw err;
            }
        };

        return makeRequest();
    };

    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) return null;

    return (
        <WebLLMContext.Provider value={{
            engine: null, // No local engine
            isLoading,
            isModelLoaded,
            progress,
            loadingText,
            loadModel,
            generateResponse,
            error
        }}>
            {children}
        </WebLLMContext.Provider>
    );
}

export const useWebLLM = () => {
    const context = useContext(WebLLMContext);
    if (context === undefined) {
        throw new Error('useWebLLM must be used within a WebLLMProvider');
    }
    return context;
};
