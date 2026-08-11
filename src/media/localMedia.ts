import { AUDIO_CONSTRAINTS } from "../shared/config";

let cachedAudioStream: MediaStream | null = null;
let isMuted: boolean = true;

export async function getLocalAudio(): Promise<MediaStream> {
  if (cachedAudioStream) {
    return cachedAudioStream;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: AUDIO_CONSTRAINTS,
      video: false,
    });

    cachedAudioStream = stream;
    // Default join muted
    setMuted(true);
    return stream;
  } catch (err: any) {
    if (err.name === "NotAllowedError") {
      throw new Error("Microphone permission was denied.");
    } else if (err.name === "NotFoundError") {
      throw new Error("No microphone device was found.");
    } else if (err.name === "NotReadableError") {
      throw new Error("Microphone is currently in use by another application.");
    }
    throw new Error("Failed to access microphone: " + err.message);
  }
}

export function setMuted(muted: boolean) {
  isMuted = muted;
  if (cachedAudioStream) {
    cachedAudioStream.getAudioTracks().forEach((track) => {
      track.enabled = !muted;
    });
  }
}

export function getMuted(): boolean {
  return isMuted;
}

export function getStream(): MediaStream | null {
  return cachedAudioStream;
}
