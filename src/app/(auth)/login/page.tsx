"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setMessage(error ? error.message : "Signed in. Redirecting...");
    if (!error) window.location.href = "/";
  }

  async function signUp() {
    const { error } = await supabase.auth.signUp({ email, password });
    setMessage(error ? error.message : "Account created. You can now sign in.");
  }

  return (
    <main style={{ maxWidth: 360, margin: "80px auto", fontFamily: "sans-serif" }}>
      <h1>Log in to Studio</h1>
      <form onSubmit={signIn}>
        <input type="email" placeholder="Email" value={email}
          onChange={(e) => setEmail(e.target.value)} required
          style={{ display: "block", width: "100%", marginBottom: 8, padding: 8 }} />
        <input type="password" placeholder="Password" value={password}
          onChange={(e) => setPassword(e.target.value)} required
          style={{ display: "block", width: "100%", marginBottom: 8, padding: 8 }} />
        <button type="submit" style={{ padding: "8px 16px", marginRight: 8 }}>Log in</button>
        <button type="button" onClick={signUp} style={{ padding: "8px 16px" }}>Sign up</button>
      </form>
      <p>{message}</p>
    </main>
  );
}
