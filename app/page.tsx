import VoiceChat from "@/components/VoiceChat";

export default function Page() {
  return (
    <main className="grid" style={{ marginTop: 16 }}>
      <section className="card">
        <h1>Personal Voice AI Agent</h1>
        <p className="badge">Jarvis-like assistant for daily tasks</p>
        <p style={{ marginTop: 8 }}>
          Use your voice to ask about tasks, reminders, and catalog help.
        </p>
      </section>
      <VoiceChat />
    </main>
  );
}
