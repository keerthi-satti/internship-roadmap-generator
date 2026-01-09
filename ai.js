// ai.js

// TODO: Replace with your actual Gemini API Key
const API_KEY = ".................";

let cachedModelName = null;

// Function to find a working model for your specific API key
async function discoverModel() {
    if (cachedModelName) return cachedModelName;

    const listUrl = `https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`;
    try {
        const response = await fetch(listUrl);
        if (response.ok) {
            const data = await response.json();
            // Look for a flash or pro model that supports generateContent
            const model = data.models.find(m =>
                (m.name.includes('flash') || m.name.includes('pro')) &&
                m.supportedGenerationMethods.includes('generateContent')
            );
            if (model) {
                console.log("Automatically discovered working model:", model.name);
                cachedModelName = model.name; // This will be like "models/gemini-1.5-flash"
                return cachedModelName;
            }
        }
    } catch (e) {
        console.warn("Model discovery failed, using fallbacks:", e);
    }

    // Default fallbacks if discovery fails
    return "models/gemini-1.5-flash";
}

export const generateRoadmap = async (userData) => {
    // Construct strict prompt
    const prompt = `
SYSTEM:
You are an expert internship preparation architect for top companies like Google, Microsoft, and Amazon.
Your goal is to create a highly detailed, week-by-week actionable roadmap.

RULES:
- Output must be valid JSON only. Do not include markdown code fence blocks.
- The JSON must match the specific schema below.
- "tasks" must be specific, actionable items (e.g. "Solve 5 array problems on LeetCode", not just "Study Arrays").
- "resources" must be specific URLs or names of high-quality learning material.
- Provide at least 2 resources per week.

INPUT CONTEXT:
- Degree: B.Tech
- Year: ${userData.year}
- CGPA: ${userData.cgpa}
- Role: ${userData.role}
- Company: ${userData.company}
- Skills to Build Upon: ${userData.skills}
- Timeline: ${userData.timeline}
- Weekly Hours: ${userData.hours}

JSON SCHEMA:
{
  "targetRole": "String",
  "targetCompany": "String",
  "overview": "String (Brief motivational summary)",
  "skillStack": {
    "core": ["Skill 1", "Skill 2"],
    "supporting": ["Skill 1", "Skill 2"]
  },
  "phases": [
    {
      "phaseName": "Phase 1: Foundations (Week 1-4)",
      "weeks": [
        {
          "week": "Week 1",
          "theme": "Data Structures Basics",
          "tasks": ["Task 1", "Task 2", "Task 3"],
          "resources": [
            { "name": "Resource Title", "url": "URL or Description" }
          ]
        }
      ]
    }
  ]
}
`;

    try {
        const fullModelName = await discoverModel();
        console.log(`Using model: ${fullModelName}`);

        // Construct URL - Note: fullModelName already contains 'models/'
        const baseUrl = "https://generativelanguage.googleapis.com/v1beta";
        const API_URL = `${baseUrl}/${fullModelName}:generateContent?key=${API_KEY}`;

        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{ text: prompt }]
                }]
            })
        });

        if (!response.ok) {
            let errorMessage = "API Error";
            try {
                const errorData = await response.json();
                errorMessage = errorData.error?.message || response.statusText;
            } catch (e) { }
            throw new Error(`[${fullModelName}] ${errorMessage}`);
        }

        const data = await response.json();

        if (!data.candidates || data.candidates.length === 0) {
            throw new Error("No response generated. Maybe safety filters blocked it?");
        }

        let generatedText = data.candidates[0].content.parts[0].text;
        generatedText = generatedText.replace(/```json/g, '').replace(/```/g, '').trim();

        const roadmapJSON = JSON.parse(generatedText);
        return { success: true, roadmap: roadmapJSON };

    } catch (error) {
        console.error("Gemini API Error:", error);
        return { success: false, error: error.message };
    }
};

// Fallback generator returning JSON
export const generateFallbackRoadmap = (userData) => {
    return {
        targetRole: userData.role,
        targetCompany: userData.company,
        overview: "This is a fallback roadmap generated because the API Key was invalid or missing. Focus on these core fundamentals.",
        skillStack: {
            core: ["Data Structures & Algorithms", "System Design Basics", "Object-Oriented Programming"],
            supporting: ["Git/GitHub", "Communication Skills", "Resume Building"]
        },
        phases: [
            {
                phaseName: "Phase 1: Core DSA Patterns",
                weeks: [
                    {
                        week: "Week 1",
                        theme: "Arrays & Hashing",
                        tasks: [
                            "Solve 'Contains Duplicate' on LeetCode",
                            "Solve 'Valid Anagram' on LeetCode",
                            "Solve 'Two Sum' on LeetCode",
                            "Understand Hash Map time complexity (O(1) lookups)"
                        ],
                        resources: [
                            { "name": "NeetCode - Arrays & Hashing", "url": "https://neetcode.io/" },
                            { "name": "MDN - JavaScript Arrays", "url": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array" }
                        ]
                    },
                    {
                        week: "Week 2",
                        theme: "Two Pointers & Sliding Window",
                        tasks: [
                            "Solve 'Valid Palindrome'",
                            "Solve 'Best Time to Buy and Sell Stock'",
                            "Practice variable-size sliding window problems"
                        ],
                        resources: [
                            { "name": "Grokking the Coding Interview", "url": "https://www.educative.io/" }
                        ]
                    }
                ]
            },
            {
                phaseName: "Phase 2: Advanced Topics",
                weeks: [
                    {
                        week: "Week 3",
                        theme: "Trees & Graphs",
                        tasks: [
                            "Implement Binary Search Tree (BST)",
                            "Solve 'Maximum Depth of Binary Tree'",
                            "Learn BFS and DFS traversal algorithms"
                        ],
                        resources: [
                            { "name": "GeeksForGeeks - Binary Trees", "url": "https://www.geeksforgeeks.org/binary-tree-data-structure/" }
                        ]
                    }
                ]
            }
        ]
    };
};
