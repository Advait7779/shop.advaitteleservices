import React from 'react';

const iconProps = (className) => ({
  viewBox: '0 0 24 24',
  fill: 'none',
  xmlns: 'http://www.w3.org/2000/svg',
  'aria-hidden': 'true',
  className: className || 'h-4 w-4 shrink-0',
});

export const GridColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <rect x="3" y="3" width="8" height="8" rx="2" fill="#2563eb" />
    <rect x="13" y="3" width="8" height="8" rx="2" fill="#f59e0b" />
    <rect x="3" y="13" width="8" height="8" rx="2" fill="#10b981" />
    <rect x="13" y="13" width="8" height="8" rx="2" fill="#ef4444" />
  </svg>
);

export const MapPinColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M12 2.5C8.13 2.5 5 5.63 5 9.5c0 5.1 7 12 7 12s7-6.9 7-12c0-3.87-3.13-7-7-7Z" fill="#ef4444" />
    <circle cx="12" cy="9.5" r="2.8" fill="#fef08a" />
  </svg>
);

export const SignalColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M5.6 18.4a9 9 0 0 1 0-12.8M18.4 5.6a9 9 0 0 1 0 12.8" stroke="#8b5cf6" strokeWidth="2.1" strokeLinecap="round" />
    <path d="M8.5 15.5a5 5 0 0 1 0-7M15.5 8.5a5 5 0 0 1 0 7" stroke="#06b6d4" strokeWidth="2.1" strokeLinecap="round" />
    <circle cx="12" cy="12" r="2.5" fill="#f59e0b" />
  </svg>
);

export const FuelColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <rect x="4" y="4" width="11" height="16" rx="2" fill="#f59e0b" />
    <rect x="6.2" y="6.5" width="6.6" height="4.2" rx="0.8" fill="#fef9c3" />
    <path d="M15 8h1.5a1.5 1.5 0 0 1 1.5 1.5V16a1.5 1.5 0 0 0 3 0v-5.5l-2.5-2.5" stroke="#ea580c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="3" y="19" width="13" height="2" rx="1" fill="#b45309" />
  </svg>
);

export const PersonColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <circle cx="12" cy="7.5" r="4" fill="#3b82f6" />
    <path d="M4.5 19.5c0-3.6 3.36-6 7.5-6s7.5 2.4 7.5 6" fill="#06b6d4" />
  </svg>
);

export const CameraColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M8.2 5h7.6l1.3 2H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h2.9l1.3-2Z" fill="#4f46e5" />
    <circle cx="12" cy="13" r="3.8" fill="#e0f2fe" />
    <circle cx="12" cy="13" r="2" fill="#0ea5e9" />
    <circle cx="18" cy="9.8" r="1" fill="#facc15" />
  </svg>
);

export const SunColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <circle cx="12" cy="12" r="4.5" fill="#facc15" stroke="#f59e0b" strokeWidth="1.2" />
    <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" stroke="#f59e0b" strokeWidth="2.1" strokeLinecap="round" />
  </svg>
);

export const DashcamColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <rect x="2.5" y="6.5" width="13.5" height="11" rx="2.5" fill="#e11d48" />
    <path d="M16 10l5-2.8v9.6L16 14v-4Z" fill="#fb7185" />
    <circle cx="8" cy="12" r="2.6" fill="#fef2f2" />
    <circle cx="8" cy="12" r="1.2" fill="#1e293b" />
  </svg>
);

export const ShieldColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M12 2.5 4.5 5.6v5.9c0 4.6 3.1 8.5 7.5 10 4.4-1.5 7.5-5.4 7.5-10V5.6L12 2.5Z" fill="#10b981" />
    <path d="M8.7 12.2l2.2 2.2 4.4-4.6" stroke="#ecfdf5" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const TagColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M3 11.2V4.5A1.5 1.5 0 0 1 4.5 3h6.7l9.5 9.5a1.5 1.5 0 0 1 0 2.1l-6.1 6.1a1.5 1.5 0 0 1-2.1 0L3 11.2Z" fill="#f97316" />
    <circle cx="7.8" cy="7.8" r="1.6" fill="#fff7ed" />
  </svg>
);

export const PhoneColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.24c1.12.37 2.33.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.6 21 3 13.4 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.27.2 2.48.57 3.6a1 1 0 0 1-.25 1l-2.22 2.2Z" fill="#22c55e" />
  </svg>
);

export const MailColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <rect x="2.5" y="5" width="19" height="14" rx="2.5" fill="#38bdf8" />
    <path d="M3.5 6.8l8.5 6.2 8.5-6.2" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const CarColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M5 11l1.8-4.5A2 2 0 0 1 8.7 5.2h6.6a2 2 0 0 1 1.9 1.3L19 11H5Z" fill="#60a5fa" />
    <rect x="3" y="10.5" width="18" height="6.5" rx="2" fill="#2563eb" />
    <circle cx="7.5" cy="17.5" r="2.2" fill="#1e293b" stroke="#e2e8f0" strokeWidth="0.9" />
    <circle cx="16.5" cy="17.5" r="2.2" fill="#1e293b" stroke="#e2e8f0" strokeWidth="0.9" />
    <rect x="18" y="12.5" width="2" height="1.5" rx="0.5" fill="#fde047" />
  </svg>
);

export const BikeColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <circle cx="6.2" cy="16.5" r="3.2" stroke="#334155" strokeWidth="2" fill="#e2e8f0" />
    <circle cx="17.8" cy="16.5" r="3.2" stroke="#334155" strokeWidth="2" fill="#e2e8f0" />
    <path d="M6.2 16.5l4-6.5h4.2l3.4 6.5M10.2 10l-1.5-3h3.3" stroke="#ef4444" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M13 8.5l2.5-1.5" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const TruckColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <rect x="2.5" y="6.5" width="12.5" height="9.5" rx="1.6" fill="#f59e0b" />
    <path d="M15 9.5h4l2.5 3v3.5H15v-6.5Z" fill="#0ea5e9" />
    <circle cx="7" cy="17" r="2.3" fill="#1e293b" stroke="#f8fafc" strokeWidth="0.9" />
    <circle cx="17.8" cy="17" r="2.3" fill="#1e293b" stroke="#f8fafc" strokeWidth="0.9" />
  </svg>
);

export const BusColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <rect x="4" y="3.5" width="16" height="14" rx="2.5" fill="#10b981" />
    <rect x="6" y="6" width="12" height="5.5" rx="1" fill="#d1fae5" />
    <circle cx="7.5" cy="14.5" r="1.2" fill="#fde047" />
    <circle cx="16.5" cy="14.5" r="1.2" fill="#fde047" />
    <rect x="6" y="17.5" width="3" height="2.2" rx="1" fill="#1e293b" />
    <rect x="15" y="17.5" width="3" height="2.2" rx="1" fill="#1e293b" />
  </svg>
);

export const FleetColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M12 3l8 16.5-8-3.8-8 3.8L12 3Z" fill="#6366f1" />
    <path d="M12 3v12.7l8 3.8L12 3Z" fill="#3b82f6" />
  </svg>
);

export const PackageColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M12 2.8l8.5 4.6v9.2L12 21.2l-8.5-4.6V7.4L12 2.8Z" fill="#f59e0b" />
    <path d="M12 12l8.5-4.6L12 2.8 3.5 7.4 12 12Z" fill="#fcd34d" />
    <path d="M12 12v9.2" stroke="#b45309" strokeWidth="1.6" />
  </svg>
);

export const HomeColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M3 10.8L12 3l9 7.8v9.2a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 20v-9.2Z" fill="#f97316" />
    <path d="M2 11.2L12 2.6l10 8.6" stroke="#dc2626" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="9.5" y="13.5" width="5" height="8" rx="0.8" fill="#fef3c7" />
  </svg>
);

export const OfficeColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <rect x="4" y="3.5" width="11" height="17.5" rx="1.4" fill="#3b82f6" />
    <rect x="15" y="9" width="5" height="12" rx="1" fill="#0ea5e9" />
    <rect x="6.5" y="6.5" width="2.2" height="2.2" rx="0.4" fill="#dbeafe" />
    <rect x="10.3" y="6.5" width="2.2" height="2.2" rx="0.4" fill="#dbeafe" />
    <rect x="6.5" y="10.5" width="2.2" height="2.2" rx="0.4" fill="#dbeafe" />
    <rect x="10.3" y="10.5" width="2.2" height="2.2" rx="0.4" fill="#dbeafe" />
    <rect x="8.2" y="15.5" width="2.6" height="5.5" rx="0.4" fill="#fef08a" />
  </svg>
);

export const WarehouseColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M2.5 10l9.5-6 9.5 6v10a1 1 0 0 1-1 1h-17a1 1 0 0 1-1-1V10Z" fill="#6366f1" />
    <rect x="6.5" y="12.5" width="11" height="8.5" rx="1" fill="#e0e7ff" />
    <path d="M6.5 15.5h11M6.5 18.2h11" stroke="#818cf8" strokeWidth="1.2" />
  </svg>
);

export const FarmColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M12 20V11" stroke="#15803d" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M12 12c-4.5 0-7-2.8-7-6.8 4.4 0 7 2.6 7 6.8Z" fill="#22c55e" />
    <path d="M12 14c4.5 0 7-2.8 7-6.8-4.4 0-7 2.6-7 6.8Z" fill="#16a34a" />
    <path d="M6 20h12" stroke="#854d0e" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const ClockColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <circle cx="12" cy="12" r="9" fill="#3b82f6" />
    <path d="M12 7v5l3.5 2" stroke="#fef08a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ReportColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <rect x="4.5" y="3" width="15" height="18" rx="2" fill="#8b5cf6" />
    <path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4.5" stroke="#f5f3ff" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const KeyColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <circle cx="8" cy="12" r="4.2" fill="#f59e0b" />
    <circle cx="8" cy="12" r="1.6" fill="#fffbeb" />
    <path d="M12.2 12H21M17.5 12v3M20 12v2.4" stroke="#d97706" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const GlobeColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <circle cx="12" cy="12" r="9" fill="#0ea5e9" />
    <ellipse cx="12" cy="12" rx="4.2" ry="9" stroke="#e0f2fe" strokeWidth="1.5" />
    <path d="M3.5 9.5h17M3.5 14.5h17" stroke="#bae6fd" strokeWidth="1.4" />
  </svg>
);

export const MobileColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" fill="#10b981" />
    <rect x="8.3" y="5" width="7.4" height="12.2" rx="1" fill="#ecfdf5" />
    <circle cx="12" cy="19.2" r="1" fill="#d1fae5" />
  </svg>
);

export const AwardColorIcon = ({ className }) => (
  <svg {...iconProps(className)}>
    <circle cx="12" cy="9" r="5.5" fill="#facc15" stroke="#d97706" strokeWidth="1.2" />
    <path d="M8.5 13.5L7 21l5-2.5L17 21l-1.5-7.5" fill="#ef4444" />
  </svg>
);

export const CATEGORY_COLOR_ICONS = {
  all: GridColorIcon,
  gps: MapPinColorIcon,
  'vehicle-gps': MapPinColorIcon,
  'magnetic-trackers': SignalColorIcon,
  'fuel-sensors': FuelColorIcon,
  'personal-gps': PersonColorIcon,
  cctv: CameraColorIcon,
  'solar-cctv': SunColorIcon,
  'dash-cameras': DashcamColorIcon,
  'security-doors': ShieldColorIcon,
};

export const getCategoryColorIcon = (categoryId) => CATEGORY_COLOR_ICONS[categoryId] || TagColorIcon;
