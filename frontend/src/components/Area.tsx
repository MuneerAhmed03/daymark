import { Plan } from '../../../shared/model'
import { useWorkspace } from '../workspace'
import { appearance } from '../navigation'

export function Area({ area }: { area: Plan['area'] }) {
  const { Icon, style } = appearance(useWorkspace().state.areaConfigs.find((a) => a.name === area))
  return (
    <span className="tile" style={style}>
      <Icon size={19} />
    </span>
  )
}
