import { Container } from '@mantine/core'
import type { ComponentProps } from 'react'

// The content width of the whole site: the header, every page, every section
// and the footer use this, so their left and right edges line up. A page does
// not get to pick a width of its own (the `size` prop is not accepted).
const pageContainerSize = 'lg'

type PageContainerProps = Omit<ComponentProps<typeof Container>, 'size'>

export function PageContainer(props: PageContainerProps) {
  return <Container size={pageContainerSize} {...props} />
}
