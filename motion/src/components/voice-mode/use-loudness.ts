import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * How loud a sound is right now, from 0 to 1, as an ear hears it. For your microphone, or for the voice that
 * answers.
 */
export function loudnessOf(source: MediaStream | HTMLMediaElement) {
  const audio = new AudioContext();

  const node =
    source instanceof MediaStream
      ? audio.createMediaStreamSource(source)
      : audio.createMediaElementSource(source);

  const ear = audio.createAnalyser();
  ear.fftSize = 1024;
  node.connect(ear);
  if (!(source instanceof MediaStream)) ear.connect(audio.destination);
  void audio.resume();
  const wave = new Float32Array(ear.fftSize);

  return {
    level: () => {
      ear.getFloatTimeDomainData(wave);
      let sum = 0;
      for (const v of wave) sum += v * v;
      const db = 20 * Math.log10(Math.sqrt(sum / wave.length) + 1e-7);
      return Math.max(0, Math.min(1, (db + 52) / 38));
    },

    stop: () => {
      node.disconnect();
      void audio.close();
    },
  };
}

/** The microphone. `start` asks the person first, and throws an Error in plain words if it can't be used. */
export function useMicrophone() {
  const on = useRef<{ stream: MediaStream; ear: ReturnType<typeof loudnessOf> } | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const turn = useRef(0);

  const stop = useCallback(() => {
    turn.current++;
    on.current?.stream.getTracks().forEach((mediaStreamTrack) => mediaStreamTrack.stop());
    on.current?.ear.stop();
    on.current = null;
    setStream(null);
  }, []);

  const start = useCallback(async () => {
    stop();
    const mine = turn.current;
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('This page can’t use a microphone');
    let mediaStream: MediaStream;

    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
    } catch (reason) {
      const why = (reason as DOMException).name;

      throw new Error(
        why === 'NotAllowedError'
          ? 'The microphone is blocked. Allow it in your browser to talk.'
          : why === 'NotFoundError'
            ? 'No microphone was found'
            : 'The microphone couldn’t be started',
      );
    }

    if (mine !== turn.current) {
      mediaStream.getTracks().forEach((mediaStreamTrack) => mediaStreamTrack.stop());
      return mediaStream;
    }

    on.current = { stream: mediaStream, ear: loudnessOf(mediaStream) };
    setStream(mediaStream);
    return mediaStream;
  }, [stop]);

  const mute = useCallback(
    (yes: boolean) =>
      on.current?.stream.getAudioTracks().forEach((mediaStreamTrack) => {
        mediaStreamTrack.enabled = !yes;
      }),
    [],
  );

  const level = useCallback(() => on.current?.ear.level() ?? 0, []);
  useEffect(() => stop, [stop]);
  return { start, stop, mute, level, stream };
}
