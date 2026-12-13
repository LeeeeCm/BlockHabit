import {
  GuideTip as SharedGuideTip,
  type GuideTipProps as SharedProps
} from '../../packages/ui/src/GuideTip'

export type GuideTipProps = Omit<SharedProps, 'escapeScope'>

export function GuideTip({ variant = 'fixed', ...props }: GuideTipProps) {
  return <SharedGuideTip {...props} variant={variant} escapeScope="document" />
}
