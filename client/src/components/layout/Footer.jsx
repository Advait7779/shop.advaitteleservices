import React from 'react';
import { Link } from 'react-router-dom';
import { MapPinColorIcon, PhoneColorIcon, MailColorIcon } from '../common/ColorIcons';
import { companyName } from '../../utils/branding';
import StorefrontViews from './StorefrontViews';
import MeasurementPreferences from './MeasurementPreferences';

const Footer = () => {
  return (
    <footer className="bg-[#293d54] text-white border-t border-brand-900">
      {/* Main Footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="grid grid-cols-[0.82fr_1.18fr] gap-x-4 gap-y-7 md:grid-cols-12 md:gap-8">
          <div className="col-span-2 md:col-span-5">
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt="" className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 object-contain" />
              <span className="text-lg font-bold tracking-tight text-white sm:text-xl">{companyName}</span>
            </div>
          </div>

          <div className="min-w-0 md:col-span-3 space-y-3">
            <h4 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wider border-b border-brand-700/60 pb-2">Quick Links</h4>
            <ul className="space-y-2 text-[11.5px] sm:text-xs">
              {[
                { to: '/', label: 'Home' },
                { to: '/about', label: 'About Us' },
                { to: '/shop', label: 'Shop GPS Trackers' },
                { to: '/cart', label: 'My Cart' },
                { to: '/account', label: 'My Account' },
                { to: '/shipping', label: 'Shipping' },
                { to: '/returns', label: 'Returns and Refunds' },
                { to: '/privacy', label: 'Privacy' },
              ].map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="text-brand-300 hover:text-white transition-colors duration-200 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 shrink-0 rounded-full bg-brand-600"></span>
                    <span>{link.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="min-w-0 md:col-span-4 space-y-3">
            <h4 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wider border-b border-brand-700/60 pb-2">Head Office</h4>
            <div className="space-y-2.5 sm:space-y-3 text-[11px] sm:text-xs text-brand-200">
              <div className="flex items-start gap-2 sm:gap-2.5">
                <MapPinColorIcon className="w-4 h-4 mt-0.5 shrink-0" />
                <span className="leading-relaxed">Office No.522, 5th Floor, Amanora Chambers, Amanora Town Centre East Block, Pune 411028.</span>
              </div>
              <div className="flex items-center gap-2 sm:gap-2.5">
                <PhoneColorIcon className="w-4 h-4 shrink-0" />
                <a href="tel:+918282982829" className="hover:text-white transition-colors duration-200 font-medium">+91 82829 82829</a>
              </div>
              <div className="flex items-center gap-2 sm:gap-2.5">
                <MailColorIcon className="w-4 h-4 shrink-0" />
                <a href="mailto:sales@advaitteleservices.com" className="min-w-0 break-all hover:text-white transition-colors duration-200">sales@advaitteleservices.com</a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-brand-400 sm:flex-row">
          <p className="text-center sm:text-left">© {new Date().getFullYear()} {companyName} All rights reserved.</p>
          <StorefrontViews />
          <MeasurementPreferences />
          <div className="flex items-center text-[11px]">
            <span>Secured by Razorpay</span>
          </div>
        </div>

        <div className="mt-5 border-t border-white/10 pt-4 text-center text-xs">
          <span className="text-slate-300">Website Designed &amp; Developed by </span>
          <a
            href="https://advaitdigital.co.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-[#facc15] hover:underline"
          >
            Advait Digital
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
