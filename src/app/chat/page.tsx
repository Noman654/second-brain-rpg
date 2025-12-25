import GemmaChat from '@/components/GemmaChat';
import { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Gemma 3 1B Chat',
    description: 'Client-side chat with Gemma 3 1B',
};

export default function ChatPage() {
    return (
        <div className="container mx-auto py-10">
            <h1 className="text-3xl font-bold mb-6 text-center">Browser-Side AI</h1>
            <GemmaChat />
            <div className="mt-8 text-center text-sm text-muted-foreground max-w-2xl mx-auto">
                <p>
                    This chat runs using a Remote API (Hugging Face) for instant access.
                    No huge downloads required.
                </p>
            </div>
        </div>
    );
}
