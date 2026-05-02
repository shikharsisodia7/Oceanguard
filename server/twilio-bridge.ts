import type { Server } from "http";
import { textToSpeechBuffer } from "./elevenlabs";
import { snowflakeCortexComplete } from "./snowflake";
import { storage } from "./storage";
import { syncToMongo } from "./mongodb";
import { getPublicServerDomain as getServerDomain } from "./serverDomain";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const groqApiKey = process.env.GROQ_API_KEY;
const groq = groqApiKey
  ? new OpenAI({
      apiKey: groqApiKey,
      baseURL: "https://api.groq.com/openai/v1",
    })
  : null;

const FALLBACK_QUESTIONS: Record<string, string> = {
  access: "Got it. Could you tell me a bit about how the cleanup crew would access the site — is there parking nearby, or any gates we'd need to coordinate?",
  permits: "That helps. Are there any permits, local approvals, or city coordination we'd need to handle before the cleanup?",
  timing: "Thanks for that. Is there a particular time of day or week that would work best for the crew to be on site?",
  conditions: "Appreciate that. Could you describe the current state of the debris — roughly how much is there, and what type of waste is most common?",
  safety: "Good to know. Are there any safety concerns the team should be aware of — strong tides, weather patterns, or anything else?",
};

function pickFallbackQuestion(state: ConversationState): string {
  const order = ["access", "timing", "conditions", "safety", "permits"];
  for (const topic of order) {
    if (!state.topicsCovered.has(topic) && FALLBACK_QUESTIONS[topic]) {
      return FALLBACK_QUESTIONS[topic];
    }
  }
  return "Thanks for that. Is there anything else about the site you think our team should know before we plan this cleanup?";
}

const NUMBER_WORDS: Record<string, string> = {
  zero: "0", oh: "0", one: "1", two: "2", three: "3", four: "4",
  five: "5", six: "6", seven: "7", eight: "8", nine: "9",
};

function extractPhoneNumber(text: string): string | null {
  const cleanedDigits = text.replace(/[^\d]/g, "");
  if (cleanedDigits.length >= 10 && cleanedDigits.length <= 15) {
    const last10 = cleanedDigits.slice(-10);
    if (!/^(\d)\1{9}$/.test(last10) && !/^012345/.test(last10)) {
      return last10;
    }
  }
  const tokens = text.toLowerCase().replace(/[^\w\s]/g, " ").split(/\s+/);
  let collected = "";
  for (const tok of tokens) {
    if (NUMBER_WORDS[tok] !== undefined) {
      collected += NUMBER_WORDS[tok];
    } else if (/^\d+$/.test(tok)) {
      collected += tok;
    } else if (tok === "and" || tok === "uh" || tok === "um") {
      continue;
    } else if (collected.length >= 10) {
      break;
    } else if (collected.length > 0 && collected.length < 10) {
      collected = "";
    }
  }
  if (collected.length >= 10 && !/^(\d)\1{9}$/.test(collected.slice(-10))) {
    return collected.slice(-10);
  }
  return null;
}

function detectTransferRequest(text: string, currentNumber: string): { number: string } | null {
  const lower = text.toLowerCase();
  const verbMatch = lower.match(/\b(call|try|reach|contact|ring|dial|phone|talk to|speak (?:to|with))\b/);
  if (!verbMatch || verbMatch.index === undefined) return null;
  const afterVerb = text.substring(verbMatch.index);
  const number = extractPhoneNumber(afterVerb);
  if (!number) return null;
  const currentDigits = currentNumber.replace(/\D/g, "").slice(-10);
  if (number === currentDigits) return null;
  return { number };
}

function normalizeUsPhone(digits: string): string | null {
  const d = digits.replace(/\D/g, "");
  if (d.length === 10) return "1" + d;
  if (d.length === 11 && d.startsWith("1")) return d;
  return null;
}

const MAX_TRANSFER_DEPTH = 2;

async function chainTransferredCall(params: {
  prevCallLogId: string;
  cleanupId: string;
  operationName: string;
  cityName: string;
  priority: string;
  notes: string;
  startDate: string;
  newPhoneNumber: string;
  transferDepth: number;
}) {
  try {
    const fullNumber = normalizeUsPhone(params.newPhoneNumber);
    if (!fullNumber) {
      console.warn(`Transfer rejected: phone number ${params.newPhoneNumber} is not a valid US/Canada number.`);
      return;
    }
    const newCallLog = await storage.createCallLog({
      cleanupId: params.cleanupId,
      phoneNumber: fullNumber,
      status: "initiating",
      agentId: "snowflake-cortex",
      result: `Auto-transferred from prior call ${params.prevCallLogId} per recipient request (transfer depth ${params.transferDepth}).`,
    });
    syncToMongo("call_logs", newCallLog).catch(() => {});

    notifyListeners(params.prevCallLogId, {
      type: "transferred",
      newCallLogId: newCallLog.id,
      newPhoneNumber: fullNumber,
    });

    const { initiateOutboundCall } = await import("./calling");
    const augmentedNotes = `${params.notes}${params.notes ? " | " : ""}Referred mid-call from prior contact (${params.prevCallLogId}); follow up on the same cleanup planning topics.`;
    await initiateOutboundCall(
      fullNumber,
      params.cleanupId,
      params.operationName,
      newCallLog.id,
      params.cityName,
      params.priority,
      augmentedNotes,
      params.startDate,
      params.transferDepth,
    );
  } catch (err: any) {
    console.error("Chained transfer call failed:", err.message);
  }
}

interface ConversationState {
  callLogId: string;
  cleanupId: string;
  operationName: string;
  cityName: string;
  priority: string;
  notes: string;
  startDate: string;
  phoneNumber: string;
  transferDepth: number;
  messages: Array<{ role: "assistant" | "user"; content: string }>;
  transcript: Array<{ role: "agent" | "user"; text: string; timestamp: number }>;
  outcome: string | null;
  callSid: string;
  turnCount: number;
  topicsCovered: Set<string>;
  startedAt: number;
}

const conversations = new Map<string, ConversationState>();
const audioCache = new Map<string, Buffer>();
const callTranscriptListeners = new Map<string, Set<(data: any) => void>>();

const CONVERSATION_TTL_MS = 30 * 60 * 1000;
setInterval(() => {
  const cutoff = Date.now() - CONVERSATION_TTL_MS;
  let purged = 0;
  for (const [callLogId, state] of conversations.entries()) {
    if (state.startedAt < cutoff) {
      conversations.delete(callLogId);
      for (const key of audioCache.keys()) {
        if (key.includes(callLogId)) audioCache.delete(key);
      }
      callTranscriptListeners.delete(callLogId);
      purged++;
    }
  }
  if (purged > 0) console.log(`[twilio-bridge] purged ${purged} stale conversation(s) older than ${CONVERSATION_TTL_MS / 60000}min`);
}, 5 * 60 * 1000).unref();

export function subscribeToTranscript(callLogId: string, listener: (data: any) => void) {
  if (!callTranscriptListeners.has(callLogId)) {
    callTranscriptListeners.set(callLogId, new Set());
  }
  callTranscriptListeners.get(callLogId)!.add(listener);
  return () => {
    callTranscriptListeners.get(callLogId)?.delete(listener);
    if (callTranscriptListeners.get(callLogId)?.size === 0) {
      callTranscriptListeners.delete(callLogId);
    }
  };
}

function notifyListeners(callLogId: string, data: any) {
  const listeners = callTranscriptListeners.get(callLogId);
  if (listeners) {
    for (const listener of listeners) {
      listener(data);
    }
  }
}

export function cleanupConversation(callLogId: string) {
  const state = conversations.get(callLogId);
  if (state && !state.outcome) {
    state.outcome = "inconclusive";
    finalizeConversation(callLogId).catch(() => {});
  }
  for (const key of audioCache.keys()) {
    if (key.includes(callLogId)) {
      audioCache.delete(key);
    }
  }
}

function buildConversationSystemPrompt(operationName: string, cityName: string, priority: string, notes: string, startDate: string): string {
  return `You are a phone agent for OceanGuard, an AI-powered ocean health monitoring platform. You are making an INITIAL OUTREACH call to propose a marine debris cleanup operation at a coastal site. This is NOT a follow-up to an existing conversation - you are reaching out for the FIRST TIME to ask if this cleanup can happen.

CONTEXT:
- Proposed Operation: "${operationName}"
- Location: ${cityName || "a monitored coastal area"}
- Priority Level: ${priority}
- Proposed Timing: ${startDate} (always refer to this in conversational terms like "next week" or "in the coming days" — never use a specific calendar date)
- Details: ${notes || "Marine debris cleanup using drone-guided teams"}

YOUR GOAL:
You need to find out whether this cleanup operation can proceed at this location. You are essentially REQUESTING PERMISSION and gathering information. You need to learn:
1. Is the site accessible for a cleanup crew?
2. Are there any permits, restrictions, or scheduling conflicts?
3. What is the condition of the area - how bad is the debris situation?
4. Is there a good time window for the operation?
5. Are there any safety concerns or hazards the team should know about?

YOUR BEHAVIOR:
- Be professional, warm, and conversational like a real person on the phone
- Keep responses concise (1-3 sentences max) since this is a phone call
- You are ASKING QUESTIONS to gather information - do NOT jump to conclusions after one answer
- Ask ONE follow-up question at a time based on what the person tells you
- If they give a short or vague answer, ask for more specifics
- If they say the area is accessible, follow up by asking about permits or timing
- If they mention debris or pollution, ask about the scale and what types of waste
- If they seem unsure, explain that OceanGuard uses AI drones to monitor ocean health and coordinates volunteer cleanup crews
- Do NOT conclude the call quickly - you need to gather enough information to plan the operation
- Even if someone sounds positive about one aspect, keep asking about OTHER aspects (access, timing, safety, permits)
- Only wrap up after you've covered at least access, timing, and conditions

IMPORTANT: Generate ONLY your spoken response. No prefixes, labels, or formatting. Just natural speech.`;
}

const TOPIC_KEYWORDS: Record<string, RegExp> = {
  access: /\b(access|accessible|entry|entrance|gate|gated|gates|road|roads|path|pathway|trail|trails|reachable|parking lot|parking|driveway|footpath|boardwalk)\b/,
  permits: /\b(permit|permits|permitted|license|licensed|licence|approval|approved|permission|council|authority|authorities|regulation|regulations|paperwork|red tape|application form|coordinate with)\b/,
  timing: /(\b(timing|schedule|scheduled|scheduling|time|times|date|dates|morning|mornings|afternoon|afternoons|evening|evenings|noon|midnight|today|tomorrow|tonight|yesterday|weekend|weekends|weekday|weekdays|week|weeks|month|months|hour|hours|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december)\b)|(\d{1,2}\s*(a\.?m\.?|p\.?m\.?))|(\d{1,2}:\d{2})/,
  conditions: /\b(trash|debris|plastic|plastics|garbage|pollution|polluted|litter|littered|junk|seaweed|kelp|oil spill|chemical|sewage|microplastic|microplastics|netting|tangled|fishing nets?|bottles?|cans?|wrappers?|styrofoam|bags?\s+of|piles?\s+of|tons?\s+of|lots?\s+of\s+(trash|debris|plastic|garbage|junk|waste|litter))\b/,
  safety: /\b(safe|safety|danger|dangerous|hazard|hazardous|hazards|risky|tide|tides|current|currents|wave|waves|weather|storm|storms|stormy|rip current|jellyfish|sharks?|wildlife|injury|injuries|first aid|life vest|life jacket)\b/,
};

function trackTopicsCovered(state: ConversationState, userText: string) {
  const lower = userText.toLowerCase();

  for (const [topic, regex] of Object.entries(TOPIC_KEYWORDS)) {
    if (regex.test(lower)) state.topicsCovered.add(topic);
  }

  const agentTurns = state.transcript.filter((t) => t.role === "agent");
  if (agentTurns.length < 2) return;

  const lastAgentMsg = agentTurns[agentTurns.length - 1].text || "";
  const questionMatches = lastAgentMsg.match(/[^.!?]*\?/g);
  if (!questionMatches || questionMatches.length === 0) return;

  const lastQuestion = questionMatches[questionMatches.length - 1].toLowerCase();

  const trimmedUser = userText.trim();
  const wordCount = trimmedUser.split(/\s+/).filter(Boolean).length;
  const isConfusion = /^(what|huh|sorry|repeat|excuse me|pardon|come again|say again|i don'?t|i did(n'?t)? understand)\b/i.test(trimmedUser);
  const isSubstantive = wordCount >= 3 && !isConfusion;
  if (!isSubstantive) return;

  for (const [topic, regex] of Object.entries(TOPIC_KEYWORDS)) {
    if (regex.test(lastQuestion)) state.topicsCovered.add(topic);
  }
}

async function analyzeOutcomeWithAI(state: ConversationState, userText: string): Promise<void> {
  if (state.outcome) return;

  trackTopicsCovered(state, userText);

  const minTurnsForConclusion = 3;
  const minTopicsForAcceptance = 2;

  if (state.turnCount < minTurnsForConclusion) return;

  if (state.topicsCovered.size < minTopicsForAcceptance) return;

  const conversationHistory = state.transcript
    .map((t) => `${t.role === "agent" ? "OceanGuard Agent" : "Site Contact"}: ${t.text}`)
    .join("\n");

  const analysisPrompt = `You are analyzing a phone conversation where an OceanGuard agent is making an INITIAL OUTREACH call to propose the "${state.operationName}" cleanup operation${state.cityName ? ` in ${state.cityName}` : ""}.

The agent is asking whether this cleanup CAN HAPPEN at this location. This is a first-time inquiry, not a follow-up.

FULL CONVERSATION (${state.turnCount} exchanges so far):
${conversationHistory}

LATEST MESSAGE FROM SITE CONTACT: "${userText}"

Topics covered so far: ${Array.from(state.topicsCovered).join(", ") || "none"}

Based on the FULL conversation, determine whether the agent has gathered enough information to reach a conclusion:

RULES:
- ACCEPTED means: The contact has confirmed that the cleanup CAN proceed - site is accessible, there are no blocking restrictions, and they've given enough info about timing/conditions. Multiple aspects must be confirmed, not just one.
- DECLINED means: The contact has clearly said the cleanup CANNOT happen - site is closed, access denied, impossible conditions, or they explicitly refuse to allow it.
- CONTINUE means: The agent still needs to ask more questions. If only one topic has been addressed, there's more to learn. If the person gave a vague answer, the agent should probe deeper.

IMPORTANT: Do NOT rush to ACCEPTED just because someone sounds friendly or says "sure" to one question. The agent needs a comprehensive picture covering access, timing, and conditions at minimum.

Respond with EXACTLY one word: ACCEPTED, DECLINED, or CONTINUE`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: analysisPrompt }],
      max_completion_tokens: 10,
      temperature: 0,
    });

    const result = response.choices[0]?.message?.content?.trim().toUpperCase() || "CONTINUE";

    if (result.includes("ACCEPTED")) {
      state.outcome = "accepted";
    } else if (result.includes("DECLINED")) {
      state.outcome = "declined";
    }
  } catch (err: any) {
    console.error("AI outcome analysis failed, using fallback:", err.message);
    analyzeOutcomeFallback(state, userText);
  }
}

function analyzeOutcomeFallback(state: ConversationState, userText: string) {
  const lower = userText.toLowerCase();

  const strongPositive = [
    "available", "ready", "good to go", "confirm", "absolutely",
    "of course", "sounds good", "go ahead", "approved", "definitely",
    "it's good", "it's great", "looking good", "all clear", "yes we can",
    "pretty good", "quite good", "doing well", "in good shape",
  ];
  const strongNegative = [
    "not available", "can't do", "cannot", "unavailable", "closed",
    "impossible", "not possible", "not ready", "won't work", "shut down",
    "too dangerous", "absolutely not", "no way",
  ];

  for (const signal of strongNegative) {
    if (lower.includes(signal)) {
      state.outcome = "declined";
      return;
    }
  }
  for (const signal of strongPositive) {
    if (lower.includes(signal)) {
      state.outcome = "accepted";
      return;
    }
  }
}

export async function initConversation(params: {
  callLogId: string;
  cleanupId: string;
  operationName: string;
  cityName: string;
  callSid: string;
  priority?: string;
  notes?: string;
  startDate?: string;
  phoneNumber?: string;
  transferDepth?: number;
}): Promise<string> {
  const cleanupTiming = "next week";

  const locationPhrase = params.cityName ? ` near ${params.cityName}` : "";
  const greeting = `Hi, this is Alex from OceanGuard. Our drones spotted marine debris${locationPhrase}, and we're planning a cleanup called ${params.operationName} ${cleanupTiming}. Do you have a minute for a few quick questions?`;

  const state: ConversationState = {
    callLogId: params.callLogId,
    cleanupId: params.cleanupId,
    operationName: params.operationName,
    cityName: params.cityName,
    priority: params.priority || "medium",
    notes: params.notes || "",
    startDate: cleanupTiming,
    phoneNumber: params.phoneNumber || "",
    transferDepth: params.transferDepth || 0,
    callSid: params.callSid,
    messages: [{ role: "assistant", content: greeting }],
    transcript: [{ role: "agent", text: greeting, timestamp: Date.now() }],
    outcome: null,
    turnCount: 0,
    topicsCovered: new Set(),
    startedAt: Date.now(),
  };

  conversations.set(params.callLogId, state);

  const audioId = `greeting-${params.callLogId}`;
  try {
    const audioBuffer = await textToSpeechBuffer(greeting, undefined, { speed: 1.15 });
    audioCache.set(audioId, audioBuffer);
  } catch (err: any) {
    console.error("ElevenLabs TTS greeting failed:", err.message);
    audioCache.set(audioId, Buffer.alloc(0));
  }

  notifyListeners(params.callLogId, {
    type: "status",
    status: "connected",
  });
  notifyListeners(params.callLogId, {
    type: "transcript",
    role: "agent",
    text: greeting,
    timestamp: Date.now(),
  });

  return audioId;
}

export function updateCallSid(callLogId: string, callSid: string) {
  const state = conversations.get(callLogId);
  if (state) {
    state.callSid = callSid;
  }
}

export async function processUserSpeech(
  callLogId: string,
  speechText: string
): Promise<{
  responseText: string;
  audioId: string;
  isFinished: boolean;
  outcome: string | null;
}> {
  const state = conversations.get(callLogId);
  if (!state) throw new Error("Conversation not found");

  state.turnCount++;
  state.transcript.push({ role: "user", text: speechText, timestamp: Date.now() });

  notifyListeners(callLogId, {
    type: "transcript",
    role: "user",
    text: speechText,
    timestamp: Date.now(),
  });

  let pendingTransferNumber: string | null = null;
  if (state.transferDepth >= MAX_TRANSFER_DEPTH) {
    // Already deep in a transfer chain — refuse further transfers to prevent loops
  } else {
    const transfer = detectTransferRequest(speechText, state.phoneNumber || "");
    if (transfer) {
      const normalized = normalizeUsPhone(transfer.number);
      if (normalized) {
        pendingTransferNumber = transfer.number;
      } else {
        console.warn(`Transfer detected but number ${transfer.number} is not US/Canada; ignoring.`);
      }
    }
  }

  let responseText = "";
  let isFinished = false;

  if (pendingTransferNumber) {
    state.outcome = "transferred";
    const formattedNumber = pendingTransferNumber.replace(/^(\d{3})(\d{3})(\d{4})$/, "($1) $2-$3");
    responseText = `Got it, thank you so much for redirecting me. I'll reach out to ${formattedNumber} right away to follow up on the ${state.operationName} cleanup. Really appreciate your time today, and have a wonderful day!`;
    isFinished = true;
  } else {
    await analyzeOutcomeWithAI(state, speechText);
  }

  if (pendingTransferNumber) {
    // already handled above
  } else if (state.outcome === "accepted") {
    const topicsStr = Array.from(state.topicsCovered).join(", ");
    responseText = `This is really helpful, thank you so much for all that information. Based on everything you've shared about the ${topicsStr}, it sounds like the ${state.operationName} operation${state.cityName ? ` in ${state.cityName}` : ""} can move forward. Our operations team will be in touch with the specific logistics and timeline. We really appreciate your willingness to support ocean conservation. Have a wonderful day!`;
    isFinished = true;
  } else if (state.outcome === "declined") {
    responseText = `I completely understand, and I appreciate you taking the time to explain that. I'll make a note that this location isn't suitable for the operation right now. If circumstances change in the future, would it be alright if we reached out again? Either way, thank you for your time today.`;
    isFinished = true;
  } else if (state.turnCount >= 6) {
    responseText = `Thank you so much for all this information, it's been really valuable. I have a good picture of the site now. I'll compile everything and pass it along to our operations team, and someone will follow up with you about the next steps for ${state.operationName}. Thanks again for your time, and have a great day!`;
    state.outcome = state.topicsCovered.size >= 2 ? "accepted" : "inconclusive";
    isFinished = true;
  } else {
    state.messages.push({ role: "user", content: speechText });

    const conversationHistory = state.messages
      .map((m) => `${m.role === "assistant" ? "Agent" : "Person"}: ${m.content}`)
      .join("\n");

    const systemPrompt = buildConversationSystemPrompt(
      state.operationName, state.cityName, state.priority, state.notes, state.startDate
    );

    const topicsNeeded = ["access", "timing", "conditions", "safety", "permits"];
    const uncovered = topicsNeeded.filter(t => !state.topicsCovered.has(t));
    const topicHint = uncovered.length > 0
      ? `\n\nTOPICS STILL TO ASK ABOUT: ${uncovered.join(", ")}. Naturally work one of these into your next question.`
      : "";

    try {
      const aiResponse = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt + topicHint },
          ...state.messages.map((m) => ({
            role: m.role as "assistant" | "user",
            content: m.content,
          })),
        ],
        max_completion_tokens: 150,
        temperature: 0.7,
      });

      responseText = aiResponse.choices[0]?.message?.content?.trim() || "";
      responseText = responseText.replace(/^(Agent|Assistant|Response|AI|Alex):\s*/i, "").trim();

      if (!responseText) {
        responseText = pickFallbackQuestion(state);
      }
    } catch (err: any) {
      console.error("OpenAI conversation response failed, trying Groq:", err.message);

      const prompt = `${systemPrompt}${topicHint}

Conversation so far:
${conversationHistory}

Generate your next spoken response:`;

      let aiSucceeded = false;

      if (groq) {
        try {
          const groqResponse = await groq.chat.completions.create({
            model: "llama-3.3-70b-versatile",
            messages: [
              { role: "system", content: systemPrompt + topicHint },
              ...state.messages.map((m) => ({
                role: m.role as "assistant" | "user",
                content: m.content,
              })),
            ],
            max_tokens: 150,
            temperature: 0.7,
          });
          responseText = groqResponse.choices[0]?.message?.content?.trim() || "";
          responseText = responseText.replace(/^(Agent|Assistant|Response|AI|Alex):\s*/i, "").trim();
          if (responseText) aiSucceeded = true;
        } catch (groqErr: any) {
          console.error("Groq fallback also failed, trying Snowflake:", groqErr.message);
        }
      }

      if (!aiSucceeded) {
        try {
          responseText = await snowflakeCortexComplete(prompt, "mistral-large2");
          responseText = responseText.replace(/^(Agent|Assistant|Response|AI|Alex):\s*/i, "").trim();
          if (responseText) aiSucceeded = true;
        } catch (cortexErr: any) {
          console.error("Snowflake Cortex also failed:", cortexErr.message);
        }
      }

      if (!aiSucceeded) {
        responseText = pickFallbackQuestion(state);
      }
    }

    state.messages.push({ role: "assistant", content: responseText });
  }

  state.transcript.push({ role: "agent", text: responseText, timestamp: Date.now() });

  notifyListeners(callLogId, {
    type: "transcript",
    role: "agent",
    text: responseText,
    timestamp: Date.now(),
  });

  const audioId = `response-${callLogId}-${state.turnCount}`;
  try {
    const audioBuffer = await textToSpeechBuffer(responseText, undefined, { speed: 1.15 });
    audioCache.set(audioId, audioBuffer);
  } catch (err: any) {
    console.error("ElevenLabs TTS response failed:", err.message);
    audioCache.set(audioId, Buffer.alloc(0));
  }

  if (isFinished) {
    const transferContext = pendingTransferNumber
      ? {
          prevCallLogId: callLogId,
          cleanupId: state.cleanupId,
          operationName: state.operationName,
          cityName: state.cityName,
          priority: state.priority,
          notes: state.notes,
          startDate: state.startDate,
          newPhoneNumber: pendingTransferNumber,
          transferDepth: state.transferDepth + 1,
        }
      : null;

    await finalizeConversation(callLogId);

    if (transferContext) {
      setTimeout(() => {
        chainTransferredCall(transferContext).catch((err) =>
          console.error("Transfer scheduling failed:", err.message),
        );
      }, 4000);
    }
  }

  return { responseText, audioId, isFinished, outcome: state.outcome };
}

export function getAudioBuffer(audioId: string): Buffer | undefined {
  return audioCache.get(audioId);
}

export function hasValidAudio(audioId: string): boolean {
  const buf = audioCache.get(audioId);
  return !!buf && buf.length > 0;
}

export function getGreetingText(callLogId: string): string | undefined {
  const state = conversations.get(callLogId);
  if (state && state.transcript.length > 0) {
    return state.transcript[0].text;
  }
  return undefined;
}

export function getResponseText(callLogId: string, audioId: string): string | undefined {
  const state = conversations.get(callLogId);
  if (!state) return undefined;
  const turnMatch = audioId.match(/response-.*-(\d+)$/);
  if (turnMatch) {
    const agentEntries = state.transcript.filter(t => t.role === "agent");
    const idx = parseInt(turnMatch[1]);
    if (agentEntries[idx]) return agentEntries[idx].text;
  }
  return state.transcript[state.transcript.length - 1]?.text;
}

async function finalizeConversation(callLogId: string) {
  const state = conversations.get(callLogId);
  if (!state) return;

  const transcriptText = state.transcript
    .map((t) => `${t.role === "agent" ? "OceanGuard" : "Recipient"}: ${t.text}`)
    .join("\n");

  const outcome = state.outcome || "inconclusive";
  const topicsList = Array.from(state.topicsCovered).join(", ") || "general inquiry";
  const resultSummary =
    outcome === "accepted"
      ? `Cleanup operation approved - site contact confirmed feasibility. Topics discussed: ${topicsList}. Ready for operations team to proceed with planning.`
      : outcome === "declined"
      ? `Cleanup operation not feasible at this time - site contact indicated the location is unavailable or conditions prevent the operation. Topics discussed: ${topicsList}.`
      : outcome === "transferred"
      ? `Recipient redirected the call to a different contact. A follow-up outbound call is being placed automatically. Topics discussed: ${topicsList}.`
      : `Initial outreach completed but outcome inconclusive. Topics discussed: ${topicsList}. Manual follow-up recommended to gather remaining information.`;

  try {
    await storage.updateCallLog(state.callLogId, {
      status: "completed",
      transcript: transcriptText || null,
      conversationId: state.callSid,
      result: `${outcome}: ${resultSummary}`,
      duration:
        state.transcript.length > 0
          ? Math.round(
              (state.transcript[state.transcript.length - 1].timestamp -
                state.transcript[0].timestamp) /
                1000
            )
          : 0,
    });

    notifyListeners(callLogId, {
      type: "completed",
      outcome,
      result: resultSummary,
      transcript: state.transcript,
    });

    syncToMongo("call_logs", { id: callLogId }).catch(() => {});
  } catch (err) {
    console.error("Failed to finalize call:", err);
  }

  conversations.delete(callLogId);

  for (const key of audioCache.keys()) {
    if (key.includes(callLogId)) {
      audioCache.delete(key);
    }
  }
}

export function getActiveCallTranscript(callLogId: string): ConversationState | undefined {
  return conversations.get(callLogId);
}

export function setupTwilioBridge(httpServer: Server) {
  console.log("Twilio-OpenAI-ElevenLabs conversation bridge initialized");
}
