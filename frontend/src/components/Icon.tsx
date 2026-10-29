import type { ReactNode } from 'react'

type IconName = 'pin' | 'search' | 'wifi' | 'power' | 'building' | 'cafe' | 'library' | 'arrow-right'

const paths: Record<IconName, ReactNode> = {
  'arrow-right': <path d="M4 12h16m-6-6 6 6-6 6" />,
  pin: <><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="3" /></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></>,
  wifi: <><path d="M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0M8.5 16a5.5 5.5 0 0 1 7 0" /><circle cx="12" cy="20" r=".7" /></>,
  power: <><path d="M8 2v6m8-6v6M6 8h12v3a6 6 0 0 1-12 0V8Zm6 9v5" /></>,
  building: <><path d="M3 22V8h6m0 14V2h9v20m0-12h4v12M1 22h23M12 6h3m-3 4h3m-3 4h3m-3 4h3M5 12h1m-1 4h1m-1 4h1" /></>,
  cafe: <><path d="M3 10h18V4H3v6Zm1 0v12h16V10M2 22h20M8 22v-8h5v8m3-8h2v3h-2M3 7h18" /><path d="M3 10q2 3 4 0 2 3 5 0 2 3 5 0 2 3 4 0" /></>,
  library: <><path d="m2 8 10-6 10 6v2H2V8Zm2 2v12m5-12v12m6-12v12m5-12v12M2 22h20" /><circle cx="12" cy="6.5" r="1" /></>,
}

export default function Icon({ name, className = '' }: { name: IconName; className?: string }) {
  return <svg className={`icon ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}
