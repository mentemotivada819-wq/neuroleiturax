

import { GoogleGenAI, Type, Schema, Modality } from "@google/genai";
import { NeuroReadData, VisualAssets, DetailedStrategy, ChecklistExpansion, DayDeepDive } from "../types";

const getAiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error("API Key not found");
  return new GoogleGenAI({ apiKey });
};

const mindMapSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    children: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          children: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                children: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: { name: { type: Type.STRING } },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};

const responseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "The EXACT title of the book, video, or article found via search." },
    author: { type: Type.STRING, description: "The Author name or YouTube Channel Name." },
    inputType: { type: Type.STRING, enum: ['book', 'video', 'article', 'other'] },
    core: {
      type: Type.OBJECT,
      properties: {
        theme: { type: Type.STRING, description: "Central theme based on the description/content" },
        thesis: { type: Type.STRING, description: "The main argument derived from the video description or book summary" },
        structure: { type: Type.STRING, description: "Logical structure description" },
        concepts: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Fundamental concepts extracted from content" },
        methods: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Methods and principles" },
        myths: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Common errors or myths debunked" },
      },
    },
    synthesis: {
      type: Type.OBJECT,
      properties: {
        basic: { type: Type.STRING, description: "Executive synthesis level 1" },
        intermediate: { type: Type.STRING, description: "Executive synthesis level 2" },
        advanced: { type: Type.STRING, description: "Executive synthesis level 3" },
      },
    },
    output: {
      type: Type.OBJECT,
      properties: {
        summaryHighPerformance: { type: Type.STRING, description: "Concise high performance summary (5% length equivalent)" },
        eli5: { type: Type.STRING, description: "Feynman technique explanation (simple language)" },
        technicalPremium: { type: Type.STRING, description: "Deep mastery technical version" },
        checklist: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Practical application checklist" },
        actionPlan: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              day: { type: Type.INTEGER },
              focus: { type: Type.STRING },
              actions: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
          description: "7 day action plan",
        },
        insights: { type: Type.ARRAY, items: { type: Type.STRING }, description: "10 key insights" },
        quotes: { type: Type.ARRAY, items: { type: Type.STRING }, description: "10 key quotes (or key phrases from video)" },
        storytelling: { type: Type.STRING, description: "Narrative version for memory reinforcement" },
        megaMiniBook: {
            type: Type.OBJECT,
            properties: {
                title: { type: Type.STRING },
                intro: { type: Type.STRING },
                chapters: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            title: { type: Type.STRING },
                            content: { type: Type.STRING },
                            keyTakeaway: { type: Type.STRING }
                        }
                    }
                }
            }
        },
        monetization: {
            type: Type.OBJECT,
            properties: {
                miniCourse: {
                    type: Type.OBJECT,
                    properties: {
                        title: { type: Type.STRING },
                        modules: { type: Type.ARRAY, items: { type: Type.STRING }},
                        targetAudience: { type: Type.STRING }
                    }
                },
                ebook: {
                    type: Type.OBJECT,
                    properties: {
                        title: { type: Type.STRING },
                        outline: { type: Type.ARRAY, items: { type: Type.STRING }}
                    }
                },
                podcast: {
                    type: Type.OBJECT,
                    properties: {
                        concept: { type: Type.STRING },
                        episodeIdeas: { type: Type.ARRAY, items: { type: Type.STRING }}
                    }
                },
                digitalProducts: { type: Type.ARRAY, items: { type: Type.STRING }}
            }
        },
        blogStrategy: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    title: { type: Type.STRING },
                    slug: { type: Type.STRING },
                    metaDescription: { type: Type.STRING },
                    keywords: { type: Type.ARRAY, items: { type: Type.STRING }},
                    contentHtml: { type: Type.STRING, description: "LONG FORM CONTENT REQUIRED (1500-3000 words). Full blog post content formatted with standard HTML tags (<h2>, <h3>, <p>, <ul>, <li>, <blockquote>) optimized for WordPress import. ESCAPE DOUBLE QUOTES." },
                    imagePrompt: { type: Type.STRING }
                }
            },
            description: "3 complete, long-form blog post variations (1500+ words each) based on the content"
        }
      },
    },
    mindMap: mindMapSchema,
  },
  required: ["title", "author", "core", "synthesis", "output", "mindMap"],
};

// Helper to extract JSON from text even if it has markdown wrappers
function extractJSON(text: string): string {
    const startIndex = text.indexOf('{');
    const endIndex = text.lastIndexOf('}');
    if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
        return text.substring(startIndex, endIndex + 1);
    }
    return text;
}

export const analyzeBook = async (input: string): Promise<NeuroReadData> => {
  const ai = getAiClient();
  
  // ROBUST URL DETECTION: Find http/https url anywhere in the string
  const urlMatch = input.match(/(https?:\/\/[^\s]+)/);
  const detectedUrl = urlMatch ? urlMatch[0] : null;
  const isUrl = !!detectedUrl;
  const isYoutube = detectedUrl ? (detectedUrl.includes('youtube.com') || detectedUrl.includes('youtu.be')) : false;

  let contextData = input;

  // STEP 1: Context Gathering (Pipeline Separation)
  // If it's a URL, we MUST use tools to read it.
  if (isUrl && detectedUrl) {
      try {
        let specializedInstruction = "";
        
        if (isYoutube) {
            specializedInstruction = `
                THIS IS A YOUTUBE VIDEO URL.
                
                **CRITICAL TASK FOR LONG VIDEOS:**
                This video might be very long (1h, 3h, 5h+). 
                Do NOT just read the title. You MUST reconstruct the content structure.

                1. **TITLE & CHANNEL**: Find the exact video title and channel name.
                2. **TIMESTAMPS / CHAPTERS**: Search specifically for "timestamps", "chapters", "outline", or "table of contents" in the video description or comments.
                3. **TRANSCRIPT/SUMMARY**: Use Google Search to find external summaries, transcripts, or notes for this video title.
                4. **STRUCTURE RECONSTRUCTION**: If it's a long lecture/podcast, identify the sub-topics discussed in Hour 1, Hour 2, etc.
                
                Output the report in CHRONOLOGICAL ORDER:
                - Introduction
                - Middle Sections (Key topics per hour/chapter)
                - Conclusion
            `;
        } else {
            specializedInstruction = `
                THIS IS A WEB ARTICLE OR BLOG POST.
                1. **METADATA**: Find Title, Author, and Publication Date.
                2. **FULL READ**: Read the main content, ignoring ads or navigation.
            `;
        }

        const searchPrompt = `
            You are a Deep Analysis Research Agent.
            TARGET URL: "${detectedUrl}"
            
            ${specializedInstruction}

            **TASK**: 
            Perform a comprehensive search about this URL. 
            Synthesize a detailed report covering the full arc of the content.
            If specific chapters are found, list them.
            
            Report Language: Portuguese.
        `;
        
        const searchResponse = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: searchPrompt,
            config: {
                tools: [{ googleSearch: {} }],
                temperature: 0.1 // Keep it factual
            }
        });
        
        if (searchResponse.text) {
            contextData = `URL ANALYZED: ${detectedUrl}\n\nCONTEXT REPORT FROM SEARCH:\n${searchResponse.text}`;
            // If the search didn't give much, append the original input as hint
            if (searchResponse.text.length < 100) {
                 contextData += `\n\nOriginal User Input Hint: ${input}`;
            }
        }
      } catch (e) {
          console.warn("Search step failed, falling back to direct analysis", e);
          contextData = `URL: ${detectedUrl}. (Search tool failed, please analyze based on URL pattern or internal knowledge known about this link)`;
      }
  }

  // STEP 2: Structured Generation (JSON Mode)
  // Now that we have context (or the raw book title), we generate the JSON.
  
  const analysisPrompt = `
    You are NeuroLeitura X, a Universal Content Intelligence System.
    
    SOURCE MATERIAL:
    ${contextData}
    
    TARGET LANGUAGE: Portuguese (Brasil).
    METHODOLOGY: "VencerLeitura" (WinReading).
    OBJECTIVE: Deep Comprehension + Monetization + Content Creation.

    **INSTRUCTIONS:**
    1. Analyze the provided source material deeply.
    2. **TITLE ACCURACY**: Use the EXACT title found in the source material.
    3. **LONG CONTENT STRATEGY**: 
       - If the source is a LONG VIDEO (1h+), the 'Mega Mini Book' chapters MUST reflect the entire duration.
       - Do not summarize only the first 5 minutes.
       - Break down the content into logical "Chapters" based on the topics discussed throughout the video.
    4. **BLOG POSTS**: Generate 3 variations (1500-3000 words each). Use standard HTML tags.
    5. **CRITICAL**: Return ONLY valid JSON. Escape all double quotes inside strings.

    If the search report is thin, rely on your internal training data regarding the video title/author to fill in the deep details.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: analysisPrompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema,
        temperature: 0.4,
      },
    });

    let text = response.text;
    if (!text) throw new Error("No data received from NeuroRead X core.");
    
    // Ensure we parse strictly
    const jsonString = extractJSON(text);
    return JSON.parse(jsonString) as NeuroReadData;

  } catch (error) {
    console.error("NeuroRead X Analysis Failed:", error);
    throw error;
  }
};

export const generateDetailedRevenueStrategy = async (strategyType: string, bookTitle: string, coreTheme: string, initialIdea: string): Promise<DetailedStrategy> => {
    const ai = getAiClient();
    
    const prompt = `
        You are a World-Class Digital Product Strategist (Product Launch Expert).
        
        TASK: Create a comprehensive, "Ready-to-Execute" Master Plan for a: ${strategyType}.
        CONTEXT: Based on the book/content "${bookTitle}" with the theme "${coreTheme}".
        INITIAL IDEA: ${initialIdea}
        
        OUTPUT FORMAT: JSON (Strict).
        LANGUAGE: Portuguese (Brazil).
        
        REQUIREMENTS:
        1. **Strategy Title**: A catchy, high-converting name for this product.
        2. **Objective**: What is the clear goal? (e.g., "Generate 10k in 30 days").
        3. **Pricing Model**: Suggest a specific price and justification (e.g., "R$ 97,00 - Tripwire Strategy").
        4. **Target Avatar**: Who exactly buys this? (Psychographics).
        5. **Unique Value Proposition**: Why this?
        6. **Sales Funnel**: 3-5 stages of the funnel (e.g., Ad -> Landing Page -> VSL -> Checkout -> Upsell).
        7. **Marketing Hooks**: 3 powerful headlines/angles for ads or social media.
        8. **Execution Plan**: A step-by-step chronological guide (Phase 1: Planning, Phase 2: Creation, Phase 3: Launch).

        SCHEMA:
        {
            "strategyTitle": "string",
            "objective": "string",
            "pricingModel": "string",
            "targetAvatar": "string",
            "uniqueValueProposition": "string",
            "salesFunnel": ["string"],
            "executionPlan": [
                { "phase": "string", "steps": ["string"] }
            ],
            "marketingHooks": ["string"]
        }
    `;

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json"
        }
    });

    const text = response.text;
    if(!text) throw new Error("Failed to generate strategy");
    return JSON.parse(extractJSON(text)) as DetailedStrategy;
}

export const expandChecklistItem = async (checklistPoint: string, bookTitle: string): Promise<ChecklistExpansion> => {
    const ai = getAiClient();

    const prompt = `
        You are a High-Performance Productivity Coach and Viral Content Strategist.
        
        TASK: Expand on a specific checklist item from the book "${bookTitle}".
        CHECKLIST POINT: "${checklistPoint}"
        
        GOALS:
        1. **Practical Variations**: Provide 5-7 concrete, variable ways to apply this advice in real life (Personal, Business, Relationships, etc.).
        2. **Viral Short Video Script**: Create a script for a TikTok/Reels/YouTube Short (max 60s) teaching this specific point.
        
        LANGUAGE: Portuguese (Brazil).
        OUTPUT FORMAT: JSON.

        SCHEMA:
        {
            "originalPoint": "string",
            "practicalVariations": [
                { "scenario": "string (e.g., 'At Work')", "application": "string (Specific action)" }
            ],
            "shortVideoScript": {
                "hook": "string (First 3 seconds, impactful)",
                "body": "string (The core lesson, fast paced)",
                "cta": "string (Call to action)",
                "visualSuggestion": "string (What should be on screen)"
            }
        }
    `;

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: { responseMimeType: "application/json" }
    });

    const text = response.text;
    if (!text) throw new Error("Failed to expand checklist");
    return JSON.parse(extractJSON(text)) as ChecklistExpansion;
};

export const expandActionPlanDay = async (day: number, focus: string, bookTitle: string): Promise<DayDeepDive> => {
    const ai = getAiClient();

    const prompt = `
        You are an Elite Executive Project Manager.
        
        TASK: Create a "Deep Dive" Execution Guide for Day ${day} of an Action Plan.
        BOOK: "${bookTitle}"
        FOCUS: "${focus}"
        
        REQUIREMENTS:
        1. **Narrative Script**: A script (approx 2 mins read) that acts as a coach guiding the user through the day's tasks. Motivational but strictly practical.
        2. **Visual Step-by-Step**: Breakdown the day into specific steps. For each step, provide a description of a "Visual Cue" (like an image or diagram) that would explain it.
        3. **Professional Spreadsheet/Resource**: Design a spreadsheet structure (Title, Headers, and 2-3 Example Rows) that the user should create/use to track this day's work.
        
        LANGUAGE: Portuguese (Brazil).
        OUTPUT FORMAT: JSON.

        SCHEMA:
        {
            "day": ${day},
            "focus": "string",
            "narrativeScript": "string",
            "visualSteps": [
                { "time": "string (e.g. '08:00')", "instruction": "string", "visualCue": "string (Description of image/diagram)" }
            ],
            "resources": [
                { 
                    "title": "string (e.g., 'Tracker de Produtividade.xlsx')", 
                    "headers": ["string", "string"], 
                    "rows": [ ["string", "string"], ["string", "string"] ] 
                }
            ]
        }
    `;

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: { responseMimeType: "application/json" }
    });

    const text = response.text;
    if (!text) throw new Error("Failed to expand action plan day");
    return JSON.parse(extractJSON(text)) as DayDeepDive;
};

async function generateImage(prompt: string): Promise<string | undefined> {
    const ai = getAiClient();
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [{ text: prompt }]
            }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return part.inlineData.data;
            }
        }
    } catch (e) {
        console.warn("Image generation failed for prompt:", prompt, e);
        return undefined;
    }
    return undefined;
}

export const generateVisuals = async (data: NeuroReadData): Promise<VisualAssets> => {
    // Generate Caricatures for Alex and Sarah
    const alexPrompt = `A friendly, energetic hand-drawn caricature of a male podcast host named Alex, wearing headphones, modern style, white background, expressive face.`;
    const sarahPrompt = `A calm, intelligent hand-drawn caricature of a female expert named Sarah, wearing glasses and a blazer, holding a book, modern style, white background.`;
    
    // Generate Concept Art for the book (Title/Theme)
    const conceptPrompt = `A creative, artistic hand-drawn caricature style illustration representing the concept of "${data.core.theme}" from "${data.title}", white background, visual metaphor, clean lines.`;

    const [alex, sarah, concept] = await Promise.all([
        generateImage(alexPrompt),
        generateImage(sarahPrompt),
        generateImage(conceptPrompt)
    ]);

    return {
        alexAvatar: alex,
        sarahAvatar: sarah,
        conceptArt: concept ? [concept] : []
    };
};

export const generatePodcastAudio = async (data: NeuroReadData): Promise<string> => {
    const ai = getAiClient();

    const scriptPrompt = `
        You are a professional scriptwriter for a "Deep Dive" educational podcast.
        Target Language: Portuguese (Brazil).
        Source Material: "${data.title}" by ${data.author}.
        Theme: "${data.core.theme}".

        Characters:
        - Alex (Host): Enthusiastic, curious, represents the learner. Asks "Why?", "How?", and "Can you give an example?".
        - Sarah (Expert): Lead NeuroRead Analyst. Calm, articulate, uses analogies. Explains concepts deeply but simply.

        Goal: Create a substantial, educational conversation (approx 4-5 minutes speaking time) that truly teaches the listener the core of the content.

        Structure:
        1. **The Hook**: Alex introduces the problem/topic.
        2. **The Thesis**: Sarah reveals the core argument or insight based on the text provided.
        3. **Deep Dive 1 (Concept)**: Discuss the most important concept: "${data.core.concepts[0]}". Sarah must use a metaphor or real-world example to explain it.
        4. **Deep Dive 2 (Method/Insight)**: Alex asks about practical application. Sarah explains a key method or insight.
        5. **The "Aha!" Moment**: Discuss a common myth or mistake.
        6. **Conclusion**: Summary and final motivating thought.

        Formatting Rules:
        - Format strictly as a dialogue: "Alex: [Text]", "Sarah: [Text]".
        - Do NOT use scene descriptions like *laughs* or [Intro music].
        - Ensure the names "Alex" and "Sarah" are always used at the start of the line.
        - Make it conversational but dense with value.
    `;

    let script = "";
    try {
        const scriptResponse = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: scriptPrompt,
        });
        script = scriptResponse.text || "";
        
        if (!script || script.length < 50) {
            script = `Alex: Vamos analisar ${data.title}. Sarah: O tema central é ${data.core.theme}.`;
        }
    } catch (error) {
        console.error("Script generation failed, using fallback.");
        script = `Alex: Vamos analisar ${data.title}. Sarah: O tema central é ${data.core.theme}.`;
    }

    const ttsPrompt = `TTS the following conversation between Alex and Sarah:\n\n${script}`;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: ttsPrompt }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    multiSpeakerVoiceConfig: {
                        speakerVoiceConfigs: [
                            { speaker: 'Alex', voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } } },
                            { speaker: 'Sarah', voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } }
                        ]
                    }
                }
            }
        });

        const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!audioData) throw new Error("Audio generation failed");
        return audioData;

    } catch (error) {
        console.error("Audio Generation Failed:", error);
        throw error;
    }
}

// Strip HTML tags for TTS
function stripHtml(html: string): string {
   const tmp = document.createElement("DIV");
   tmp.innerHTML = html;
   return tmp.textContent || tmp.innerText || "";
}

// Unified Speech Generation Function
export const generateSpeech = async (input: string, voice: 'male' | 'female', isHtml: boolean = false): Promise<string> => {
    const ai = getAiClient();
    const cleanText = isHtml ? stripHtml(input) : input;
    
    // Truncate if extremely long to avoid API limits
    const textToRead = cleanText.substring(0, 8000); 

    const voiceName = voice === 'male' ? 'Puck' : 'Kore';

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: textToRead }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: voiceName }
                    }
                }
            }
        });

        const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!audioData) throw new Error("Audio generation failed");
        return audioData;

    } catch (error) {
        console.error("Speech Generation Failed:", error);
        throw error;
    }
};

// Deprecated alias for compatibility if needed, but we will update components to use generateSpeech
export const generateBlogAudio = async (htmlContent: string, gender: 'male' | 'female'): Promise<string> => {
    return generateSpeech(htmlContent, gender, true);
};