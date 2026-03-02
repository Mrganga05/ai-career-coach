"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { Eye, EyeOff } from "lucide-react";
import NeuralBackground from "@/components/ui/NeuralBackground";

export default function RegisterPage() {
    const router = useRouter();
    const { login } = useAuth();

    // Form State
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [role, setRole] = useState("");
    const [termsChecked, setTermsChecked] = useState(false);

    // UI State
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    // Password Analyzer State
    const [pwdScore, setPwdScore] = useState(0);
    const [pwdTip, setPwdTip] = useState("Start typing to analyze...");

    // Nexus ID Generation
    const [nexusID, setNexusID] = useState("GEN-XXXXXX");

    useEffect(() => {
        setNexusID("GEN-" + Math.floor(100000 + Math.random() * 900000));
    }, []);

    // Password Analysis Logic
    useEffect(() => {
        if (!password) {
            setPwdScore(0);
            setPwdTip("Start typing to analyze...");
            return;
        }

        let score = 0;
        if (password.length >= 8) score++;
        if (/[A-Z]/.test(password)) score++;
        if (/[0-9]/.test(password)) score++;
        if (/[^A-Za-z0-9]/.test(password)) score++;

        setPwdScore(score);

        if (score === 4) setPwdTip("Excellent — AI verified strong password ✓");
        else if (!/[A-Z]/.test(password)) setPwdTip("Add uppercase letters to strengthen");
        else if (!/[0-9]/.test(password)) setPwdTip("Include numbers for better security");
        else if (!/[^A-Za-z0-9]/.test(password)) setPwdTip("Special characters greatly improve strength");
        else if (password.length < 8) setPwdTip("Password is too short");
        else setPwdTip("Good start, keep improving...");
    }, [password]);

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!termsChecked) {
            alert("Please agree to the Terms of Service");
            return;
        }

        if (password !== confirmPassword) {
            alert("Passwords do not match");
            return;
        }

        setLoading(true);

        try {
            // 1. Create account in DB
            await api.register(
                email,
                password,
                `${firstName} ${lastName}`.trim(),
                role || "candidate"
            );

            // 2. Auto-login to get a real JWT
            const loginData = await api.login(email, password);
            const token = loginData.access_token;
            if (!token) throw new Error("Registration succeeded but login failed. Please log in manually.");

            // 3. Show success animation
            setSuccess(true);

            // 4. Store token, fetch user profile (await to avoid race condition),
            //    then do ONE redirect
            await login(token);
            setTimeout(() => router.push("/dashboard"), 1000);

        } catch (error: any) {
            setLoading(false);
            const msg =
                error?.response?.data?.detail ||
                error?.message ||
                "Registration failed. Please try again.";
            alert(msg);
        }
    };

    const pwdColors = ["", "#ef4444", "#f97316", "#eab308", "#22c55e"];
    const pwdLabels = ["", "Weak", "Fair", "Good", "Strong"];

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

            <div className="nexus-card-wrapper" style={{ width: 'min(480px, 96vw)' }}>
                <div className="nexus-card">
                    {/* Corner Brackets */}
                    <div className="corner-bracket cb-tl"></div>
                    <div className="corner-bracket cb-tr"></div>
                    <div className="corner-bracket cb-bl"></div>
                    <div className="corner-bracket cb-br"></div>

                    {success ? (
                        <div className="success-overlay show" style={{ position: 'absolute', inset: 0, zIndex: 50, background: 'rgba(6,12,28,0.95)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                            <div className="check-ring" style={{ width: '80px', height: '80px', borderRadius: '50%', border: '2px solid var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 30px rgba(66,232,184,0.3)' }}>
                                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ animation: 'drawCheck 0.6s ease forwards' }}>
                                    <polyline points="20 6 9 17 4 12"></polyline>
                                </svg>
                            </div>
                            <h2 style={{ fontFamily: 'var(--font-orbitron)', fontSize: '1.5rem', marginTop: '24px', letterSpacing: '2px', color: 'var(--success)' }}>PROFILE INITIALIZED</h2>
                            <div style={{ fontFamily: 'var(--font-outfit)', marginTop: '8px', color: 'var(--text-primary)' }}>{nexusID}</div>
                            <p style={{ fontFamily: 'var(--font-jetbrains)', color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: '14px', textAlign: 'center', maxWidth: '280px' }}>Welcome to AetherHire — redirecting to your workspace...</p>
                        </div>
                    ) : (
                        <>
                            {/* AI Pipeline Tracker */}
                            <div className="ai-pipeline" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '32px' }}>
                                <div className="pipeline-step active" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                                    <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'var(--accent-ai)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontFamily: 'var(--font-orbitron)', boxShadow: '0 0 12px rgba(0,212,255,0.4)' }}>01</div>
                                    <span style={{ fontSize: '9px', fontFamily: 'var(--font-jetbrains)', color: 'var(--neon-cyan)', letterSpacing: '1px' }}>IDENTITY</span>
                                </div>
                                <div className="pipeline-line" style={{ width: '40px', height: '1px', background: 'rgba(0,212,255,0.2)' }}></div>
                                <div className="pipeline-line" style={{ width: '40px', height: '1px', background: 'rgba(0,212,255,0.2)' }}></div>
                                <div className="pipeline-step" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', opacity: 0.5 }}>
                                    <div style={{ width: '28px', height: '28px', borderRadius: '50%', border: '1px solid rgba(0,212,255,0.3)', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontFamily: 'var(--font-orbitron)' }}>02</div>
                                    <span style={{ fontSize: '9px', fontFamily: 'var(--font-jetbrains)', color: 'var(--text-secondary)', letterSpacing: '1px' }}>SECURITY</span>
                                </div>
                            </div>

                            <h1 className="card-title">Initialize Profile</h1>
                            <p className="card-sub">Join the neural network — 30 second setup</p>

                            <form onSubmit={handleRegister}>
                                <div className="form-grid">
                                    {/* Name Fields */}
                                    <div className="ai-field">
                                        <label className="ai-label">FIRST NAME</label>
                                        <div className="ai-input-wrap">
                                            <input type="text" className="ai-input" required value={firstName} onChange={(e) => setFirstName(e.target.value)} />
                                            <span className="ai-icon">👤</span>
                                            <div className="scan-line"></div>
                                        </div>
                                    </div>
                                    <div className="ai-field">
                                        <label className="ai-label">LAST NAME</label>
                                        <div className="ai-input-wrap">
                                            <input type="text" className="ai-input" required value={lastName} onChange={(e) => setLastName(e.target.value)} />
                                            <span className="ai-icon">👤</span>
                                            <div className="scan-line"></div>
                                        </div>
                                    </div>

                                    {/* Email */}
                                    <div className="ai-field full">
                                        <label className="ai-label">EMAIL ADDRESS</label>
                                        <div className="ai-input-wrap">
                                            <input type="email" className="ai-input" required value={email} onChange={(e) => setEmail(e.target.value)} />
                                            <span className="ai-icon">✉️</span>
                                            <div className="scan-line"></div>
                                        </div>
                                    </div>

                                    {/* Password */}
                                    <div className="ai-field full">
                                        <label className="ai-label">PASSPHRASE</label>
                                        <div className="ai-input-wrap">
                                            <input
                                                type={showPassword ? "text" : "password"}
                                                className="ai-input"
                                                required
                                                value={password}
                                                onChange={(e) => setPassword(e.target.value)}
                                            />
                                            <span className="ai-icon">🔑</span>
                                            <button type="button" className="toggle-pw" onClick={() => setShowPassword(!showPassword)} style={{ right: '12px' }}>
                                                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                            </button>
                                            <div className="scan-line"></div>
                                        </div>
                                        {/* Password Strength Bar */}
                                        {password && (
                                            <div style={{ marginTop: '8px' }}>
                                                <div style={{ display: 'flex', gap: '4px', marginBottom: '4px' }}>
                                                    {[1, 2, 3, 4].map((i) => (
                                                        <div key={i} style={{
                                                            flex: 1, height: '3px', borderRadius: '2px',
                                                            background: i <= pwdScore ? pwdColors[pwdScore] : 'rgba(255,255,255,0.1)',
                                                            transition: 'background 0.3s'
                                                        }} />
                                                    ))}
                                                </div>
                                                <span style={{ fontSize: '0.7rem', fontFamily: 'var(--font-jetbrains)', color: pwdColors[pwdScore] || 'var(--text-secondary)' }}>
                                                    {pwdScore > 0 ? pwdLabels[pwdScore] + " — " : ""}{pwdTip}
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Confirm Password */}
                                    <div className="ai-field full">
                                        <label className="ai-label">CONFIRM PASSPHRASE</label>
                                        <div className="ai-input-wrap">
                                            <input
                                                type={showConfirmPassword ? "text" : "password"}
                                                className="ai-input"
                                                required
                                                value={confirmPassword}
                                                onChange={(e) => setConfirmPassword(e.target.value)}
                                                style={{ borderColor: confirmPassword && confirmPassword !== password ? '#ef4444' : '' }}
                                            />
                                            <span className="ai-icon">🔒</span>
                                            <button type="button" className="toggle-pw" onClick={() => setShowConfirmPassword(!showConfirmPassword)} style={{ right: '12px' }}>
                                                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                            </button>
                                            <div className="scan-line"></div>
                                        </div>
                                        {confirmPassword && confirmPassword !== password && (
                                            <span style={{ fontSize: '0.7rem', color: '#ef4444', fontFamily: 'var(--font-jetbrains)', marginTop: '4px', display: 'block' }}>
                                                ✗ Passphrases do not match
                                            </span>
                                        )}
                                    </div>

                                    {/* Role */}
                                    <div className="ai-field full">
                                        <label className="ai-label">ACCESS ROLE</label>
                                        <div className="ai-input-wrap">
                                            <select className="ai-input" value={role} onChange={(e) => setRole(e.target.value)} style={{ cursor: 'pointer' }}>
                                                <option value="">Select your role...</option>
                                                <option value="candidate">Job Seeker / Candidate</option>
                                                <option value="recruiter">Recruiter / HR</option>
                                                <option value="Career Coach">Career Coach</option>
                                                <option value="Hiring Manager">Hiring Manager</option>
                                                <option value="Student">Student</option>
                                                <option value="Administrator">Administrator</option>
                                                <option value="Analyst">Data Analyst</option>
                                                <option value="Developer">Developer</option>
                                            </select>
                                            <span className="ai-icon">🏷️</span>
                                        </div>
                                    </div>

                                    {/* Terms — real checkbox */}
                                    <div className="ai-field full">
                                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '4px 0' }}>
                                            <input
                                                type="checkbox"
                                                id="terms"
                                                checked={termsChecked}
                                                onChange={(e) => setTermsChecked(e.target.checked)}
                                                style={{
                                                    width: '18px',
                                                    height: '18px',
                                                    marginTop: '2px',
                                                    accentColor: '#00d4ff',
                                                    cursor: 'pointer',
                                                    flexShrink: 0,
                                                }}
                                            />
                                            <label htmlFor="terms" style={{ fontSize: '0.78rem', color: 'rgba(180,200,255,0.65)', cursor: 'pointer', lineHeight: 1.5 }}>
                                                I agree to the{" "}
                                                <Link href="#" style={{ color: '#00d4ff', textDecoration: 'underline' }}>Terms of Service</Link>.{" "}
                                                Data is encrypted.
                                            </label>
                                        </div>
                                    </div>
                                </div>

                                {/* Submit */}
                                <button type="submit" className="btn-ai" style={{ marginTop: '24px' }} disabled={loading}>
                                    {loading ? "INITIALIZING PROFILE..." : "CREATE ID"}
                                </button>
                            </form>

                            {/* Login Link */}
                            <div className="login-row">
                                Already identified?
                                <Link href="/login" className="login-link">Access Terminal</Link>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
