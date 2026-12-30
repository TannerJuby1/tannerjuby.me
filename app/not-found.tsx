// Renders only for errors outside the site shell, so it uses plain markup.
export default function NotFound() {
  return (
    <main style={{ padding: '4rem 1.5rem', fontFamily: 'sans-serif' }}>
      <h1>Page not found</h1>
      <p>
        That page does not exist. <a href='/'>Go home</a>.
      </p>
    </main>
  )
}
