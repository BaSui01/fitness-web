export function InkLandscapeBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Subtle Xuan paper fiber overlay */}
      <div className="paper-grain absolute inset-0 opacity-90" />

      {/* Top misty distant ink peaks */}
      <svg
        viewBox="0 0 1440 240"
        preserveAspectRatio="none"
        className="absolute inset-x-0 top-0 h-36 w-full sm:h-48"
      >
        <defs>
          <linearGradient id="inkPeakFar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2B547E" stopOpacity="0.09" />
            <stop offset="100%" stopColor="#F4EFE6" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="inkPeakMid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2A6355" stopOpacity="0.075" />
            <stop offset="100%" stopColor="#F4EFE6" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M0,0 L1440,0 L1440,126 C1330,86 1220,148 1090,118 C955,88 860,162 720,132 C580,104 490,62 355,108 C225,152 120,92 0,130 Z"
          fill="url(#inkPeakFar)"
        />
        <path
          d="M0,0 L1440,0 L1440,86 C1300,115 1175,64 1030,96 C890,126 785,68 650,94 C510,120 390,144 250,102 C145,70 65,108 0,90 Z"
          fill="url(#inkPeakMid)"
        />
      </svg>

      {/* Bottom layered Dai-Mo distant mountains silhouette */}
      <svg
        viewBox="0 0 1440 280"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-44 w-full sm:h-56"
      >
        <defs>
          <linearGradient id="mountainFar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2B547E" stopOpacity="0.115" />
            <stop offset="100%" stopColor="#2B547E" stopOpacity="0.025" />
          </linearGradient>
          <linearGradient id="mountainMid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2A6355" stopOpacity="0.11" />
            <stop offset="100%" stopColor="#2A6355" stopOpacity="0.025" />
          </linearGradient>
          <linearGradient id="mountainNear" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#26231F" stopOpacity="0.09" />
            <stop offset="100%" stopColor="#26231F" stopOpacity="0.015" />
          </linearGradient>
        </defs>

        {/* Distant peak layer */}
        <path
          d="M0,190 C120,148 215,92 350,118 C475,142 560,72 705,104 C850,136 965,58 1125,98 C1265,134 1350,92 1440,122 L1440,280 L0,280 Z"
          fill="url(#mountainFar)"
        />
        {/* Mid-ground ridge layer */}
        <path
          d="M0,215 C140,162 275,198 420,152 C565,106 675,176 820,142 C960,110 1095,186 1255,140 C1340,116 1395,138 1440,152 L1440,280 L0,280 Z"
          fill="url(#mountainMid)"
        />
        {/* Foreground gentle ink hill */}
        <path
          d="M0,238 C190,196 340,248 530,212 C725,175 885,232 1085,198 C1245,170 1350,210 1440,196 L1440,280 L0,280 Z"
          fill="url(#mountainNear)"
        />
      </svg>
    </div>
  );
}
