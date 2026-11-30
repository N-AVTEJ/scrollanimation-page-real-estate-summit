import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface EnquiryDialogProps {
  open: boolean;
  onClose: () => void;
}

export function EnquiryDialog({ open, onClose }: EnquiryDialogProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [residence, setResidence] = useState('Skyline Penthouse');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (!trimmedName) {
      setError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setSubmitted(true);
  };

  const handleResetAndClose = () => {
    setSubmitted(false);
    setError('');
    setName('');
    setEmail('');
    onClose();
  };

  return (
    <div
      className="enquiry-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleResetAndClose();
      }}
    >
      <div
        className="enquiry-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="enquiry-dialog-title"
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-xs font-medium tracking-[0.2em] uppercase text-white/60 mb-1">
              HARBORLUX PRIVATE OFFICE
            </p>
            <h2
              id="enquiry-dialog-title"
              className="text-xl font-semibold text-white tracking-tight"
            >
              Private Residence Enquiry
            </h2>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label="Close enquiry dialog"
            className="w-8 h-8 rounded-full inline-flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submitted ? (
          <div className="space-y-4">
            <p className="text-sm text-white/85 leading-relaxed">
              Thank you, <span className="font-semibold text-white">{name.trim()}</span>. A senior Harborlux advisor will contact you at{' '}
              <span className="font-semibold text-white">{email.trim()}</span> regarding{' '}
              <span className="text-white">{residence}</span>.
            </p>
            <button
              type="button"
              onClick={handleResetAndClose}
              className="w-full h-11 rounded-full bg-[#F2B8C0] hover:bg-[#F7C9D0] text-[#180F3C] font-semibold text-sm transition-colors cursor-pointer"
            >
              Return to Harborlux
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="enquiry-name"
                className="block text-xs font-medium text-white/75 mb-1.5"
              >
                Full name
              </label>
              <input
                id="enquiry-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Morgan"
                className="w-full h-11 px-3.5 rounded-xl bg-white/8 border border-white/15 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#F2B8C0]"
              />
            </div>

            <div>
              <label
                htmlFor="enquiry-email"
                className="block text-xs font-medium text-white/75 mb-1.5"
              >
                Email address
              </label>
              <input
                id="enquiry-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@domain.com"
                className="w-full h-11 px-3.5 rounded-xl bg-white/8 border border-white/15 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#F2B8C0]"
              />
            </div>

            <div>
              <label
                htmlFor="enquiry-residence"
                className="block text-xs font-medium text-white/75 mb-1.5"
              >
                Residence interest
              </label>
              <select
                id="enquiry-residence"
                value={residence}
                onChange={(e) => setResidence(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#1a1542] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F2B8C0]"
              >
                <option value="Skyline Penthouse">Skyline Penthouse</option>
                <option value="Harbour Duplex">Harbour Duplex</option>
                <option value="Private Rooftop Residence">
                  Private Rooftop Residence
                </option>
              </select>
            </div>

            {error && (
              <p role="alert" className="text-xs text-[#F7C9D0]">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full h-11 rounded-full bg-[#F2B8C0] hover:bg-[#F7C9D0] text-[#180F3C] font-semibold text-sm transition-colors cursor-pointer"
            >
              Request Private Viewing
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
