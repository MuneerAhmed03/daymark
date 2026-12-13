import { Plan } from '../../../shared/model'
import { icons } from '../navigation'

export function Area({ area }: { area: Plan['area'] }) {
  const Icon = icons[area]
  return (
    <span className={'tile ' + area}>
      <Icon size={19} />
    </span>
  )
}
