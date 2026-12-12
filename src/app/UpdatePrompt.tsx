import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useToast } from '@/components/ui/Toast';

/** Registers the service worker and tells the user when offline use is ready or an update is waiting. */
export function UpdatePrompt() {
  const toast = useToast();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    if (offlineReady) {
      toast({ message: 'Ready to work offline', tone: 'info' });
      setOfflineReady(false);
    }
  }, [offlineReady, setOfflineReady, toast]);

  useEffect(() => {
    if (needRefresh) {
      toast({
        message: 'A new version of Montra is available',
        tone: 'info',
        duration: 0,
        action: { label: 'Update', onClick: () => void updateServiceWorker(true) },
      });
      setNeedRefresh(false);
    }
  }, [needRefresh, setNeedRefresh, updateServiceWorker, toast]);

  return null;
}
