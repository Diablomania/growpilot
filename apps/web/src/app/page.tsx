export default function Home() {
  return (
    <main className="hero">
      <p className="tagline">Automated Seedling Cultivation</p>
      <h1>GrowBox</h1>
      <p className="lead">
        GrowBox turns seedling cultivation into a hands-off process. Smart
        lighting, precise irrigation, and climate control run on automated
        schedules - so your plants grow strong while you stay in the loop from
        a single dashboard.
      </p>
      <div className="features">
        <div className="feature">
          <h2>🌞 Smart Lighting</h2>
          <p>
            Photoperiod schedules and intensity curves tuned for every growth
            stage.
          </p>
        </div>
        <div className="feature">
          <h2>💧 Precise Irrigation</h2>
          <p>
            Automated watering with soil-moisture feedback and drip control.
          </p>
        </div>
        <div className="feature">
          <h2>🌡️ Climate Control</h2>
          <p>Temperature and humidity kept in the ideal range, 24/7.</p>
        </div>
        <div className="feature">
          <h2>📊 Live Monitoring</h2>
          <p>
            Real-time telemetry, alerts, and growth history in one dashboard.
          </p>
        </div>
      </div>
    </main>
  );
}
