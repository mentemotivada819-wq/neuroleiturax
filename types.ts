

export interface MindMapNode {
  name: string;
  children?: MindMapNode[];
}

export interface BookCore {
  theme: string;
  thesis: string;
  structure: string;
  concepts: string[];
  methods: string[];
  myths: string[];
}

export interface ExecutiveSynthesis {
  basic: string;
  intermediate: string;
  advanced: string;
}

export interface ActionPlanDay {
  day: number;
  focus: string;
  actions: string[];
}

export interface MegaMiniBook {
  title: string;
  intro: string;
  chapters: {
    title: string;
    content: string;
    keyTakeaway: string;
  }[];
}

export interface BlogPost {
    title: string;
    slug: string;
    metaDescription: string;
    keywords: string[];
    contentHtml: string; // The full article content
    imagePrompt: string; // Prompt to generate a relevant image
}

export interface MonetizationStrategy {
  miniCourse: {
    title: string;
    modules: string[];
    targetAudience: string;
  };
  ebook: {
    title: string;
    outline: string[];
  };
  podcast: {
    concept: string;
    episodeIdeas: string[];
  };
  digitalProducts: string[]; // e.g., Templates, Communities, etc.
}

// New Interface for the Deep Dive Strategy
export interface DetailedStrategy {
    strategyTitle: string;
    objective: string;
    pricingModel: string;
    targetAvatar: string;
    uniqueValueProposition: string;
    salesFunnel: string[];
    executionPlan: {
        phase: string;
        steps: string[];
    }[];
    marketingHooks: string[];
}

export interface ChecklistExpansion {
    originalPoint: string;
    practicalVariations: {
        scenario: string;
        application: string;
    }[];
    shortVideoScript: {
        hook: string; // 3 seconds
        body: string; // 40 seconds
        cta: string; // Call to action
        visualSuggestion: string;
    };
}

// New Interface for Daily Deep Dive
export interface SpreadsheetData {
    title: string;
    headers: string[];
    rows: string[][];
}

export interface DayDeepDive {
    day: number;
    focus: string;
    narrativeScript: string; // The spoken guide for the user
    visualSteps: {
        time: string;
        instruction: string;
        visualCue: string; // Description of an image showing what to do
    }[];
    resources: SpreadsheetData[]; // Spreadsheets or Templates
}

export interface NeuroOutput {
  summaryHighPerformance: string; // 5% summary
  eli5: string; // Feynman technique
  technicalPremium: string; // Deep mastery
  checklist: string[];
  actionPlan: ActionPlanDay[];
  insights: string[]; // 10 insights
  quotes: string[]; // 10 key quotes
  storytelling: string; // Narrative version
  megaMiniBook: MegaMiniBook;
  monetization: MonetizationStrategy;
  blogStrategy: BlogPost[]; 
}

export interface VisualAssets {
  alexAvatar?: string; // Base64 image
  sarahAvatar?: string; // Base64 image
  conceptArt?: string[]; // Array of Base64 images for slides
}

export interface NeuroReadData {
  title: string;
  author: string;
  inputType: 'book' | 'video' | 'article' | 'other'; // Track source type
  core: BookCore;
  synthesis: ExecutiveSynthesis;
  output: NeuroOutput;
  mindMap: MindMapNode;
  visuals?: VisualAssets;
}

export enum AppState {
  IDLE,
  SCANNING,
  ANALYZING,
  GENERATING_VISUALS,
  COMPLETE,
  ERROR
}