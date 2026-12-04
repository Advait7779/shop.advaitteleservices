import React, { useState } from 'react';
import { CheckCircle2, PhoneCall } from 'lucide-react';
import api from '../../services/api';

const normalizePhoneInput = (value) => value.replace(/\D/g, '').slice(0, 10);

const TalkToTeamCard = ({
  variant = 'wide',
  productTitle = '',
  productSlug = '',
}) => {
  const isCompact = variant === 'compact';
  const [mobile, setMobile] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedPhone, setConfirmedPhone] = useState('');

  const heading = isCompact
    ? 'Have queries about this product?'
    : 'Confused between the products?';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await api.post('/storefront/callback', {
        mobileNumber: mobile,
        productTitle,
        productSlug,
        source: isCompact ? 'product' : 'home',
      });
      if (res.data?.success) {
        setConfirmedPhone(mobile);
        setMobile('');
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Could not submit right now. Please try again or call +91 82829 82829.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className={`rounded-2xl border border-[#dce6f0] bg-[#f4f7fb] shadow-xs ${
        isCompact ? 'p-4 sm:p-5' : 'p-5 sm:px-8 sm:py-6'
      }`}
    >
      <div
        className={`grid grid-cols-1 items-center ${
          isCompact
            ? 'gap-4 sm:grid-cols-[156px_minmax(0,1fr)]'
            : 'gap-6 md:grid-cols-[230px_minmax(0,1fr)] md:gap-8'
        }`}
      >
        {/* Support Specialist Illustration */}
        <div className="flex justify-center">
          <img
            src="/banners/talk-with-team.jpg"
            alt="Advait Teleservices support specialist ready to help with your queries"
            loading="lazy"
            decoding="async"
            className={`block h-auto w-full object-contain mix-blend-multiply select-none ${
              isCompact ? 'max-w-[170px] sm:max-w-[156px]' : 'max-w-[210px] md:max-w-[230px]'
            }`}
          />
        </div>

        {/* Heading, Subtext & Callback Form */}
        <div className="min-w-0 space-y-2.5 text-center sm:text-left">
          <div className="space-y-1">
            <h3
              className={`font-extrabold tracking-tight text-[#172536] ${
                isCompact ? 'text-base sm:text-lg' : 'text-lg sm:text-2xl'
              }`}
            >
              {heading}
            </h3>
            <p
              className={`text-[#52677c] ${
                isCompact ? 'text-xs sm:text-[13px]' : 'text-xs sm:text-sm'
              }`}
            >
              Enter your contact number for queries. Our team will reach out ASAP.
            </p>
          </div>

          {confirmedPhone ? (
            <div className="rounded-xl border border-[#c3d2e0] bg-white px-4 py-3 text-left">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#385775]" />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xs sm:text-sm font-semibold text-[#172536]">
                    Thanks! Our team will contact you shortly on +91 {confirmedPhone}.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#52677c]">
                    <a
                      href="tel:+918282982829"
                      className="inline-flex items-center gap-1 font-semibold text-[#385775] hover:underline"
                    >
                      <PhoneCall className="h-3 w-3" />
                      Call +91 82829 82829
                    </a>
                    <button
                      type="button"
                      onClick={() => setConfirmedPhone('')}
                      className="font-semibold text-[#385775] hover:underline"
                    >
                      Submit another number
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-1.5" noValidate>
              <div
                className={`flex items-center rounded-md border border-[#c8d7e6] bg-white p-1 shadow-xs transition-all focus-within:border-[#385775] focus-within:ring-2 focus-within:ring-[#385775]/15 ${
                  isCompact ? 'w-full' : 'mx-auto max-w-md md:mx-0'
                }`}
              >
                <span className="shrink-0 pl-3 pr-1.5 text-xs font-bold text-[#172536]">
                  +91
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => {
                    setMobile(normalizePhoneInput(e.target.value));
                    if (error) setError('');
                  }}
                  placeholder="Enter your mobile"
                  aria-label="Enter your 10-digit mobile number"
                  className="min-w-0 flex-1 bg-transparent py-1.5 pr-2 text-xs sm:text-sm text-[#172536] placeholder:text-gray-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="shrink-0 whitespace-nowrap rounded-sm bg-[#293d54] hover:bg-[#172536] disabled:opacity-60 px-3.5 sm:px-4 py-2 text-xs font-bold text-white transition-colors cursor-pointer"
                >
                  {submitting ? 'Sending...' : 'Talk with our team'}
                </button>
              </div>
              {error && (
                <p role="alert" className="text-[11px] font-medium text-red-600 px-1">
                  {error}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default TalkToTeamCard;
