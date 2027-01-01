interface IconProps {
  size?: number
}

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none' as const,
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
})

export const IconHome = ({ size = 24 }: IconProps) => (
  <svg {...base(size)}>
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5.5 9.5V20h13V9.5" />
    <path d="M9.5 20v-5.5h5V20" />
  </svg>
)

export const IconPencil = ({ size = 24 }: IconProps) => (
  <svg {...base(size)}>
    <path d="M4 20h4l10-10a2.8 2.8 0 0 0-4-4L4 16v4Z" />
    <path d="M13.5 6.5 17.5 10.5" />
  </svg>
)

export const IconChart = ({ size = 24 }: IconProps) => (
  <svg {...base(size)}>
    <path d="M4 19V5" />
    <path d="M4 19h16" />
    <path d="m7.5 15 3.5-4.5 3 2.5L20 7" />
  </svg>
)

export const IconGear = ({ size = 24 }: IconProps) => (
  <svg {...base(size)}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6" />
  </svg>
)

export const IconChevronLeft = ({ size = 22 }: IconProps) => (
  <svg {...base(size)}>
    <path d="m14.5 5-6 7 6 7" />
  </svg>
)

export const IconChevronRight = ({ size = 22 }: IconProps) => (
  <svg {...base(size)}>
    <path d="m9.5 5 6 7-6 7" />
  </svg>
)

export const IconScale = ({ size = 20 }: IconProps) => (
  <svg {...base(size)}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
    <path d="M8.5 9.5a4 4 0 0 1 7 0" />
    <path d="M12 9.8 10.4 13" />
  </svg>
)

export const IconMoon = ({ size = 20 }: IconProps) => (
  <svg {...base(size)}>
    <path d="M20 14.2A8.2 8.2 0 0 1 9.8 4 8.2 8.2 0 1 0 20 14.2Z" />
  </svg>
)

export const IconDownload = ({ size = 20 }: IconProps) => (
  <svg {...base(size)}>
    <path d="M12 4v10" />
    <path d="m8 10.5 4 4 4-4" />
    <path d="M4.5 18.5h15" />
  </svg>
)

export const IconUpload = ({ size = 20 }: IconProps) => (
  <svg {...base(size)}>
    <path d="M12 15V5" />
    <path d="m8 8.5 4-4 4 4" />
    <path d="M4.5 18.5h15" />
  </svg>
)

export const IconTrash = ({ size = 20 }: IconProps) => (
  <svg {...base(size)}>
    <path d="M4.5 6.5h15" />
    <path d="M9.5 6.5V4.8h5V6.5" />
    <path d="M6.5 6.5 7.4 20h9.2l.9-13.5" />
  </svg>
)

export const IconAlert = ({ size = 18 }: IconProps) => (
  <svg {...base(size)}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5v5" />
    <path d="M12 16h.01" />
  </svg>
)

export const IconCheck = ({ size = 18 }: IconProps) => (
  <svg {...base(size)}>
    <path d="m5 12.5 4.5 4.5L19 7" />
  </svg>
)
