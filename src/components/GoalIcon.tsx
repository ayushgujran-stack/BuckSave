import {
  GraduationCap,
  Laptop,
  Music,
  Plane,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react'
import type { GoalPreset } from '../types'

interface Props {
  icon: GoalPreset['icon']
  className?: string
}

export function GoalIcon({ icon, className = 'w-5 h-5' }: Props) {
  const props = { className, strokeWidth: 1.5 }
  switch (icon) {
    case 'smartphone':
      return <Smartphone {...props} />
    case 'plane':
      return <Plane {...props} />
    case 'graduation':
      return <GraduationCap {...props} />
    case 'laptop':
      return <Laptop {...props} />
    case 'music':
      return <Music {...props} />
    case 'shield':
      return <ShieldCheck {...props} />
    default:
      return <Sparkles {...props} />
  }
}
