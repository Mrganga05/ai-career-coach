"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { Eye, EyeOff } from "lucide-react";
import NeuralBackground from "@/components/ui/NeuralBackground";

export default function LoginPage() {
    const router = useRouter();
    const { login } = useAuth();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [loginState, setLoginState] = useState<"idle" | "authenticating" | "scanning" | "flash" | "success">("idle");

    // Typewriter effect state
    const [subtitleText, setSubtitleText] = useState("");
    const messages = [
        "Authenticating neural access...",
        "Enter your credentials to continue",
        "Secure AI gateway · 256-bit encrypted",
        "Welcome back to the system"
    ];

    useEffect(() => {
        let msgIndex = 0;
        let charIndex = 0;
        let isDeleting = false;
        let timeout: NodeJS.Timeout;

        const type = () => {
            const currentMsg = messages[msgIndex];

            if (isDeleting) {
                setSubtitleText(currentMsg.substring(0, charIndex - 1));
                charIndex--;
            } else {
                setSubtitleText(currentMsg.substring(0, charIndex + 1));
                charIndex++;
            }

            let typeSpeed = isDeleting ? 25 : 45;

            if (!isDeleting && charIndex === currentMsg.length) {
                typeSpeed = 2500; // Pause at end
                isDeleting = true;
            } else if (isDeleting && charIndex === 0) {
                isDeleting = false;
                msgIndex = (msgIndex + 1) % messages.length;
                typeSpeed = 200;
            }

            timeout = setTimeout(type, typeSpeed);
        };

        type();
        return () => clearTimeout(timeout);
    }, []);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        if (loading) return;
        setLoading(true);
        setLoginState("authenticating");

        setTimeout(() => setLoginState("scanning"), 800);

        try {
            // 1. Exchange credentials for JWT
            const data = await api.login(email, password);
            const token = data.access_token;
            if (!token) throw new Error("No token returned from server");

            // 2. Animate flash, then store token + fetch user profile
            setTimeout(async () => {
                setLoginState("flash");

                // login() is async: stores token, fetches /users/me, sets user state
                // We await it so the user is fully loaded before we navigate
                await login(token);

                // 3. Animate success, then do ONE redirect
                setLoginState("success");
                setTimeout(() => router.push("/dashboard"), 1200);
            }, 1200);

        } catch (error: any) {
            setLoading(false);
            setLoginState("idle");
            const msg =
                error?.response?.data?.detail ||
                error?.message ||
                "Login failed. Please check your credentials.";
            alert(msg);
        }
    };

    const handleBiometric = (type: "face" | "finger") => {
        // Simulating biometric scan
        alert(`Initiating ${type === "face" ? "Face ID" : "Fingerprint"} Scan... \n(Simulation: Access Granted)`);
    };

    return (
        <div className="flex items-center justify-center min-h-screen relative overflow-hidden">
            <NeuralBackground />

            {/* AI Brand Header */}
            <div className="absolute top-8 md:top-auto md:relative md:mb-6 z-20 flex flex-col items-center">
                <div className="ai-brand" style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px', animation: 'slideUp 0.6s cubic-bezier(0.16,1,0.3,1) forwards' }}>
                    <div className="ai-brand-icon" style={{ fontSize: '28px', color: 'var(--neon-cyan)', filter: 'drop-shadow(0 0 12px rgba(0,212,255,0.8))', animation: 'rotateSlow 8s linear infinite' }}>⬡</div>
                    <div className="ai-brand-text">
                        <span className="ai-name" style={{ fontFamily: 'var(--font-orbitron)', fontSize: '1.1rem', fontWeight: 700, letterSpacing: '3px', color: 'var(--text-primary)' }}>
                            TALENT MATCH <span className="ai-highlight" style={{ color: 'var(--neon-cyan)', textShadow: '0 0 20px rgba(0,212,255,0.8)' }}>AI</span>
                        </span>
                        <span className="ai-version" style={{ fontFamily: 'var(--font-jetbrains)', fontSize: '0.6rem', letterSpacing: '1.5px', color: 'var(--text-secondary)', display: 'block', marginTop: '2px' }}>v2.4.1 · SECURE GATEWAY</span>
                    </div>
                </div>
            </div>

            <div className="nexus-card-wrapper">
                {/* Corner Brackets for Wrapper effect if needed, or put them inside card */}

                <div className={`nexus-card ${loginState === 'flash' ? 'flash-border' : ''}`} style={loginState === 'success' ? { borderColor: 'var(--success)' } : {}}>
                    {/* Corner Brackets */}
                    <div className="corner-bracket cb-tl"></div>
                    <div className="corner-bracket cb-tr"></div>
                    <div className="corner-bracket cb-bl"></div>
                    <div className="corner-bracket cb-br"></div>

                    {loginState === 'success' ? (
                        <div className="success-overlay show" style={{ position: 'absolute', inset: 0, zIndex: 50, background: 'rgba(6,12,28,0.95)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                            <div style={{ fontSize: '64px', color: 'var(--neon-cyan)', animation: 'spin 4s linear infinite' }}>⬡</div>
                            <h2 style={{ fontFamily: 'var(--font-orbitron)', fontSize: '1.5rem', marginTop: '20px', letterSpacing: '2px' }}>ACCESS GRANTED</h2>
                            <p style={{ fontFamily: 'var(--font-jetbrains)', color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: '10px' }}>Neural profile loaded · Redirecting...</p>
                        </div>
                    ) : (
                        <>
                            {/* AI Status Bar */}
                            <div className="ai-status-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: 'rgba(0,212,255,0.05)', border: '1px solid rgba(0,212,255,0.12)', borderRadius: '8px', marginBottom: '28px', fontFamily: 'var(--font-jetbrains)', fontSize: '0.6rem', letterSpacing: '1.2px', color: 'rgba(180,200,255,0.5)' }}>
                                <div className="status-left" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <span className="status-dot" style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#42e8b8', boxShadow: '0 0 8px #42e8b8', animation: 'blink 2s ease-in-out infinite' }}></span>
                                    <span className="status-text">AI AUTHENTICATION ACTIVE</span>
                                </div>
                                <div className="status-right">
                                    <span className="status-ping">PING <strong style={{ color: 'var(--neon-cyan)', fontWeight: 600 }}>12ms</strong></span>
                                </div>
                            </div>

                            {/* Icon Box - AI Core */}
                            <div className="ai-core" style={{ position: 'relative', width: '64px', height: '64px', margin: '0 auto 24px' }}>
                                <div className="core-outer-ring" style={{ position: 'absolute', inset: '-8px', borderRadius: '50%', border: '1px dashed rgba(0,212,255,0.3)', animation: 'rotateSlow 10s linear infinite' }}></div>
                                <div className="core-inner-ring" style={{ position: 'absolute', inset: '-2px', borderRadius: '50%', border: '1px solid rgba(0,212,255,0.2)', borderTopColor: 'rgba(0,212,255,0.8)', animation: 'rotateSlow 4s linear infinite reverse' }}></div>
                                <div className="core-center" style={{ width: '100%', height: '100%', borderRadius: '18px', background: 'linear-gradient(145deg, rgba(0,212,255,0.15), rgba(124,92,252,0.15))', border: '1px solid rgba(0,212,255,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 30px rgba(0,212,255,0.2), inset 0 0 20px rgba(0,212,255,0.05)' }}>
                                    <span className="core-icon" style={{ fontSize: '28px', filter: 'drop-shadow(0 0 12px rgba(0,212,255,1))', animation: 'pulseGlow 3s ease-in-out infinite' }}>⬡</span>
                                </div>
                            </div>

                            {/* Title & Typewriter */}
                            <h1 className="card-title">Welcome Back</h1>
                            <p className="card-sub" style={{ minHeight: '1.2em' }}>
                                {subtitleText}<span style={{ color: 'var(--neon-cyan)', animation: 'blink 1s infinite' }}>|</span>
                            </p>

                            {/* Form */}
                            <form onSubmit={handleLogin}>
                                <div className="ai-field">
                                    <label className="ai-label" htmlFor="email">EMAIL ACCESS ID</label>
                                    <div className="ai-input-wrap">
                                        <input
                                            id="email"
                                            type="email"
                                            className="ai-input"
                                            placeholder="user@talentmatch.ai"
                                            autoComplete="email"
                                            required
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                        />
                                        <span className="ai-icon">✉️</span>
                                        <div className="scan-line"></div>
                                    </div>
                                    {/* Real-time validation simulation */}
                                    {email.length > 5 && (
                                        <div style={{ position: 'absolute', right: '12px', top: '38px', fontSize: '14px', color: email.includes('@') ? 'var(--success)' : 'var(--danger)' }}>
                                            {email.includes('@') ? '✓' : '✗'}
                                        </div>
                                    )}
                                </div>

                                <div className="ai-field">
                                    <label className="ai-label" htmlFor="password">PASSPHRASE</label>
                                    <div className="ai-input-wrap">
                                        <input
                                            id="password"
                                            type={showPassword ? "text" : "password"}
                                            className="ai-input"
                                            placeholder="Enter secure key"
                                            required
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                        />
                                        <span className="ai-icon">🔑</span>
                                        <button
                                            type="button"
                                            className="toggle-pw"
                                            onClick={() => setShowPassword(!showPassword)}
                                            style={{ right: '12px' }}
                                        >
                                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                        <div className="scan-line"></div>
                                    </div>
                                </div>

                                {/* Biometric Row */}
                                <div className="biometric-row" style={{ display: 'flex', alignItems: 'center', gap: 0, background: 'rgba(0,212,255,0.04)', border: '1px solid rgba(0,212,255,0.12)', borderRadius: '12px', overflow: 'hidden', marginBottom: '20px' }}>
                                    <button type="button" className="bio-btn" onClick={() => handleBiometric('face')} style={{ flex: 1, padding: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-outfit)', fontSize: '0.8rem', color: 'var(--text-secondary)', borderRight: '1px solid rgba(0,212,255,0.12)' }}>
                                        <span className="bio-icon">◉</span>
                                        <span>Face ID</span>
                                    </button>
                                    <button type="button" className="bio-btn" onClick={() => handleBiometric('finger')} style={{ flex: 1, padding: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-outfit)', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                        <span className="bio-icon">⊛</span>
                                        <span>Fingerprint</span>
                                    </button>
                                </div>

                                {/* Forgot pasword */}
                                <div className="meta-row">
                                    <Link href="#" className="forgot-link">Recover Key?</Link>
                                </div>

                                {/* Submit */}
                                <button type="submit" className="btn-ai" disabled={loading}>
                                    {loading ? (
                                        <span style={{ display: 'flex', gap: '4px' }}>
                                            AUTHENTICATING
                                            <span style={{ animation: 'blink 1.4s infinite 0.2s' }}>.</span>
                                            <span style={{ animation: 'blink 1.4s infinite 0.4s' }}>.</span>
                                            <span style={{ animation: 'blink 1.4s infinite 0.6s' }}>.</span>
                                        </span>
                                    ) : (
                                        "INITIATE SESSION"
                                    )}
                                </button>
                            </form>

                            {/* Divider */}
                            <div className="divider">
                                <div className="divider-line"></div>
                                <span className="divider-text">OR ACCESS VIA</span>
                                <div className="divider-line"></div>
                            </div>

                            {/* Signup Link */}
                            <div className="signup-row">
                                New to AetherHire?
                                <Link href="/register" className="signup-link">Initialize Profile</Link>
                            </div>

                            {/* Trust Panel */}
                            <div className="trust-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', background: 'rgba(0,212,255,0.03)', border: '1px solid rgba(0,212,255,0.10)', borderRadius: '12px', marginTop: '24px' }}>
                                <div className="trust-item" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontFamily: 'var(--font-jetbrains)', fontSize: '0.62rem', letterSpacing: '0.8px', color: 'rgba(180,200,255,0.45)' }}>
                                    <span style={{ color: 'var(--neon-cyan)', fontSize: '12px' }}>⬡</span>
                                    <span>AI Protected</span>
                                </div>
                                <div className="trust-divider" style={{ width: '1px', height: '20px', background: 'rgba(0,212,255,0.12)' }}></div>
                                <div className="trust-item" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontFamily: 'var(--font-jetbrains)', fontSize: '0.62rem', letterSpacing: '0.8px', color: 'rgba(180,200,255,0.45)' }}>
                                    <span style={{ color: 'var(--neon-cyan)', fontSize: '12px' }}>◈</span>
                                    <span>256-bit SSL</span>
                                </div>
                                <div className="trust-divider" style={{ width: '1px', height: '20px', background: 'rgba(0,212,255,0.12)' }}></div>
                                <div className="trust-item" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontFamily: 'var(--font-jetbrains)', fontSize: '0.62rem', letterSpacing: '0.8px', color: 'rgba(180,200,255,0.45)' }}>
                                    <span style={{ color: 'var(--neon-cyan)', fontSize: '12px' }}>⊕</span>
                                    <span>Zero Trust</span>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>

            <style jsx>{`
                .flash-border {
                    animation: cardFlash 0.5s ease-out forwards;
                }
            `}</style>
        </div>
    );
}
