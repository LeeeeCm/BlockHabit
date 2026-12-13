import type { ComponentPropsWithRef, JSX } from 'react'

export type UiThemeName = 'light' | 'dark' | 'oat' | 'fog'

export type UiThemeProps = ComponentPropsWithRef<'div'> & {
  theme?: UiThemeName
}

export function UiTheme({ theme = 'light', ...props }: UiThemeProps): JSX.Element {
  return <div {...props} data-bh-ui="" data-bh-theme={theme} />
}
