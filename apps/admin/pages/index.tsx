export default function Home() {
  return (
    <main style={{fontFamily: 'Inter, sans-serif', padding: 48}}>
      <h1 style={{color: '#1B2A57'}}>Pushpaka Admin</h1>
      <p>Welcome to the Pushpaka Admin portal (staging).</p>
      <section style={{marginTop: 24}}>
        <h2>Status</h2>
        <ul>
          <li>Identity service: <strong>stub</strong></li>
          <li>Matching service: <strong>pending</strong></li>
          <li>Admin UI: <strong>static shell</strong></li>
        </ul>
      </section>
    </main>
  );
}
