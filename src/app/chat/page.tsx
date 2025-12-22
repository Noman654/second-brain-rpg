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
                    This chat runs entirely in your browser using Google&apos;s Gemma 3 1B model (via MediaPipe).
                    The model weights (~530MB) are downloaded to your device cache on first load.
                    No data is sent to a server for inference.
                </p>
            </div>
        </div>
    );
}
