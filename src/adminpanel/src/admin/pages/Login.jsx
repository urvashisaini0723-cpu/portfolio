import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase, supabaseConfigError } from "../../lib/supabase.js";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    if (!supabase) { setError(`Supabase not configured. ${supabaseConfigError || ""}`.trim()); return; }
    setLoading(true); setError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) setError(error.message);
    else navigate("/admin");
  }

  return (
    <div className="admin-login">
      {/* Split-screen: image on the left, form on the right */}
      <section
        className="admin-login-art"
        style={{ backgroundImage: `linear-gradient(135deg, rgba(43,26,46,.55), rgba(43,26,46,.25)), url(${import.meta.env.BASE_URL}img/admin-login.webp)` }}
        aria-hidden="true"
      >
        <div className="admin-login-art-inner">
          <span className="admin-login-art-tag">Portfolio Admin</span>
          <p>Manage blogs, pages &amp; content.</p>
        </div>
      </section>

      <section className="admin-login-form-side">
        <form onSubmit={submit} className="admin-login-card">
          <div className="admin-login-brand">
            <span className="admin-login-mark" aria-hidden="true">urvashi*</span>
            <h1>Admin</h1>
          </div>
          <p className="admin-login-sub">Sign in to manage your portfolio</p>

          <div className="admin-login-field">
            <label className="admin-login-label" htmlFor="admin-email">Email</label>
            <input id="admin-email" type="email" placeholder="you@example.com" value={email} onChange={(e)=>setEmail(e.target.value)} required autoComplete="email" />
          </div>

          <div className="admin-login-field">
            <label className="admin-login-label" htmlFor="admin-password">Password</label>
            <div className="pw-wrap">
              <input id="admin-password" type={show?"text":"password"} placeholder="Password" value={password} onChange={(e)=>setPassword(e.target.value)} required autoComplete="current-password" />
              <button type="button" className="admin-login-show" onClick={()=>setShow(!show)} aria-label={show?"Hide password":"Show password"}>{show?"Hide":"Show"}</button>
            </div>
          </div>

          {error && <div className="admin-error" role="alert">{error}</div>}
          <button type="submit" className="admin-login-submit" disabled={loading}>{loading?"Signing in…":"Sign in"}</button>
        </form>
      </section>
    </div>
  );
}
