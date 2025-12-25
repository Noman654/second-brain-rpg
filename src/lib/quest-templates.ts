export type QuestCategory = 'learning' | 'building' | 'health' | 'finance' | 'creative';

export interface QuestTemplate {
    id: string;
    category: QuestCategory;
    title: string;
    description: string;
    icon: string;
    suggestedDifficulty: 'EASY' | 'MEDIUM' | 'HARD' | 'EPIC';
    suggestedArea?: string; // Suggested realm name
    aiPrompt: string; // Prompt for AI milestone generation
    defaultMilestones: string[]; // Fallback if AI fails
}

export const QUEST_TEMPLATES: QuestTemplate[] = [
    // Learning Templates
    {
        id: 'learn-programming',
        category: 'learning',
        title: 'Learn a Programming Language',
        description: 'Master a new programming language from basics to building projects',
        icon: '💻',
        suggestedDifficulty: 'MEDIUM',
        suggestedArea: 'Intellect',
        aiPrompt: 'List 5-8 steps to learn a programming language',
        defaultMilestones: [
            'Setup development environment',
            'Learn basic syntax and data types',
            'Practice with coding exercises',
            'Build a small project',
            'Study advanced concepts',
            'Contribute to open source'
        ]
    },
    {
        id: 'read-book',
        category: 'learning',
        title: 'Read a Book',
        description: 'Complete reading a book and retain key insights',
        icon: '📚',
        suggestedDifficulty: 'EASY',
        suggestedArea: 'Intellect',
        aiPrompt: 'List 3-5 steps to read and understand a book',
        defaultMilestones: [
            'Read chapters 1-5',
            'Read chapters 6-10',
            'Summarize key points',
            'Write a review or reflection'
        ]
    },
    {
        id: 'online-course',
        category: 'learning',
        title: 'Complete an Online Course',
        description: 'Finish an online course and apply the knowledge',
        icon: '🎓',
        suggestedDifficulty: 'MEDIUM',
        suggestedArea: 'Intellect',
        aiPrompt: 'List 4-6 steps to complete an online course effectively',
        defaultMilestones: [
            'Watch introduction modules',
            'Complete first half of course',
            'Finish all course content',
            'Complete final project',
            'Get certificate'
        ]
    },

    // Building Templates
    {
        id: 'build-web-app',
        category: 'building',
        title: 'Build a Web Application',
        description: 'Create and deploy a full-stack web application',
        icon: '🚀',
        suggestedDifficulty: 'HARD',
        suggestedArea: 'Intellect',
        aiPrompt: 'List 6-10 steps to build and deploy a web application',
        defaultMilestones: [
            'Design UI/UX mockups',
            'Setup project structure',
            'Build frontend components',
            'Create backend API',
            'Integrate database',
            'Add authentication',
            'Test thoroughly',
            'Deploy to production'
        ]
    },
    {
        id: 'side-project',
        category: 'building',
        title: 'Launch a Side Project',
        description: 'Take a project idea from concept to launch',
        icon: '💡',
        suggestedDifficulty: 'EPIC',
        suggestedArea: 'Wealth',
        aiPrompt: 'List 7-10 steps to launch a side project',
        defaultMilestones: [
            'Validate idea with research',
            'Create MVP plan',
            'Build core features',
            'Get first users',
            'Gather feedback',
            'Iterate and improve',
            'Launch publicly'
        ]
    },
    {
        id: 'portfolio',
        category: 'building',
        title: 'Create a Portfolio',
        description: 'Build a professional portfolio website',
        icon: '🎨',
        suggestedDifficulty: 'MEDIUM',
        suggestedArea: 'Charisma',
        aiPrompt: 'List 5-7 steps to create a professional portfolio',
        defaultMilestones: [
            'Choose design style',
            'Write about section',
            'Add project showcases',
            'Create contact form',
            'Deploy and share'
        ]
    },

    // Health Templates
    {
        id: 'workout-routine',
        category: 'health',
        title: 'Start a Workout Routine',
        description: 'Build a consistent exercise habit',
        icon: '💪',
        suggestedDifficulty: 'MEDIUM',
        suggestedArea: 'Strength',
        aiPrompt: 'List 4-6 steps to start a workout routine',
        defaultMilestones: [
            'Research workout plans',
            'Create weekly schedule',
            'Complete first week',
            'Track progress for 2 weeks',
            'Adjust and optimize routine'
        ]
    },
    {
        id: 'healthy-diet',
        category: 'health',
        title: 'Improve Diet',
        description: 'Develop healthier eating habits',
        icon: '🥗',
        suggestedDifficulty: 'MEDIUM',
        suggestedArea: 'Strength',
        aiPrompt: 'List 5-7 steps to improve diet and eating habits',
        defaultMilestones: [
            'Track current eating habits',
            'Research nutrition basics',
            'Plan healthy meals',
            'Prep meals for the week',
            'Stick to plan for 2 weeks'
        ]
    },

    // Finance Templates
    {
        id: 'create-budget',
        category: 'finance',
        title: 'Create a Budget',
        description: 'Set up a personal budget and track expenses',
        icon: '💰',
        suggestedDifficulty: 'EASY',
        suggestedArea: 'Wealth',
        aiPrompt: 'List 4-6 steps to create and maintain a budget',
        defaultMilestones: [
            'Track all expenses for 1 month',
            'Categorize spending',
            'Set budget limits',
            'Use budgeting app',
            'Review and adjust monthly'
        ]
    },
    {
        id: 'emergency-fund',
        category: 'finance',
        title: 'Build Emergency Fund',
        description: 'Save 3-6 months of expenses',
        icon: '🏦',
        suggestedDifficulty: 'HARD',
        suggestedArea: 'Wealth',
        aiPrompt: 'List 5-8 steps to build an emergency fund',
        defaultMilestones: [
            'Calculate monthly expenses',
            'Set savings goal',
            'Automate monthly transfers',
            'Reach 1 month saved',
            'Reach 3 months saved',
            'Reach 6 months saved'
        ]
    },

    // Creative Templates
    {
        id: 'write-blog',
        category: 'creative',
        title: 'Write a Blog Post',
        description: 'Research, write, and publish a blog post',
        icon: '✍️',
        suggestedDifficulty: 'EASY',
        suggestedArea: 'Charisma',
        aiPrompt: 'List 4-6 steps to write and publish a blog post',
        defaultMilestones: [
            'Choose topic and research',
            'Create outline',
            'Write first draft',
            'Edit and refine',
            'Publish and share'
        ]
    },
    {
        id: 'youtube-video',
        category: 'creative',
        title: 'Create a YouTube Video',
        description: 'Plan, record, edit, and upload a video',
        icon: '🎥',
        suggestedDifficulty: 'MEDIUM',
        suggestedArea: 'Charisma',
        aiPrompt: 'List 5-8 steps to create a YouTube video',
        defaultMilestones: [
            'Plan video concept',
            'Write script',
            'Record footage',
            'Edit video',
            'Create thumbnail',
            'Upload and optimize'
        ]
    }
];

export const TEMPLATE_CATEGORIES = [
    { id: 'learning', label: 'Learning', icon: '📚' },
    { id: 'building', label: 'Building', icon: '🏗️' },
    { id: 'health', label: 'Health', icon: '💪' },
    { id: 'finance', label: 'Finance', icon: '💰' },
    { id: 'creative', label: 'Creative', icon: '🎨' }
] as const;
