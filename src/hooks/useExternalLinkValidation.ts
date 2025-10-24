import { useState, useCallback } from 'react';
import ExternalLinkValidationModal from '../components/ExternalLinkValidationModal';

interface UseExternalLinkValidationReturn {
  showValidationModal: (url: string, domain: string, isSecure: boolean) => Promise<boolean>;
  ExternalLinkModal: React.ComponentType;
}

export const useExternalLinkValidation = (): UseExternalLinkValidationReturn => {
  const [modalVisible, setModalVisible] = useState(false);
  const [pendingUrl, setPendingUrl] = useState('');
  const [pendingDomain, setPendingDomain] = useState('');
  const [pendingIsSecure, setPendingIsSecure] = useState(false);
  const [resolvePromise, setResolvePromise] = useState<((value: boolean) => void) | null>(null);

  const showValidationModal = useCallback((url: string, domain: string, isSecure: boolean): Promise<boolean> => {
    return new Promise((resolve) => {
      setPendingUrl(url);
      setPendingDomain(domain);
      setPendingIsSecure(isSecure);
      setResolvePromise(() => resolve);
      setModalVisible(true);
    });
  }, []);

  const handleProceed = useCallback(() => {
    if (resolvePromise) {
      resolvePromise(true);
      setResolvePromise(null);
    }
    setModalVisible(false);
  }, [resolvePromise]);

  const handleClose = useCallback(() => {
    if (resolvePromise) {
      resolvePromise(false);
      setResolvePromise(null);
    }
    setModalVisible(false);
  }, [resolvePromise]);

  const ExternalLinkModal = useCallback(() => {
    return (
      <ExternalLinkValidationModal
        visible={modalVisible}
        onClose={handleClose}
        onProceed={handleProceed}
        url={pendingUrl}
        domain={pendingDomain}
        isSecure={pendingIsSecure}
      />
    );
  }, [modalVisible, handleClose, handleProceed, pendingUrl, pendingDomain, pendingIsSecure]);

  return {
    showValidationModal,
    ExternalLinkModal,
  };
};
