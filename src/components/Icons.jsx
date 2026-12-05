// Lucide-style 2px stroke icons, copied from the design screens.
const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

export const GiftIcon = ({ size = 24, color = '#FFFFFF' }) => (
  <svg width={size} height={size} stroke={color} {...base}>
    <rect x="3" y="8" width="18" height="4" rx="1" />
    <path d="M12 8v13" />
    <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
    <path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5" />
  </svg>
)

export const ArrowRightIcon = ({ size = 20, color = '#1D1B18' }) => (
  <svg width={size} height={size} stroke={color} {...base}>
    <path d="M5 12h14" />
    <path d="m13 6 6 6-6 6" />
  </svg>
)

export const LogInIcon = ({ size = 20, color = '#1D1B18' }) => (
  <svg width={size} height={size} stroke={color} {...base}>
    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
    <path d="m10 17 5-5-5-5" />
    <path d="M15 12H3" />
  </svg>
)

export const PlusIcon = ({ size = 20, color = '#1D1B18' }) => (
  <svg width={size} height={size} stroke={color} {...base}>
    <path d="M12 5v14" />
    <path d="M5 12h14" />
  </svg>
)

export const UsersIcon = ({ size = 24 }) => (
  <svg width={size} height={size} stroke="currentColor" {...base}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
)

export const ListIcon = ({ size = 24 }) => (
  <svg width={size} height={size} stroke="currentColor" {...base}>
    <path d="M8 6h13" />
    <path d="M8 12h13" />
    <path d="M8 18h13" />
    <path d="M3 6h.01" />
    <path d="M3 12h.01" />
    <path d="M3 18h.01" />
  </svg>
)

export const UserIcon = ({ size = 24 }) => (
  <svg width={size} height={size} stroke="currentColor" {...base}>
    <circle cx="12" cy="8" r="4" />
    <path d="M20 21a8 8 0 0 0-16 0" />
  </svg>
)

export const ChevronLeftIcon = ({ size = 22, color = '#1D1B18' }) => (
  <svg width={size} height={size} stroke={color} {...base}>
    <path d="m15 18-6-6 6-6" />
  </svg>
)

// Google "G" mark (official colors) for the fallback button.
export const GoogleGIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
)

export const CheckIcon = ({ size = 18, color = '#1F5136' }) => (
  <svg width={size} height={size} stroke={color} {...base} strokeWidth={2.4}>
    <path d="M20 6 9 17l-5-5" />
  </svg>
)

export const ShareIcon = ({ size = 18, color = '#1D1B18' }) => (
  <svg width={size} height={size} stroke={color} {...base}>
    <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
    <path d="m16 6-4-4-4 4" />
    <path d="M12 2v13" />
  </svg>
)

export const ShuffleIcon = ({ size = 20, color = '#FFFFFF' }) => (
  <svg width={size} height={size} stroke={color} {...base}>
    <path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22" />
    <path d="m18 2 4 4-4 4" />
    <path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2" />
    <path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8" />
    <path d="m18 14 4 4-4 4" />
  </svg>
)

// Reveal.html: "Tap to unwrap" hint, "Hide again", "only you can see this"
export const ShoppingBagIcon = ({ size = 20, color = '#1D1B18' }) => (
  <svg width={size} height={size} stroke={color} {...base}>
    <path d="M9 11V6a3 3 0 0 1 6 0v5" />
    <path d="M6 11h12l-1 10H7z" />
  </svg>
)

export const EyeOffIcon = ({ size = 18, color = '#1D1B18' }) => (
  <svg width={size} height={size} stroke={color} {...base}>
    <path d="M9.9 4.2A10.4 10.4 0 0 1 12 4c7 0 10 8 10 8a13.2 13.2 0 0 1-1.7 2.7" />
    <path d="M6.6 6.6A13.5 13.5 0 0 0 2 12s3 8 10 8a9.7 9.7 0 0 0 5.4-1.6" />
    <path d="m2 2 20 20" />
  </svg>
)

export const LockIcon = ({ size = 16, color = '#CFE0D5' }) => (
  <svg width={size} height={size} stroke={color} {...base}>
    <rect x="4" y="11" width="16" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
)

export const XIcon = ({ size = 18, color = '#57514A' }) => (
  <svg width={size} height={size} stroke={color} {...base}>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
)

// Profile
export const ChevronRightIcon = ({ size = 20, color = '#A59D92' }) => (
  <svg width={size} height={size} stroke={color} {...base}>
    <path d="m9 18 6-6-6-6" />
  </svg>
)

export const ShieldIcon = ({ size = 20, color = '#1D1B18' }) => (
  <svg width={size} height={size} stroke={color} {...base}>
    <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
  </svg>
)

export const FileTextIcon = ({ size = 20, color = '#1D1B18' }) => (
  <svg width={size} height={size} stroke={color} {...base}>
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
    <path d="M14 2v4a2 2 0 0 0 2 2h4" />
    <path d="M10 9H8" />
    <path d="M16 13H8" />
    <path d="M16 17H8" />
  </svg>
)

export const LogOutIcon = ({ size = 20, color = '#1D1B18' }) => (
  <svg width={size} height={size} stroke={color} {...base}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <path d="m16 17 5-5-5-5" />
    <path d="M21 12H9" />
  </svg>
)

export const PencilIcon = ({ size = 18, color = '#1D1B18' }) => (
  <svg width={size} height={size} stroke={color} {...base}>
    <path d="M21.17 6.81a2.83 2.83 0 0 0-4-4L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5Z" />
    <path d="m15 5 4 4" />
  </svg>
)

export const TrashIcon = ({ size = 18, color = '#B3261E' }) => (
  <svg width={size} height={size} stroke={color} {...base}>
    <path d="M3 6h18" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
    <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </svg>
)
