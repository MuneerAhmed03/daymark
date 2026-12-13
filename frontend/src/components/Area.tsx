import { Plan } from '../../../shared/model'
import { areaIcon, areaClass } from '../navigation'

export function Area({ area }: { area: Plan['area'] }) {
  const Icon = areaIcon(area)
  return (
    <span className={'tile ' + areaClass(area)}>
      <Icon size={19} />
    </span>
  )
}
