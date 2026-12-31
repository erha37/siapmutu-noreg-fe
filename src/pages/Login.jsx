import React, { useMemo, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";
import UserService from "../services/UserServices.tsx";
import logo from "../assets/images/brand/siapmutu-logo.png";
import icon from "../assets/images/brand/siapmutu-icon.png";

const userService = new UserService();

const LAYANAN = [
  "Layanan Sertifikasi Primer",
  "Layanan Sertifikasi Pascapanen",
  "Layanan SMKHP Ekspor",
  "Layanan Laboratorium",
];

const CAPTCHA_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // tanpa karakter ambigu (I,1,O,0)

function randomCaptcha(length = 5) {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += CAPTCHA_CHARS[Math.floor(Math.random() * CAPTCHA_CHARS.length)];
  }
  return out;
}

// Pola transformasi tetap per posisi karakter agar terlihat seperti captcha
// terdistorsi tanpa perlu generate ulang style setiap render.
const CAPTCHA_STYLES = [
  { transform: "rotate(-8deg) translateY(2px)" },
  { transform: "rotate(6deg) translateY(-3px)" },
  { transform: "rotate(-3deg) translateY(1px)" },
  { transform: "rotate(9deg) translateY(3px)" },
  { transform: "rotate(-10deg) translateY(-1px)" },
  { transform: "rotate(4deg) translateY(2px)" },
];

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { loginSuccess } = useAuth();

  const [captcha, setCaptcha] = useState(() => randomCaptcha());
  const [form, setForm] = useState({ username: "", password: "", captchaInput: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(location.search === "?sesi=habis" ? "Sesi login berakhir atau tidak valid. Silakan login kembali." : "");
  const [info, setInfo] = useState("");

  const redirectTo = location.state?.from?.pathname || "/";

  function refreshCaptcha() {
    setCaptcha(randomCaptcha());
    setForm((f) => ({ ...f, captchaInput: "" }));
  }

  const captchaChars = useMemo(() => captcha.split(""), [captcha]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setInfo("");

    if (!form.username || !form.password) {
      setError("Username dan password wajib diisi.");
      return;
    }
    if (form.captchaInput.trim().toUpperCase() !== captcha) {
      setError("Verifikasi captcha tidak sesuai. Silakan coba lagi.");
      refreshCaptcha();
      return;
    }

    setSubmitting(true);
    try {
      const res = await userService.login(form.username, form.password);
      loginSuccess(res.data);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const msg = err?.response?.data?.message || err?.response?.data?.error || "Username, password, atau captcha salah.";
      setError(msg);
      refreshCaptcha();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-shell">
      <div className="login-left">
        <div className="login-form-wrap">
          <img src={logo} alt="SiapMutu" className="login-logo" />

          <h1 className="login-title">Masuk ke akun Anda</h1>
          <p className="login-subtitle">Gunakan username dan password yang telah terdaftar.</p>

          {error && <div className="login-alert login-alert-error">⚠ {error}</div>}
          {info && <div className="login-alert login-alert-info">ℹ {info}</div>}

          <form onSubmit={handleSubmit}>
            <div className="login-field">
              <label>Username</label>
              <div className="login-input-wrap">
                <span className="login-input-icon">👤</span>
                <input
                  type="text"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  placeholder="Masukkan username"
                  autoComplete="username"
                />
              </div>
            </div>

            <div className="login-field">
              <label>Password</label>
              <div className="login-input-wrap">
                <span className="login-input-icon">🔒</span>
                <input
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Masukkan password"
                  autoComplete="current-password"
                />
                <button type="button" className="login-input-toggle" onClick={() => setShowPassword((s) => !s)} tabIndex={-1}>
                  {showPassword ? "🙈" : "👁"}
                </button>
              </div>
            </div>

            <div className="login-field">
              <label>Verifikasi Captcha</label>
              <div className="captcha-panel">
                <div className="captcha-row">
                  <div className="captcha-box">
                    {captchaChars.map((ch, i) => (
                      <span key={i} className="captcha-char" style={CAPTCHA_STYLES[i % CAPTCHA_STYLES.length]}>
                        {ch}
                      </span>
                    ))}
                    <span className="captcha-strike" />
                  </div>
                  <button type="button" className="captcha-refresh" onClick={refreshCaptcha} title="Muat ulang captcha">
                    ⟳
                  </button>
                </div>
                <input
                  className="captcha-input"
                  value={form.captchaInput}
                  onChange={(e) => setForm({ ...form, captchaInput: e.target.value })}
                  placeholder="Ketik ulang teks disamping"
                  autoComplete="off"
                />
              </div>
            </div>

            <div className="login-actions">
              <button type="submit" className="btn btn-primary login-btn" disabled={submitting}>
                {submitting ? "Memproses..." : "➜  Login"}
              </button>
              <button
                type="button"
                className="btn btn-outline login-btn"
                onClick={() => setInfo("Pendaftaran UPI baru dilakukan melalui OSS (Online Single Submission), atau hubungi admin UPT terdekat.")}
              >
                👤+  Register
              </button>
            </div>
          </form>

          <div className="login-forgot">
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                setInfo("Hubungi admin UPT Anda untuk melakukan reset password.");
              }}
            >
              Lupa Password?
            </a>
          </div>

          <div className="login-footer">
            <div>v 2.1.1</div>
            <div>2026.12.17-10.00</div>
          </div>
        </div>
      </div>

      <div className="login-right">
        <div className="login-right-decor">
          <span className="login-ring login-ring-1" />
          <span className="login-ring login-ring-2" />
          <span className="login-ring login-ring-3" />
        </div>
        <div className="login-right-content">
          <img src={icon} alt="" className="login-right-icon" />
          <h2 className="login-right-title">BRING SAFETY THROUGH QUALITY</h2>
          <p className="login-right-text">
            Layanan sertifikasi dan pengawasan mutu hasil kelautan dan perikanan, terintegrasi dari hulu hingga hilir
            dalam satu platform.
          </p>
          <div className="login-pill-row">
            {LAYANAN.map((l) => (
              <span className="login-pill" key={l}>
                ✓ {l}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
