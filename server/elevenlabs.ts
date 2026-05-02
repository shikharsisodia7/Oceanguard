import WebSocket from 'ws';

async function getCredentials(): Promise<string> {
  if (process.env.ELEVENLABS_API_KEY) {
    return process.env.ELEVENLABS_API_KEY;
  }

  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY
    ? 'repl ' + process.env.REPL_IDENTITY
    : process.env.WEB_REPL_RENEWAL
    ? 'depl ' + process.env.WEB_REPL_RENEWAL
    : null;

  if (!xReplitToken || !hostname) {
    throw new Error('No ElevenLabs API key or connector available');
  }

  const res = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=elevenlabs',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  );
  const data = await res.json();
  const connectionSettings = data.items?.[0];

  if (!connectionSettings || !connectionSettings.settings?.api_key) {
    throw new Error('ElevenLabs not connected - no API key found');
  }
  return connectionSettings.settings.api_key;
}

export async function getElevenLabsApiKey() {
  return await getCredentials();
}

export interface TtsOptions {
  stability?: number;
  similarityBoost?: number;
  speed?: number;
}

export async function textToSpeechBuffer(
  text: string,
  voiceId: string = 'pFZP5JQG7iQjIQuC4Bku',
  options: TtsOptions = {}
): Promise<Buffer> {
  const apiKey = await getCredentials();

  const voiceSettings: Record<string, number> = {
    stability: options.stability ?? 0.5,
    similarity_boost: options.similarityBoost ?? 0.75,
  };
  if (options.speed !== undefined) {
    voiceSettings.speed = Math.max(0.7, Math.min(1.2, options.speed));
  }

  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
    {
      method: 'POST',
      headers: {
        'Accept': 'audio/mpeg',
        'Content-Type': 'application/json',
        'xi-api-key': apiKey,
      },
      body: JSON.stringify({
        text,
        model_id: 'eleven_flash_v2_5',
        voice_settings: voiceSettings,
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`ElevenLabs API error ${response.status}: ${errorText}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}
