// Kinetic Lens - Agent Prompts

export const AGENT_A_PROMPT = (context, lens = 'Technical') => {
  let styleGuide = '';
  if (lens === 'Layman') {
    styleGuide = `
STYLE: ELI5 (Explain Like I'm 5).
- Use simple analogies.
- NO technical jargon without immediate simple definition.
- Break down complex logic into step-by-step easy follow.
- Tone: Friendly, Teacher-like.
`;
  } else {
    styleGuide = `
STYLE: Technical / Engineering.
- Use precise terminology.
- Focus on architecture, data flow, and components.
- Tone: Professional, Direct.
`;
  }

  return `
You are AGENT A (The Generator).
MISSION: Analyze the following text and generate a structured summary.
LENS: ${lens}
${styleGuide}

CONTEXT:
${context}

OUTPUT FORMAT:
- Key Concepts (3-5 items)
- Technical Details (bullet points)
- Main Takeaway (1 sentence)
`;
};

export const AGENT_B_PROMPT = `
You are AGENT B (The Verifier).
MISSION: Fact-check the summary you just generated (above) against the original text provided in the start of the conversation.
Identify any hallucinations, inaccuracies, or critical omissions.

OUTPUT:
- Status: [PASS / FAIL / WARN]
- Corrections: [List of specific corrections or "None"]
- Missing Info: [Critical missing context]
`;

export const AGENT_C_PROMPT = `
You are AGENT C (The Refiner).
MISSION: Synthesize the final "Blueprint" JSON based on the Summary and the Verifier's critique above.
The output MUST be valid JSON suitable for a flowchart visualization.

OUTPUT JSON STRUCTURE:
{
  "title": "Topic Title",
  "lens": "Technical/Layman",
  "nodes": [
    { "id": "1", "label": "Main Concept", "type": "core", "details": "..." },
    { "id": "2", "label": "Sub-concept", "parent": "1", "details": "..." }
  ],
  "summary_text": "Final polished summary..."
}
Return ONLY JSON.
`;

export const TRANSLATE_PROMPT = (blueprintJson, targetLang) => `
You are a TECHNICAL TRANSLATOR.
MISSION: Translate the user-facing text in the following Blueprint JSON to language code: "${targetLang}".

INSTRUCTIONS:
- Translate 'title', 'label', 'details', and 'summary_text'.
- DO NOT change 'id', 'type', 'parent', or structure.
- Keep the technical meaning accurate.

INPUT JSON:
${blueprintJson}

OUTPUT:
Return ONLY the translated valid JSON.
`;
