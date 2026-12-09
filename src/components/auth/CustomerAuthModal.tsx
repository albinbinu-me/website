'use client';

import { useEffect } from 'react';
import { AuthExperience } from '@/components/auth/AuthExperience';
import { useCustomerAuth } from '@/components/auth/CustomerAuthProvider';
import { content } from '@/content/site';

export function CustomerAuthModal() {
  const { modalOpen, modalDefaultMode, closeAuthModal } = useCustomerAuth();

  useEffect(() => {
    if (!modalOpen) {
      return;
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeAuthModal();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [modalOpen, closeAuthModal]);

  if (!modalOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={content.checkoutPage.authSectionTitle}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          closeAuthModal();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e1b16]/60 p-4 backdrop-blur-xs"
    >
      <AuthExperience
        key={modalDefaultMode}
        defaultMode={modalDefaultMode}
        onSuccess={closeAuthModal}
        onClose={closeAuthModal}
        variant="modal"
      />
    </div>
  );
}
