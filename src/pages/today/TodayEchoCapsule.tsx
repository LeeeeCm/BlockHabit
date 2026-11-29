import { EchoCapsule } from '../../components/EchoCapsule'

interface Props {
  note?: string
  daysAgo: number
  habitName: string
}

/** 今日页回声胶囊（数据由 Today 计算；共用 EchoCapsule，D-20261130-144） */
export function TodayEchoCapsule({ note, daysAgo, habitName }: Props) {
  return (
    <EchoCapsule note={note} daysAgo={daysAgo} habitName={habitName} style={{ marginTop: 14 }} />
  )
}
