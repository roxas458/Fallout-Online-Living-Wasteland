import { Package, HeartPulse, Crosshair } from 'lucide-react'
import type { Item } from '../../../packages/content'
import { isWeapon, isSuit } from '../../../packages/inventory'

export function GearArt({ item }: { item?: Item }) {
  if (item && isSuit(item))
    return (
      <svg
        className="gear-art"
        viewBox="0 0 124 142"
        stroke="currentColor"
        fill="none"
        strokeWidth="2.6"
        strokeLinejoin="round"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M37 9L11 21 3 49l13 7 11 15-2 53 24 11h26l24-11-2-53 11-15 13-7-8-28L87 9 75 4H49Z" />
        <path d="M37 9q5 33 25 36 20-3 25-36M47 6q4 23 15 26Q73 29 77 6M22 18l9 23 9 4m62-27-9 23-9 4M8 36l22 10 5 19M116 36 94 46l-5 19M26 96l26 7h20l26-7M26 85l26 8h20l26-8M26 110l25 6m47-6-25 6M41 54h42v22l-21 8-21-8ZM50 62h24m-24 6h24M52 110h20v15H52zM35 118l10 3m34 0 10-3" />
        <path
          d="M5 49l20 9-5-7-14-6Zm114 0-20 9 5-7 14-6ZM32 24l7-1 6 13-5 2ZM92 24l-7-1-6 13 5 2Z"
          fill="currentColor"
        />
      </svg>
    )
  const Icon = !item
    ? Package
    : isWeapon(item)
      ? Crosshair
      : ['med', 'rad', 'food', 'water'].includes(item)
        ? HeartPulse
        : Package
  return <Icon className="gear-art" strokeWidth={1.2} />
}
