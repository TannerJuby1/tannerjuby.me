import { notFound } from 'next/navigation'

// Any URL no other route matches lands here, so it is rendered inside the site
// shell with the (site) not-found page instead of the bare root one.
export default function MissingPage() {
  notFound()
}
