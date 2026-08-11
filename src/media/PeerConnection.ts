import { SignalData } from "../shared/types";

export class PeerConnection {
  public peerId: string;
  public myId: string;
  public pc: RTCPeerConnection;
  public isCaller: boolean;

  private sendSignal: (data: SignalData) => void;
  private audioElement: HTMLAudioElement | null = null;
  private pendingCandidates: RTCIceCandidateInit[] = [];
  private remoteStream: MediaStream | null = null;

  constructor(
    peerId: string,
    myId: string,
    sendSignal: (data: SignalData) => void,
    localStream: MediaStream | null,
    iceServers?: RTCIceServer[]
  ) {
    this.peerId = peerId;
    this.myId = myId;
    this.sendSignal = sendSignal;
    this.isCaller = myId < peerId;

    const config: RTCConfiguration = {
      iceServers: iceServers || [
        { urls: "stun:stun.l.google.com:19302" },
      ],
    };

    this.pc = new RTCPeerConnection(config);

    // Add local tracks upfront
    if (localStream) {
      localStream.getTracks().forEach((track) => {
        this.pc.addTrack(track, localStream);
      });
    }

    // Handlers
    this.pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.sendSignal({ kind: "ice", candidate: event.candidate.toJSON() });
      }
    };

    this.pc.ontrack = (event) => {
      if (event.streams && event.streams[0]) {
        this.remoteStream = event.streams[0];
        if (!this.audioElement) {
          this.audioElement = document.createElement("audio");
          this.audioElement.srcObject = this.remoteStream;
          this.audioElement.autoplay = true;
          this.audioElement.volume = 0; // Starts at volume 0
          this.audioElement.style.display = "none";
          document.body.appendChild(this.audioElement);
        }
      }
    };

    this.pc.onconnectionstatechange = () => {
      if (this.pc.connectionState === "failed") {
        this.pc.restartIce();
      }
    };
  }

  public async start() {
    if (this.isCaller) {
      try {
        const offer = await this.pc.createOffer();
        await this.pc.setLocalDescription(offer);
        this.sendSignal({ kind: "offer", sdp: offer.sdp! });
      } catch (err) {
        console.error("Error creating WebRTC offer:", err);
      }
    }
  }

  public async handleSignal(data: SignalData) {
    try {
      if (data.kind === "offer") {
        await this.pc.setRemoteDescription(new RTCSessionDescription({ type: "offer", sdp: data.sdp }));
        await this.flushPendingCandidates();

        const answer = await this.pc.createAnswer();
        await this.pc.setLocalDescription(answer);
        this.sendSignal({ kind: "answer", sdp: answer.sdp! });
      } else if (data.kind === "answer") {
        await this.pc.setRemoteDescription(new RTCSessionDescription({ type: "answer", sdp: data.sdp }));
        await this.flushPendingCandidates();
      } else if (data.kind === "ice") {
        if (this.pc.remoteDescription) {
          await this.pc.addIceCandidate(new RTCIceCandidate(data.candidate));
        } else {
          this.pendingCandidates.push(data.candidate);
        }
      }
    } catch (err) {
      console.error("Error handling signal:", err);
    }
  }

  private async flushPendingCandidates() {
    while (this.pendingCandidates.length > 0) {
      const cand = this.pendingCandidates.shift();
      if (cand) {
        await this.pc.addIceCandidate(new RTCIceCandidate(cand));
      }
    }
  }

  public setVolume(volume: number) {
    if (this.audioElement) {
      const clamped = Math.max(0, Math.min(1, volume));
      this.audioElement.volume = clamped;
    }
  }

  public destroy() {
    if (this.audioElement) {
      this.audioElement.srcObject = null;
      this.audioElement.remove();
      this.audioElement = null;
    }
    this.pc.close();
  }
}
