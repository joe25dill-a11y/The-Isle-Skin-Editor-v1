import { useRef, useCallback, useState, useEffect } from 'react';
import BatchWorker from '../batchGenerator.worker?worker';
import type { BatchGenerateRequest, BatchGenerateResponse } from '../batchGenerator.worker';
import type { IsleSkin } from '../skinGenerator';

interface ActiveListener {
  reqId: number;
  onMessage: (e: MessageEvent<BatchGenerateResponse>) => void;
  onError: () => void;
}

export function useBatchGenerator() {
  const workerRef = useRef<Worker | null>(null);
  const reqIdRef = useRef(0);
  const activeListenerRef = useRef<ActiveListener | null>(null);
  const [batchSkins, setBatchSkins] = useState<Map<number, IsleSkin>>(new Map());
  const [batchLoading, setBatchLoading] = useState(false);

  const detachActiveListener = useCallback(() => {
    const active = activeListenerRef.current;
    if (!active || !workerRef.current) return;
    workerRef.current.removeEventListener('message', active.onMessage);
    workerRef.current.removeEventListener('error', active.onError);
    activeListenerRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      detachActiveListener();
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, [detachActiveListener]);

  const generateBatchSkins = useCallback((request: BatchGenerateRequest) => {
    if (!workerRef.current) {
      workerRef.current = new BatchWorker();
    }
    detachActiveListener();

    const reqId = ++reqIdRef.current;
    setBatchLoading(true);
    setBatchSkins(new Map());

    const worker = workerRef.current;

    return new Promise<Map<number, IsleSkin>>((resolve, reject) => {
      const onMessage = (e: MessageEvent<BatchGenerateResponse>) => {
        if (reqId !== reqIdRef.current) return;
        detachActiveListener();
        const map = new Map(e.data.skins.map(s => [s.seed, s.skin]));
        setBatchSkins(map);
        setBatchLoading(false);
        resolve(map);
      };
      const onError = () => {
        if (reqId !== reqIdRef.current) return;
        detachActiveListener();
        setBatchLoading(false);
        reject(new Error('Batch generation worker failed'));
      };
      activeListenerRef.current = { reqId, onMessage, onError };
      worker.addEventListener('message', onMessage);
      worker.addEventListener('error', onError);
      worker.postMessage(request);
    });
  }, [detachActiveListener]);

  const clearBatchSkins = useCallback(() => {
    reqIdRef.current += 1;
    detachActiveListener();
    setBatchSkins(new Map());
    setBatchLoading(false);
  }, [detachActiveListener]);

  return { batchSkins, batchLoading, generateBatchSkins, clearBatchSkins };
}
