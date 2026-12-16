'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { object, str } from '@/lib/openapi/values';
import { jsonPreview } from '@/lib/json-preview';
import { canSend } from '@/lib/playground-policy';

type Status = 'Disconnected' | 'Connecting' | 'Connected';
interface Frame {
  id: number;
  label: string;
  text: string;
  incoming: boolean;
  elapsed?: number;
  bytes: number;
  time: string;
}

const display = (text: string) => {
  try {
    const json = JSON.parse(text);
    return { label: str(object(json).type) || 'JSON', text: jsonPreview(text).pretty ?? text };
  } catch {
    return { label: 'Text', text };
  }
};

export const useChannel = (address: string) => {
  const current = useRef<WebSocket | null>(null);
  const deadline = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const sequence = useRef(0);
  const start = useRef<number | null>(null);
  const [status, setStatus] = useState<Status>('Disconnected');
  const [error, setError] = useState('');
  const [frames, setFrames] = useState<Frame[]>([]);
  const live = canSend('POST');
  const log = (raw: string, incoming: boolean) => {
    const elapsed =
      incoming && start.current !== null
        ? Math.round(performance.now() - start.current)
        : undefined;
    if (incoming) start.current = null;
    const frame = {
      ...display(raw),
      incoming,
      elapsed,
      id: ++sequence.current,
      bytes: new TextEncoder().encode(raw).byteLength,
      time: new Date().toLocaleTimeString(undefined, { hour12: false }),
    };
    setFrames((list) => [frame, ...list.slice(0, 19)]);
  };
  const disconnect = useCallback(() => {
    clearTimeout(deadline.current);
    const socket = current.current;
    current.current = null;
    start.current = null;
    setError('');
    socket?.close();
    setStatus('Disconnected');
  }, []);
  useEffect(() => {
    // Edition links load a new document and can put the old page in the
    // browser's back/forward cache without unmounting the React tree.
    window.addEventListener('pagehide', disconnect);
    return () => {
      window.removeEventListener('pagehide', disconnect);
      disconnect();
    };
  }, [address, disconnect]);

  const connect = () => {
    if (!live || current.current || !address) return;
    setError('');
    setFrames([]);
    start.current = null;
    let socket: WebSocket;
    try {
      socket = new WebSocket(address);
    } catch {
      setError('Cannot open this WebSocket. Check the server URL and protocol.');
      return;
    }
    current.current = socket;
    setStatus('Connecting');
    deadline.current = setTimeout(() => {
      if (current.current === socket && socket.readyState === WebSocket.CONNECTING) {
        disconnect();
        setError('The connection timed out. Try again.');
      }
    }, 10000);
    socket.onopen = () => {
      if (current.current !== socket) return;
      clearTimeout(deadline.current);
      setStatus('Connected');
    };
    socket.onmessage = ({ data }) => {
      if (current.current !== socket) return;
      if (
        typeof data !== 'string' ||
        data.length > 65536 ||
        new TextEncoder().encode(data).byteLength > 65536
      ) {
        disconnect();
        setError('Only text messages up to 64 KiB are supported.');
        return;
      }
      log(data, true);
    };
    socket.onclose = (event) => {
      if (current.current !== socket) return;
      clearTimeout(deadline.current);
      current.current = null;
      setStatus('Disconnected');
      if (event.code !== 1000)
        setError('Connection closed. Check the WebSocket server and reconnect.');
    };
  };
  const send = (value: string) => {
    const socket = current.current;
    if (!live || !socket || socket.readyState !== WebSocket.OPEN) return;
    if (new TextEncoder().encode(value).length > 8192) {
      setError('Use a message of 8 KiB or less.');
      return;
    }
    try {
      JSON.parse(value);
    } catch {
      setError('Enter a valid JSON message.');
      return;
    }
    setError('');
    start.current = performance.now();
    try {
      socket.send(value);
      log(value, false);
    } catch {
      disconnect();
      setError('Connection closed. Check the WebSocket server and reconnect.');
    }
  };
  return {
    live,
    status,
    connect,
    disconnect,
    send,
    error,
    frames,
    clear: () => {
      start.current = null;
      setFrames([]);
    },
    clearError: () => setError(''),
  };
};
