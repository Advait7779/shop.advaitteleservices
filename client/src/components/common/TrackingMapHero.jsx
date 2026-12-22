import React, { useEffect, useRef, useState } from 'react';
import {
  DESKTOP_BUILDINGS,
  DESKTOP_PARKS,
  MOBILE_BUILDINGS,
  MOBILE_PARKS,
} from './mapCityData';

const MOBILE_TREES = [
  { cx: 114, cy: 30, r: 9 },
  { cx: 145, cy: 24, r: 10.5 },
  { cx: 186, cy: 35, r: 8 },
  { cx: 92, cy: -6, r: 8.5 },
  { cx: 168, cy: -8, r: 9.5 },
  { cx: 204, cy: 12, r: 7.5 },
  { cx: 362, cy: 535, r: 7.5 },
  { cx: 344, cy: 560, r: 6.5 },
  { cx: 356, cy: 578, r: 7.8 },
  { cx: 346, cy: 618, r: 8.2 },
  { cx: 248, cy: 520, r: 6.4 },
];

const DESKTOP_TREES = [
  { cx: 94, cy: 134, r: 10 },
  { cx: 112, cy: 142, r: 7.5 },
  { cx: 88, cy: 168, r: 8.2 },
  { cx: 166, cy: 128, r: 10 },
  { cx: 182, cy: 138, r: 7 },
  { cx: 136, cy: 112, r: 8.6 },
  { cx: 108, cy: 248, r: 9.5 },
  { cx: 134, cy: 262, r: 7.2 },
  { cx: 176, cy: 256, r: 8 },
  { cx: 198, cy: 272, r: 9 },
  { cx: 228, cy: 304, r: 9.5 },
  { cx: 454, cy: 158, r: 8.5 },
  { cx: 472, cy: 172, r: 7 },
  { cx: 494, cy: 178, r: 9 },
  { cx: 988, cy: 112, r: 9 },
  { cx: 1016, cy: 96, r: 8 },
  { cx: 1055, cy: 112, r: 10 },
  { cx: 1084, cy: 92, r: 8.4 },
  { cx: 1086, cy: 148, r: 8.5 },
  { cx: 1034, cy: 198, r: 10 },
  { cx: 1072, cy: 218, r: 8.5 },
  { cx: 1094, cy: 182, r: 7.6 },
  { cx: 1052, cy: 256, r: 8.2 },
  { cx: 1084, cy: 268, r: 7 },
  { cx: 1278, cy: 306, r: 7.5 },
  { cx: 1288, cy: 326, r: 8 },
  { cx: 1312, cy: 298, r: 9 },
  { cx: 1320, cy: 334, r: 7.2 },
  { cx: 1055, cy: 318, r: 9.5 },
];

/**
 * Shared SVG definitions for clean light-mode vector cartography water gradients,
 * GPS pin shading, pearl-metallic vehicle materials, and soft shadows.
 */
const MapSvgDefs = () => (
  <defs>
    <linearGradient id="advait-map-water" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0%" stopColor="#cde9ec" />
      <stop offset="50%" stopColor="#bce1e6" />
      <stop offset="100%" stopColor="#aed8e0" />
    </linearGradient>

    <linearGradient id="advait-park-pond" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0%" stopColor="#cbe8ec" />
      <stop offset="100%" stopColor="#b9dfe6" />
    </linearGradient>

    <linearGradient id="advait-car-body-grad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ef4444" />
      <stop offset="50%" stopColor="#dc2626" />
      <stop offset="100%" stopColor="#991b1b" />
    </linearGradient>

    <linearGradient id="advait-car-roof-grad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#dc2626" />
      <stop offset="55%" stopColor="#ef4444" />
      <stop offset="100%" stopColor="#b91c1c" />
    </linearGradient>

    <linearGradient id="advait-car-glass-grad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#0f1f2e" />
      <stop offset="65%" stopColor="#1b344a" />
      <stop offset="100%" stopColor="#2f5778" />
    </linearGradient>

    <linearGradient id="advait-headlight-beam" x1="0" y1="0.5" x2="1" y2="0.5">
      <stop offset="0%" stopColor="#fff8d6" stopOpacity="0.45" />
      <stop offset="55%" stopColor="#fff8d6" stopOpacity="0.14" />
      <stop offset="100%" stopColor="#fff8d6" stopOpacity="0" />
    </linearGradient>

    <linearGradient id="advait-truck-box-grad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#3b82f6" />
      <stop offset="50%" stopColor="#2563eb" />
      <stop offset="100%" stopColor="#1d4ed8" />
    </linearGradient>

    <linearGradient id="advait-truck-cab-grad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#1d4ed8" />
      <stop offset="60%" stopColor="#2563eb" />
      <stop offset="100%" stopColor="#1e3a8a" />
    </linearGradient>

    <radialGradient id="advait-vehicle-beacon-glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#094a88" stopOpacity="0.62" />
      <stop offset="52%" stopColor="#1368b8" stopOpacity="0.34" />
      <stop offset="100%" stopColor="#1e75b3" stopOpacity="0" />
    </radialGradient>

    <linearGradient id="advait-bike-body-grad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#162b40" />
      <stop offset="52%" stopColor="#265078" />
      <stop offset="100%" stopColor="#1b3a59" />
    </linearGradient>

    <filter id="advait-marker-shadow" x="-60%" y="-60%" width="220%" height="220%">
      <feDropShadow dx="0" dy="4" stdDeviation="4.5" floodColor="#152f45" floodOpacity="0.28" />
    </filter>

    <filter id="advait-car-shadow" x="-70%" y="-70%" width="240%" height="240%">
      <feDropShadow dx="1.5" dy="4" stdDeviation="3.6" floodColor="#0e2538" floodOpacity="0.30" />
    </filter>

    <filter id="advait-bike-shadow" x="-80%" y="-80%" width="260%" height="260%">
      <feDropShadow dx="0" dy="0" stdDeviation="2.8" floodColor="#0e2538" floodOpacity="0.34" />
    </filter>
  </defs>
);

/**
 * Clean flat vector trees inside park polygons.
 */
const VectorTrees = ({ trees }) => (
  <g fill="#b5dcbf" opacity="0.86">
    {trees.map(({ cx, cy, r }, i) => (
      <circle key={`vt-${i}`} cx={cx} cy={cy} r={r} />
    ))}
  </g>
);

/**
 * Crisp 2.5D white-layout vector buildings matching clean street map styling.
 */
const VectorBuildings = ({ buildings, prefix }) => (
  <g>
    <g fill="#dbe3e5" transform="translate(1.8 2.2)">
      {buildings.map((d, i) => <path key={`${prefix}-s-${i}`} d={d} />)}
    </g>
    <g fill="#f9fbfb" stroke="#dae3e5" strokeWidth="0.9">
      {buildings.map((d, i) => <path key={`${prefix}-b-${i}`} d={d} />)}
    </g>
  </g>
);

/**
 * Flush white-layout concrete river bridge with open continuous roadway ends,
 * side barrier guardrails, bank abutments, and shadow clipped strictly to river water.
 */
const AerialRiverBridge = ({ p1, p2, roadWidth, riverD, clipId }) => {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const half = roadWidth / 2;
  const wallH = 2.4;

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <path d={riverD} />
        </clipPath>
      </defs>

      {/* Soft cool bridge cast shadow strictly over river water */}
      <g clipPath={`url(#${clipId})`}>
        <g transform={`translate(${p1.x + 3.5} ${p1.y + 5.5}) rotate(${angle})`}>
          <rect
            x="-4"
            y={-(half + wallH)}
            width={len + 8}
            height={roadWidth + wallH * 2}
            fill="#3e6f7d"
            opacity="0.24"
          />
        </g>
      </g>

      {/* Open-ended bridge deck aligned flush with approach road */}
      <g transform={`translate(${p1.x} ${p1.y}) rotate(${angle})`}>
        <rect x="0" y={half + wallH - 0.3} width={len} height="1.3" fill="#aebfc6" opacity="0.7" />
        <rect x="-1.5" y={-half} width={len + 3} height={roadWidth} fill="#cfd8e0" />

        {[1.5, len * 0.35, len * 0.65, len - 1.5].map((jx, idx) => (
          <line
            key={`joint-${idx}`}
            x1={jx}
            y1={-half}
            x2={jx}
            y2={half}
            stroke="#b5c3cf"
            strokeWidth="0.75"
            opacity="0.8"
          />
        ))}

        <line
          x1="2"
          y1="0"
          x2={len - 2}
          y2="0"
          stroke="#f1f5f9"
          strokeWidth="1.1"
          strokeDasharray="5 5.5"
          opacity="0.92"
        />

        {/* Parallel side concrete parapet walls (open roadway ends) */}
        <rect x="0" y={-(half + wallH)} width={len} height={wallH} fill="#c2d0d6" />
        <rect x="0" y={-(half + wallH - 0.5)} width={len} height="1.0" fill="#e5edf0" />

        <rect x="0" y={half} width={len} height={wallH} fill="#bccbd2" />
        <rect x="0" y={half + 0.5} width={len} height="1.0" fill="#dce6ea" />

        {/* Flared concrete bank abutment piers */}
        <rect x="-2.2" y={-(half + wallH + 0.8)} width="5.0" height={wallH + 0.8} fill="#cfdbe0" stroke="#a6bac2" strokeWidth="0.4" />
        <rect x="-2.2" y={half} width="5.0" height={wallH + 0.8} fill="#c6d4da" stroke="#a6bac2" strokeWidth="0.4" />
        <rect x={len - 2.8} y={-(half + wallH + 0.8)} width="5.0" height={wallH + 0.8} fill="#cfdbe0" stroke="#a6bac2" strokeWidth="0.4" />
        <rect x={len - 2.8} y={half} width="5.0" height={wallH + 0.8} fill="#c6d4da" stroke="#a6bac2" strokeWidth="0.4" />
      </g>
    </g>
  );
};

/**
 * Shared intense dark-blue GPS sonar halo & ambient glow around live vehicles.
 */
const VehicleGpsHalo = ({ cx = 0, radius = 28 }) => (
  <g transform={`translate(${cx} 0)`}>
    <circle cx="0" cy="0" r={radius} fill="url(#advait-vehicle-beacon-glow)" />
    <circle cx="0" cy="0" r="15" className="map-car-gps-ring" />
    <circle cx="0" cy="0" r="14" className="map-car-gps-ring--delayed" />
  </g>
);

/**
 * Realistic top-down Pearl-White modern SUV/Sedan oriented along +X,
 * driving continuously from top-left entrance off the right banner edge.
 */
const RealisticVehicle = React.forwardRef(({ initialTransform, scale = 1 }, ref) => (
  <g ref={ref} transform={initialTransform}>
    <g transform={`scale(${scale * 0.88})`}>
      <VehicleGpsHalo cx={0} radius={27} />

      <polygon points="16,-6.8 48,-15 48,15 16,6.8" fill="url(#advait-headlight-beam)" />

      <g filter="url(#advait-car-shadow)">
        <rect x="-14" y="-10.2" width="6.6" height="2.4" rx="1" fill="#111d28" />
        <rect x="-14" y="7.8" width="6.6" height="2.4" rx="1" fill="#111d28" />
        <rect x="7.4" y="-10.2" width="6.6" height="2.4" rx="1" fill="#111d28" />
        <rect x="7.4" y="7.8" width="6.6" height="2.4" rx="1" fill="#111d28" />

        <path
          d="M -18.5 -6.2 C -18.5 -8.5 -16 -9.4 -11.5 -9.4 L 11.2 -9.4 C 15.6 -9.4 18.6 -7.4 19.2 -3.8 L 19.2 3.8 C 18.6 7.4 15.6 9.4 11.2 9.4 L -11.5 9.4 C -16 9.4 -18.5 8.5 -18.5 6.2 Z"
          fill="url(#advait-car-body-grad)"
          stroke="#7f1d1d"
          strokeWidth="1.2"
        />

        <path
          d="M 9.2 -5.8 L 16.8 -4.4 M 9.2 5.8 L 16.8 4.4"
          stroke="#fca5a5"
          strokeWidth="0.75"
          strokeLinecap="round"
        />

        <path d="M 4.6 -9.4 L 6.4 -11.8 L 8.6 -11.2 L 7.5 -9.4 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="0.8" />
        <path d="M 4.6 9.4 L 6.4 11.8 L 8.6 11.2 L 7.5 9.4 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="0.8" />

        <path
          d="M -14 -5.8 C -12.4 -6.9 -8.6 -6.9 -6.8 -6.6 L 6.2 -7.0 C 8.8 -6.8 10.6 -5.5 11.1 -3.6 L 11.1 3.6 C 10.6 5.5 8.8 6.8 6.2 7.0 L -6.8 6.6 C -8.6 6.9 -12.4 6.9 -14 5.8 Z"
          fill="url(#advait-car-glass-grad)"
        />

        <rect
          x="-9.6"
          y="-5.3"
          width="13.0"
          height="10.6"
          rx="2.6"
          fill="url(#advait-car-roof-grad)"
          stroke="#7f1d1d"
          strokeWidth="0.7"
        />
        <rect x="-5.4" y="-3.6" width="5.4" height="7.2" rx="1.4" fill="#182f44" opacity="0.78" />

        <path
          d="M 5.8 -5.4 L 9.2 -2.9 M 5.4 -2.8 L 8.8 -0.5"
          stroke="#ffffff"
          strokeWidth="0.95"
          strokeLinecap="round"
          opacity="0.45"
        />

        <path d="M 17.2 -7.4 C 18.4 -6.6 18.9 -5.3 18.9 -3.9" fill="none" stroke="#fff7c2" strokeWidth="1.7" strokeLinecap="round" />
        <path d="M 17.2 7.4 C 18.4 6.6 18.9 5.3 18.9 3.9" fill="none" stroke="#fff7c2" strokeWidth="1.7" strokeLinecap="round" />
        <path d="M -18.1 -7.0 L -18.1 -4.0 M -18.1 4.0 L -18.1 7.0" fill="none" stroke="#ef4444" strokeWidth="1.7" strokeLinecap="round" />
      </g>
    </g>
  </g>
));

/**
 * Realistic top-down commercial Cargo Truck oriented along +X,
 * entering from the left side of the map banner and exiting below the bottom edge.
 */
const RealisticTruck = React.forwardRef(({ initialTransform, scale = 0.86 }, ref) => (
  <g ref={ref} transform={initialTransform}>
    <g transform={`scale(${scale})`}>
      <VehicleGpsHalo cx={-2} radius={30} />

      <polygon points="20,-7.4 52,-15.5 52,15.5 20,7.4" fill="url(#advait-headlight-beam)" />

      <g filter="url(#advait-car-shadow)">
        {/* Heavy multi-axle tires */}
        <rect x="-21" y="-11.4" width="6.2" height="2.4" rx="0.9" fill="#111d28" />
        <rect x="-21" y="9.0" width="6.2" height="2.4" rx="0.9" fill="#111d28" />
        <rect x="-9" y="-11.4" width="6.2" height="2.4" rx="0.9" fill="#111d28" />
        <rect x="-9" y="9.0" width="6.2" height="2.4" rx="0.9" fill="#111d28" />
        <rect x="9.5" y="-10.6" width="5.8" height="2.3" rx="0.9" fill="#111d28" />
        <rect x="9.5" y="8.3" width="5.8" height="2.3" rx="0.9" fill="#111d28" />

        {/* Coupling frame between cargo box and tractor cab */}
        <rect x="2" y="-5.2" width="5.5" height="10.4" rx="1" fill="#1a2f44" />

        {/* Rear cargo trailer box */}
        <rect
          x="-24.5"
          y="-10.2"
          width="27.5"
          height="20.4"
          rx="2.4"
          fill="url(#advait-truck-box-grad)"
          stroke="#1e3a8a"
          strokeWidth="1.15"
        />
        <line x1="-19" y1="-9.2" x2="-19" y2="9.2" stroke="#93c5fd" strokeWidth="1" opacity="0.65" />
        <line x1="-13.5" y1="-9.2" x2="-13.5" y2="9.2" stroke="#93c5fd" strokeWidth="1" opacity="0.65" />
        <line x1="-8" y1="-9.2" x2="-8" y2="9.2" stroke="#93c5fd" strokeWidth="1" opacity="0.65" />
        <line x1="-2.5" y1="-9.2" x2="-2.5" y2="9.2" stroke="#93c5fd" strokeWidth="1" opacity="0.65" />
        <line x1="-22.5" y1="-8.5" x2="1.2" y2="-8.5" stroke="#bfdbfe" strokeWidth="1.2" opacity="0.85" />
        <line x1="-22.5" y1="8.5" x2="1.2" y2="8.5" stroke="#bfdbfe" strokeWidth="1.2" opacity="0.85" />

        {/* Side wing mirrors on cab */}
        <path d="M 12.2 -9.4 L 13.8 -12.0 L 15.6 -11.4 L 14.6 -9.4 Z" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="0.7" />
        <path d="M 12.2 9.4 L 13.8 12.0 L 15.6 11.4 L 14.6 9.4 Z" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="0.7" />

        {/* Blue fleet truck cab */}
        <path
          d="M 5.8 -7.8 C 5.8 -9.1 7.2 -9.6 9.4 -9.6 L 15.8 -9.6 C 18.6 -9.6 20.6 -7.9 21.0 -4.8 L 21.0 4.8 C 20.6 7.9 18.6 9.6 15.8 9.6 L 9.4 9.6 C 7.2 9.6 5.8 9.1 5.8 7.8 Z"
          fill="url(#advait-truck-cab-grad)"
          stroke="#1e3a8a"
          strokeWidth="1.15"
        />

        {/* Panoramic windshield glass */}
        <path
          d="M 13.2 -7.4 L 16.9 -6.8 C 17.8 -6.5 18.3 -4.9 18.4 -3.2 L 18.4 3.2 C 18.3 4.9 17.8 6.5 16.9 6.8 L 13.2 7.4 Z"
          fill="url(#advait-car-glass-grad)"
        />
        <line x1="15.0" y1="-5.2" x2="16.9" y2="-3.6" stroke="#ffffff" strokeWidth="0.9" strokeLinecap="round" opacity="0.45" />

        {/* Cab roof deflector hatch */}
        <rect x="7.4" y="-6.2" width="4.8" height="12.4" rx="1.6" fill="#3b82f6" stroke="#1e3a8a" strokeWidth="0.65" />

        {/* Headlights & Rear Taillights */}
        <path d="M 19.4 -7.5 C 20.3 -6.7 20.7 -5.5 20.7 -4.2" fill="none" stroke="#fff7c2" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M 19.4 7.5 C 20.3 6.7 20.7 5.5 20.7 4.2" fill="none" stroke="#fff7c2" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M -24.1 -7.8 L -24.1 -4.6 M -24.1 4.6 L -24.1 7.8" fill="none" stroke="#ef4444" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </g>
  </g>
));

/**
 * Realistic top-down Motorcycle/Bike oriented along +X,
 * entering from the right edge along the North Expressway and exiting left offscreen.
 */
const RealisticBike = React.forwardRef(({ initialTransform, scale = 0.96 }, ref) => (
  <g ref={ref} transform={initialTransform}>
    <g transform={`scale(${scale})`}>
      <VehicleGpsHalo cx={0} radius={24} />

      <polygon points="12,-3.4 42,-9.5 42,9.5 12,3.4" fill="url(#advait-headlight-beam)" />

      <g filter="url(#advait-bike-shadow)">
        {/* Exposed front and rear rubber tires */}
        <rect x="-15.8" y="-1.9" width="6.4" height="3.8" rx="1.6" fill="#0d1822" />
        <rect x="9.6" y="-1.7" width="6.2" height="3.4" rx="1.5" fill="#0d1822" />

        {/* Front wheel mudguard fender */}
        <path
          d="M 8.6 -2.2 L 13.4 -1.8 C 14.3 -1.6 14.3 1.6 13.4 1.8 L 8.6 2.2 Z"
          fill="#ffffff"
          stroke="#182e44"
          strokeWidth="0.7"
        />

        {/* Side chrome exhaust muffler */}
        <path d="M -12.8 2.8 L -3.5 2.6 L -1.2 1.6" fill="none" stroke="#9ab0c0" strokeWidth="1.7" strokeLinecap="round" />
        <rect x="-13.6" y="2.0" width="6.2" height="1.7" rx="0.8" fill="#cbd8e2" stroke="#243f58" strokeWidth="0.55" />

        {/* Wide sculpted handlebars, grips, levers & side mirrors */}
        <path d="M 6.0 -7.6 L 7.4 -2.2 L 7.4 2.2 L 6.0 7.6" fill="none" stroke="#d5e2eb" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="5.7" y1="-8.1" x2="6.3" y2="-5.1" stroke="#0d1822" strokeWidth="2.1" strokeLinecap="round" />
        <line x1="5.7" y1="5.1" x2="6.3" y2="8.1" stroke="#0d1822" strokeWidth="2.1" strokeLinecap="round" />
        <line x1="6.8" y1="-6.6" x2="8.4" y2="-4.6" stroke="#9fb3c2" strokeWidth="0.75" strokeLinecap="round" />
        <line x1="6.8" y1="6.6" x2="8.4" y2="4.6" stroke="#9fb3c2" strokeWidth="0.75" strokeLinecap="round" />
        <path d="M 7.1 -6.2 L 9.0 -8.4 L 10.6 -7.7 L 8.8 -5.7 Z" fill="#1b344d" stroke="#0f1f2e" strokeWidth="0.6" />
        <path d="M 7.1 6.2 L 9.0 8.4 L 10.6 7.7 L 8.8 5.7 Z" fill="#1b344d" stroke="#0f1f2e" strokeWidth="0.6" />

        {/* Aerodynamic sport cowl & tinted windscreen */}
        <path
          d="M 5.4 -3.1 C 7.6 -3.1 10.8 -2.3 12.2 -1.2 L 12.2 1.2 C 10.8 2.3 7.6 3.1 5.4 3.1 Z"
          fill="url(#advait-bike-body-grad)"
          stroke="#0f2336"
          strokeWidth="0.85"
        />
        <path d="M 6.2 -1.9 L 9.8 -1.4 C 10.4 -1.0 10.4 1.0 9.8 1.4 L 6.2 1.9 Z" fill="url(#advait-car-glass-grad)" />

        {/* Sculpted teardrop fuel tank & filler cap */}
        <path
          d="M -0.4 -2.8 C 1.2 -4.3 4.8 -4.2 6.4 -2.6 L 6.4 2.6 C 4.8 4.2 1.2 4.3 -0.4 2.8 Z"
          fill="url(#advait-bike-body-grad)"
          stroke="#0f2336"
          strokeWidth="0.9"
        />
        <path d="M 0.6 0 L 5.2 0" stroke="#7dd3fc" strokeWidth="0.85" strokeLinecap="round" opacity="0.8" />
        <circle cx="3.2" cy="0" r="1.05" fill="#d9e6ef" stroke="#18324a" strokeWidth="0.45" />

        {/* Contoured rider/pillion saddle & rear tail cowl */}
        <path
          d="M -13.0 -1.4 L -9.6 -2.6 L 0.2 -2.6 C 0.8 -1.2 0.8 1.2 0.2 2.6 L -9.6 2.6 L -13.0 1.4 Z"
          fill="#16222f"
          stroke="#0c151e"
          strokeWidth="0.8"
        />
        <line x1="-5.2" y1="-2.2" x2="-5.2" y2="2.2" stroke="#2c4359" strokeWidth="0.7" />
        <path d="M -13.4 -1.5 L -10.2 -2.2 L -10.2 2.2 L -13.4 1.5 Z" fill="#23496d" stroke="#0f2336" strokeWidth="0.7" />

        {/* LED headlight & rear taillight */}
        <line x1="12.1" y1="-1.1" x2="12.1" y2="1.1" stroke="#fff7c2" strokeWidth="1.9" strokeLinecap="round" />
        <line x1="-13.5" y1="-1.2" x2="-13.5" y2="1.2" stroke="#ef4444" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </g>
  </g>
));

function positionVehicleAlongPath(routeEl, vehicleEl, progress, opacity = 1) {
  const totalLen = routeEl.getTotalLength();
  if (!totalLen) return;
  const dist = Math.max(0, Math.min(1, progress)) * totalLen;
  const aheadDist = Math.min(totalLen, dist + 2.5);
  const behindDist = Math.max(0, dist - 2.5);

  const pt = routeEl.getPointAtLength(dist);
  const ptA = routeEl.getPointAtLength(behindDist);
  const ptB = routeEl.getPointAtLength(aheadDist);
  const angle = (Math.atan2(ptB.y - ptA.y, ptB.x - ptA.x) * 180) / Math.PI;

  vehicleEl.setAttribute('transform', `translate(${pt.x.toFixed(2)} ${pt.y.toFixed(2)}) rotate(${angle.toFixed(2)})`);
  vehicleEl.style.opacity = `${opacity}`;
}

// Phase-locked 2:1 / 1:1 harmonic cycle periods keep minimum vehicle separation > 210 SVG units across all intersections.
const TRACK_SCHEDULES = {
  desktop: {
    car: { cycleMs: 24000, offsetMs: 10000 },
    truck: { cycleMs: 12000, offsetMs: 7000 },
    bike: { cycleMs: 24000, offsetMs: 7000 },
  },
  mobile: {
    car: { cycleMs: 18000, offsetMs: 12800 },
    truck: { cycleMs: 9000, offsetMs: 2600 },
    bike: { cycleMs: 9000, offsetMs: 2800 },
  },
};

/**
 * Zero-rerender animation driver continuously moving all fleet vehicles smoothly
 * along their offscreen-to-offscreen map corridors.
 */
function useLiveRouteDriver({ isMobile, routeRef, carRef, truckRouteRef, truckRef, bikeRouteRef, bikeRef }) {
  useEffect(() => {
    const schedule = isMobile ? TRACK_SCHEDULES.mobile : TRACK_SCHEDULES.desktop;
    const tracks = [
      { route: routeRef.current, vehicle: carRef.current, ...schedule.car },
      { route: truckRouteRef.current, vehicle: truckRef.current, ...schedule.truck },
      { route: bikeRouteRef.current, vehicle: bikeRef.current, ...schedule.bike },
    ].filter((track) => track.route && track.vehicle);

    if (tracks.length === 0) return undefined;

    const startTime = performance.now();

    const stepVehicles = (elapsedMs) => {
      for (const { route, vehicle, cycleMs, offsetMs } of tracks) {
        const progress = ((elapsedMs + offsetMs) % cycleMs) / cycleMs;
        positionVehicleAlongPath(route, vehicle, progress, 1);
      }
    };

    stepVehicles(0);
    let rafId = 0;

    const tick = (now) => {
      stepVehicles(now - startTime);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isMobile, routeRef, carRef, truckRouteRef, truckRef, bikeRouteRef, bikeRef]);
}

/* Desktop Car Route: Enters seamlessly from top-left offscreen -> crosses river bridge & roundabout -> exits right offscreen edge */
const DESKTOP_ROUTE_D =
  'M 131.12 -80 ' +
  'L 269.43 316.56 ' +
  'C 278.94 342.62 301.95 367.17 327.37 377.92 ' +
  'C 442.5 426.6 575 458 715 458 ' +
  'C 885 458 960 350 1055 350 ' +
  'A 32 32 0 0 0 1077.23 341.02 ' +
  'L 1239.08 184.72 ' +
  'C 1260.66 163.88 1285 160 1310 162 ' +
  'L 1740 192.2';

/* Desktop Truck Route: Enters smoothly from left side -> turns south onto wide arterial -> exits below bottom border */
const DESKTOP_TRUCK_ROUTE_D =
  'M -290 115.93 ' +
  'L 264 351.09 ' +
  'Q 285 360 291.52 380 ' +
  'L 385.69 650';

/* Desktop Bike Route: Enters smoothly from right side along North Expressway -> exits left offscreen edge */
const DESKTOP_BIKE_ROUTE_D =
  'M 1760 64 ' +
  'C 1230 64 1050 54 820 54 ' +
  'C 540 56 260 96 -320 68';

/* Mobile Car Route: Enters smoothly from top-left offscreen -> sweeps around roundabout/bridge -> exits right offscreen edge */
const MOBILE_ROUTE_D =
  'M 68 -115 ' +
  'L 68 495 ' +
  'L 78.25 518.07 ' +
  'C 84.1 531.23 97.6 540 112 540 ' +
  'L 248 542 ' +
  'A 22 22 0 0 0 260.93 537.8 ' +
  'L 560 324.28';

/* Mobile Truck Route: Enters from left side (x=-110) -> turns south down arterial road -> exits below bottom edge */
const MOBILE_TRUCK_ROUTE_D =
  'M -110 538.1 ' +
  'L 62 539.5 ' +
  'Q 81 540 84 560 ' +
  'L 112 760';

/* Mobile Bike Route: Enters smoothly from right side along North Expressway -> exits left offscreen edge */
const MOBILE_BIKE_ROUTE_D =
  'M 580 56 ' +
  'C 280 66 120 82 -120 74';

const TrackingMapHero = () => {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches
  );

  const routeRef = useRef(null);
  const carRef = useRef(null);
  const truckRouteRef = useRef(null);
  const truckRef = useRef(null);
  const bikeRouteRef = useRef(null);
  const bikeRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(max-width: 640px)');
    const onChange = (event) => setIsMobile(event.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useLiveRouteDriver({ isMobile, routeRef, carRef, truckRouteRef, truckRef, bikeRouteRef, bikeRef });

  if (isMobile) {
    const mobileRiverD =
      'M 344 -140 C 338 -95 335 -70 332 -50 C 312 65 292 185 305 295 C 316 395 288 490 280 665 L 274 760 L 328 760 L 334 665 C 344 490 370 395 358 295 C 345 185 364 65 385 -50 C 388 -70 392 -95 397 -140 Z';

    return (
      <div className="tracking-hero__map" aria-hidden="true">
        <svg viewBox="-80 -80 590 790" preserveAspectRatio="xMidYMid slice" className="h-full w-full block">
          <MapSvgDefs />
          <rect x="-150" y="-150" width="760" height="940" fill="#eef1f0" />

          {/* Road-sealed parks rendered strictly beneath road casings & river channel */}
          <g fill="#d2ebd7">
            {MOBILE_PARKS.map((d, i) => <path key={`mp-${i}`} d={d} />)}
          </g>

          <VectorTrees trees={MOBILE_TREES} />

          {/* Architectural 2.5D white vector buildings strictly clear of streets, parks & water */}
          <VectorBuildings buildings={MOBILE_BUILDINGS} prefix="m" />

          {/* Winding eastern river channel */}
          <path d={mobileRiverD} fill="url(#advait-map-water)" stroke="#98c7d1" strokeWidth="2" />

          {/* Slightly darkened street network with crisp casings */}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 262 -120 L 256 222 L 266 434 L 248 498" stroke="#b6c4cf" strokeWidth="13" />
            <path d="M -120 152 L 259 146 M -120 224 L 256 222 M -120 298 L 260 292 M -120 372 L 263 366 M -120 442 L 266 434" stroke="#b6c4cf" strokeWidth="13" />
            <path d="M 145.74 74.7 L 157 760 M 228 -120 L 232 498 M 248 542 L 248 760 M 396 -120 L 375 760 M 476 -120 L 456 760 M 548 -120 L 528 760" stroke="#b6c4cf" strokeWidth="13" />
            <path d="M -120 -35 L 580 -35 M -120 665 L 580 665 M 386 150 L 580 165 M 380 290 L 580 305 M 375 480 L 580 495 M 375 585 L 580 600" stroke="#b6c4cf" strokeWidth="13" />

            <path d="M -120 74 C 120 82 280 66 580 56" stroke="#a6b6c4" strokeWidth="20" />

            <path d="M -120 538 L 112 540 M 78 518 L 112 760" stroke="#aebcc8" strokeWidth="22" />
            <path d="M 68 -120 L 68 495 C 76 518 94 540 112 540 L 248 542" stroke="#a6b6c4" strokeWidth="25" />
            <circle cx="248" cy="520" r="22" stroke="#a6b6c4" strokeWidth="24" />
            <path d="M 260.93 537.8 L 580 310" stroke="#a6b6c4" strokeWidth="25" />

            {/* Soft dark-gray roadway surfaces */}
            <path d="M 262 -120 L 256 222 L 266 434 L 248 498" stroke="#cfd8e0" strokeWidth="9.5" />
            <path d="M -120 152 L 259 146 M -120 224 L 256 222 M -120 298 L 260 292 M -120 372 L 263 366 M -120 442 L 266 434" stroke="#cfd8e0" strokeWidth="9" />
            <path d="M 145.74 74.7 L 157 760 M 228 -120 L 232 498 M 248 542 L 248 760 M 396 -120 L 375 760 M 476 -120 L 456 760 M 548 -120 L 528 760" stroke="#cfd8e0" strokeWidth="9.5" />
            <path d="M -120 -35 L 580 -35 M -120 665 L 580 665 M 386 150 L 580 165 M 380 290 L 580 305 M 375 480 L 580 495 M 375 585 L 580 600" stroke="#cfd8e0" strokeWidth="9" />

            <path d="M -120 74 C 120 82 280 66 580 56" stroke="#cfd8e0" strokeWidth="14" />

            <path d="M -120 538 L 112 540 M 78 518 L 112 760" stroke="#cfd8e0" strokeWidth="17" />
            <path d="M 68 -120 L 68 495 C 76 518 94 540 112 540 L 248 542" stroke="#cfd8e0" strokeWidth="19" />
            <circle cx="248" cy="520" r="22" stroke="#cfd8e0" strokeWidth="18" />
            <path d="M 260.93 537.8 L 580 310" stroke="#cfd8e0" strokeWidth="19" />
          </g>

          <circle cx="248" cy="520" r="10.5" fill="#d2ebd7" stroke="#b3d9bd" strokeWidth="1.5" />

          {/* Clean Concrete River Bridges spanning both riverbanks */}
          <AerialRiverBridge
            p1={{ x: 286.6, y: 519.0 }}
            p2={{ x: 353.0, y: 470.8 }}
            roadWidth={18.8}
            riverD={mobileRiverD}
            clipId="advait-mobile-bridge-water-clip"
          />

          {/* Continuous edge-to-edge road centerline dashes */}
          <g fill="none" stroke="#f1f5f9" strokeWidth="1.35" strokeDasharray="6 7">
            <path d="M -120 74 C 120 82 280 66 580 56" opacity="0.82" />
            <path d="M 68 -115 L 68 495 L 78.25 518.07 C 84.1 531.23 97.6 540 112 540 L 248 542" />
            <circle cx="248" cy="520" r="22" strokeDasharray="5 6" />
            <path d="M 260.93 537.8 L 286.6 519.0 M 353.0 470.8 L 575 313.5" />
            <path d="M -115 538 L 62 539.5 Q 81 540 84 560 L 112 755" />
          </g>

          {/* Clean route paths (zero persistent blue trail behind passed vehicles) */}
          <path ref={routeRef} d={MOBILE_ROUTE_D} fill="none" stroke="none" />
          <path ref={truckRouteRef} d={MOBILE_TRUCK_ROUTE_D} fill="none" stroke="none" />
          <path ref={bikeRouteRef} d={MOBILE_BIKE_ROUTE_D} fill="none" stroke="none" />

          <RealisticTruck ref={truckRef} initialTransform="translate(7.64 539.06) rotate(0.47)" scale={0.76} />
          <RealisticVehicle ref={carRef} initialTransform="translate(279.07 524.85) rotate(-35.52)" scale={0.90} />
          <RealisticBike ref={bikeRef} initialTransform="translate(362.27 64.87) rotate(177.4)" scale={0.86} />
        </svg>
      </div>
    );
  }

  const desktopRiverD =
    'M 1245 -150 C 1226 -100 1216 -75 1207 -50 C 1152 70 1104 158 1108 246 C 1112 326 1155 425 1141 610 L 1134 710 L 1216 710 L 1223 610 C 1236 425 1192 326 1186 246 C 1180 158 1228 70 1284 -50 C 1294 -75 1306 -100 1326 -150 Z';

  return (
    <div className="tracking-hero__map" aria-hidden="true">
      <svg viewBox="-230 -118 1900 740" preserveAspectRatio="xMidYMid slice" className="h-full w-full block">
        <MapSvgDefs />

        <rect x="-340" y="-160" width="2140" height="880" fill="#eef1f0" />

        {/* Subtle district land-use zones */}
        <path d="M 320 90 L 980 78 L 1015 410 L 330 390 Z" fill="#eaeff0" opacity="0.7" />
        <path d="M 1220 100 L 1760 120 L 1760 710 L 1220 710 Z" fill="#f1f3f1" opacity="0.65" />

        {/* Road-sealed parks strictly beneath road casings & water */}
        <g fill="#d2ebd7">
          {DESKTOP_PARKS.map((d, i) => <path key={`dp-${i}`} d={d} />)}
        </g>

        <path
          d="M 142 178 C 162 174 182 186 177 204 C 172 220 144 221 134 208 C 127 196 131 182 142 178 Z"
          fill="url(#advait-park-pond)"
          stroke="#9ecad4"
          strokeWidth="1.2"
        />

        <VectorTrees trees={DESKTOP_TREES} />

        {/* Architectural 2.5D white-layout buildings strictly clear of streets, parks & river */}
        <VectorBuildings buildings={DESKTOP_BUILDINGS} prefix="d" />

        {/* Meandering Natural Eastern River Channel */}
        <path d={desktopRiverD} fill="url(#advait-map-water)" stroke="#96c6d0" strokeWidth="2" />

        {/* Complete Multi-Tier Slightly Darkened Urban Street Network */}
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* Tier 3: Fine vertical & eastbank streets (casings) */}
          <path d="M -135 -150 L -75 710 M 96.3 -150 L 111.36 84.91 M 138.13 297.64 L 181.5 710 M 410.3 -150 L 473.4 710 M 585.3 -150 L 628.4 710 M 762.0 -150 L 800.8 710 M 1565 -150 L 1615 710" stroke="#b6c4cf" strokeWidth="11" />
          <path d="M 230.81 206 L 955.83 194 M 276.16 336 L 963.74 330 M 1262.29 355 L 1760 406.5 M 1282 518 L 1760 560" stroke="#b6c4cf" strokeWidth="11" />

          {/* Tier 2: Connected collector avenues (casings) */}
          <path d="M -320 -52 L 1760 -36 M -320 622 L 1760 618" stroke="#aebcc8" strokeWidth="13" />
          <path d="M -320 259.0 L 297.8 398 M -320 427.0 L 330.6 492 M -225 -150 L -170 710 M -45 -150 L 20 710 M 33.3 -150 L 128.1 710" stroke="#aebcc8" strokeWidth="15" />
          <path d="M 313.6 -150 L 386.9 710 M 496.8 -150 L 549.9 710 M 674.4 -150 L 710.4 710 M 848.3 -150 L 891.4 710 M 937.6 -150 L 985.1 710" stroke="#aebcc8" strokeWidth="13" />
          <path d="M 208.49 142 L 951.87 126 M 253.84 272 L 1023 318 M 345 510 L 1096 500" stroke="#aebcc8" strokeWidth="13" />
          <path d="M 1032 295 L 951.87 126 M 1074 344 L 1121.7 710" stroke="#aebcc8" strokeWidth="14" />

          {/* Eastbank Riverfront Collector + avenues (casings) */}
          <path d="M 1299.4 -150 L 1260 165 L 1252 265 L 1268 405 L 1301.8 710" stroke="#aebcc8" strokeWidth="16" />
          <path d="M 1305.4 -150 L 1367.2 710 M 1384.6 -150 L 1432.1 710 M 1475 -150 L 1525 710 M 1655 -150 L 1705 710" stroke="#aebcc8" strokeWidth="13" />
          <path d="M 1252 265 L 1760 305.6 M 1272 444 L 1760 494.6" stroke="#aebcc8" strokeWidth="14" />

          {/* North Expressway casing (kept level/clearly below header across wide viewports) */}
          <path d="M -320 68 C 260 96 540 56 820 54 C 1050 54 1230 64 1760 64" stroke="#a6b6c4" strokeWidth="25" />

          {/* Primary Arterial Highway & Route Corridor casings */}
          <path d="M 106.7 -150 L 406.6 710" stroke="#a6b6c4" strokeWidth="31" />
          <path d="M -320 103.2 L 285 360" stroke="#a6b6c4" strokeWidth="27" />
          <path
            d="M 269.86 316.56 C 278.94 342.62 301.95 367.17 327.37 377.92 C 442.5 426.6 575 458 715 458 C 885 458 960 350 1055 350"
            stroke="#a6b6c4"
            strokeWidth="31"
          />
          <circle cx="1055" cy="318" r="32" stroke="#a6b6c4" strokeWidth="29" />
          <path d="M 1077.23 341.02 L 1239.08 184.72 C 1260.66 163.88 1285 160 1310 162 L 1760 193.6" stroke="#a6b6c4" strokeWidth="30" />

          {/* Fine street fills */}
          <path d="M -135 -150 L -75 710 M 96.3 -150 L 111.36 84.91 M 138.13 297.64 L 181.5 710 M 410.3 -150 L 473.4 710 M 585.3 -150 L 628.4 710 M 762.0 -150 L 800.8 710 M 1565 -150 L 1615 710" stroke="#cfd8e0" strokeWidth="7.5" />
          <path d="M 230.81 206 L 955.83 194 M 276.16 336 L 963.74 330 M 1262.29 355 L 1760 406.5 M 1282 518 L 1760 560" stroke="#cfd8e0" strokeWidth="7.5" />

          {/* Secondary collector fills */}
          <path d="M -320 -52 L 1760 -36 M -320 622 L 1760 618" stroke="#cfd8e0" strokeWidth="9.5" />
          <path d="M -320 259.0 L 297.8 398 M -320 427.0 L 330.6 492 M -225 -150 L -170 710 M -45 -150 L 20 710 M 33.3 -150 L 128.1 710" stroke="#cfd8e0" strokeWidth="10.5" />
          <path d="M 313.6 -150 L 386.9 710 M 496.8 -150 L 549.9 710 M 674.4 -150 L 710.4 710 M 848.3 -150 L 891.4 710 M 937.6 -150 L 985.1 710" stroke="#cfd8e0" strokeWidth="9.5" />
          <path d="M 208.49 142 L 951.87 126 M 253.84 272 L 1023 318 M 345 510 L 1096 500" stroke="#cfd8e0" strokeWidth="9.5" />
          <path d="M 1032 295 L 951.87 126 M 1074 344 L 1121.7 710" stroke="#cfd8e0" strokeWidth="10" />

          {/* Eastbank collector fills */}
          <path d="M 1299.4 -150 L 1260 165 L 1252 265 L 1268 405 L 1301.8 710" stroke="#cfd8e0" strokeWidth="11.5" />
          <path d="M 1305.4 -150 L 1367.2 710 M 1384.6 -150 L 1432.1 710 M 1475 -150 L 1525 710 M 1655 -150 L 1705 710" stroke="#cfd8e0" strokeWidth="9.5" />
          <path d="M 1252 265 L 1760 305.6 M 1272 444 L 1760 494.6" stroke="#cfd8e0" strokeWidth="10" />

          {/* North Expressway fill */}
          <path d="M -320 68 C 260 96 540 56 820 54 C 1050 54 1230 64 1760 64" stroke="#cfd8e0" strokeWidth="18" />

          {/* Primary arterial fills */}
          <path d="M 106.7 -150 L 406.6 710" stroke="#cfd8e0" strokeWidth="23" />
          <path d="M -320 103.2 L 285 360" stroke="#cfd8e0" strokeWidth="20" />
          <path
            d="M 269.86 316.56 C 278.94 342.62 301.95 367.17 327.37 377.92 C 442.5 426.6 575 458 715 458 C 885 458 960 350 1055 350"
            stroke="#cfd8e0"
            strokeWidth="23"
          />
          <circle cx="1055" cy="318" r="32" stroke="#cfd8e0" strokeWidth="22" />
          <path d="M 1077.23 341.02 L 1239.08 184.72 C 1260.66 163.88 1285 160 1310 162 L 1760 193.6" stroke="#cfd8e0" strokeWidth="22.5" />
        </g>

        <path
          d="M -320 68 C 260 96 540 56 820 54 C 1050 54 1230 64 1760 64"
          fill="none"
          stroke="#f1f5f9"
          strokeWidth="1.4"
          strokeDasharray="7 8"
          opacity="0.92"
        />

        {/* Roundabout green center island */}
        <circle cx="1055" cy="318" r="19.5" fill="#d2ebd7" stroke="#b3d8bc" strokeWidth="1.8" />
        <circle cx="1055" cy="318" r="10" fill="#b7ddc2" opacity="0.75" />
        <circle cx="1055" cy="318" r="32" fill="none" stroke="#f1f5f9" strokeWidth="1.3" strokeDasharray="5 6" />

        {/* Flush Concrete River Bridge spanning both riverbanks seamlessly */}
        <AerialRiverBridge
          p1={{ x: 1106.0, y: 313.2 }}
          p2={{ x: 1195.9, y: 226.45 }}
          roadWidth={22.2}
          riverD={desktopRiverD}
          clipId="advait-desktop-bridge-water-clip"
        />

        {/* Continuous edge-to-edge road centerline dashes matching across every junction and bridge */}
        <g fill="none" stroke="#f1f5f9" strokeWidth="1.45" strokeDasharray="7 8" opacity="0.94">
          <path d="M 106.7 -150 L 269.43 316.56 C 278.94 342.62 301.95 367.17 327.37 377.92 C 442.5 426.6 575 458 715 458 C 885 458 960 350 1055 350" />
          <path d="M 1077.23 341.02 L 1106.0 313.2" />
          <path d="M 1195.9 226.45 L 1239.08 184.72 C 1260.66 163.88 1285 160 1310 162 L 1755 193.2" />
          <path d="M 294 388 L 403 699" />
          <path d="M -315 105.3 L 264 351.09 Q 285 360 291.52 380" />
        </g>

        {/* Crosswalk markings */}
        <g stroke="#f1f5f9" strokeWidth="1.6" opacity="0.92">
          <path d="M 264 325 L 276 321 M 266 330 L 278 326 M 268 335 L 280 331" />
          <path d="M 1018 355 L 1024 368 M 1024 352 L 1030 365" />
        </g>

        {/* Clean vehicle paths (continuous top-left to right for car; left to bottom for truck; right to left for bike) */}
        <path ref={routeRef} d={DESKTOP_ROUTE_D} fill="none" stroke="none" />
        <path ref={truckRouteRef} d={DESKTOP_TRUCK_ROUTE_D} fill="none" stroke="none" />
        <path ref={bikeRouteRef} d={DESKTOP_BIKE_ROUTE_D} fill="none" stroke="none" />

        {/* Live Fleet Cargo Truck, Car & Motorbike */}
        <RealisticTruck ref={truckRef} initialTransform="translate(208.86 327.68) rotate(23.0)" scale={0.86} />
        <RealisticVehicle ref={carRef} initialTransform="translate(652.96 455.96) rotate(6.3)" scale={0.96} />
        <RealisticBike ref={bikeRef} initialTransform="translate(1153.16 58.56) rotate(-179.5)" scale={0.96} />
      </svg>
    </div>
  );
};

export default TrackingMapHero;
