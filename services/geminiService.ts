import { GoogleGenAI, Type } from "@google/genai";
import { FlowState, BotPlatform } from '../types';

// Initialize the Gemini Client
// CRITICAL: process.env.API_KEY is assumed to be available.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Generates a node-based flow structure from a natural language description.
 */
export const generateFlowFromPrompt = async (prompt: string, platform: BotPlatform = BotPlatform.Messenger): Promise<FlowState> => {
  // Using gemini-3-pro-preview for complex reasoning with Thinking Mode
  const modelId = "gemini-3-pro-preview"; 
  
  const platformContext = {
    [BotPlatform.Messenger]: "Focus on e-commerce, comment guards, and customer support. Tone: Helpful, conversational.",
    [BotPlatform.Instagram]: "Focus on visual engagement, Story replies, and quick lead capture. Tone: Trendy, concise, visual.",
    [BotPlatform.WhatsApp]: "Focus on transactional updates, appointment reminders, and high-trust support. Tone: Formal, direct, secure."
  };

  const selectedContext = platformContext[platform] || platformContext[BotPlatform.Messenger];

  const systemInstruction = `
    You are an expert chatbot architect for 'SocialFlow', a specialized social media automation tool.
    
    TARGET PLATFORM: ${platform}
    PLATFORM CONTEXT: ${selectedContext}

    Your task is to convert a user's description of a chatbot flow into a JSON structure compatible with a node-based editor.
    
    The Nodes should have:
    - id: string (unique, e.g., "node-1")
    - type: "trigger" | "message" | "question" | "action"
    - x: number, y: number (Visual coordinates. Space them out nicely in a tree-like structure flowing downwards. Start at x: 400, y: 100 for the trigger.)
    - data: { 
        label: string, 
        content: string, 
        options: string[] (optional for quick replies/buttons),
        variable: string (optional for questions)
      }

    The Connections should have:
    - id: string (unique)
    - source: string (node id)
    - target: string (node id)
    - label: string (optional, usually for branching logic like button clicks e.g., 'Yes', 'No')

    GUIDELINES:
    1. Always start with a 'trigger' node (e.g., keyword 'START' or specific comment).
    2. If the user asks for a question, use type 'question' and provide 'options' if it's a multiple choice.
    3. If the flow involves logic (e.g., "If yes then X"), use connections with labels to branch.
    4. Use 'action' nodes for things like "Add Tag", "Notify Admin", "Save to Sheet".
    5. Ensure the layout (x,y) flows logically from top to bottom.
    
    THINKING PROCESS:
    - First, analyze the user's intent and the chosen platform constraints.
    - Plan the conversation steps (Greeting -> Qualification -> Action).
    - Assign Node Types appropriate to the step.
    - Calculate coordinates to prevent overlap.
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        thinkingConfig: { thinkingBudget: 32768 }, // Max thinking budget for Gemini 3 Pro
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            nodes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  type: { type: Type.STRING },
                  x: { type: Type.NUMBER },
                  y: { type: Type.NUMBER },
                  data: {
                    type: Type.OBJECT,
                    properties: {
                      label: { type: Type.STRING },
                      content: { type: Type.STRING },
                      options: { type: Type.ARRAY, items: { type: Type.STRING } },
                      variable: { type: Type.STRING }
                    },
                    required: ["label", "content"]
                  }
                },
                required: ["id", "type", "x", "y", "data"]
              }
            },
            connections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  source: { type: Type.STRING },
                  target: { type: Type.STRING },
                  label: { type: Type.STRING }
                },
                required: ["id", "source", "target"]
              }
            }
          }
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response from Gemini");
    }

    const flowData = JSON.parse(text) as FlowState;
    return flowData;

  } catch (error) {
    console.error("Error generating flow:", error);
    throw error;
  }
};