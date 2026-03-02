"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import "./dashboard.css";

// Assuming you have an api helper, or we can just use NEXT_PUBLIC_API_URL or direct 127.0.0.1 string
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
const WS_BASE_URL = API_BASE_URL.replace("http", "ws");

export default function DashboardPage() {
    const { user, logout, isLoading } = useAuth();
    const router = useRouter();

    const [isResult, setIsResult] = useState(false);
    const [uploadStage, setUploadStage] = useState('Initializing neural analysis…');
    const [uploadProgress, setUploadProgress] = useState(0);
    const [isUploading, setIsUploading] = useState(false);
    const [isDragOver, setIsDragOver] = useState(false);
    const [uploadError, setUploadError] = useState('');

    // --- SPA State ---
    const [currentPage, setCurrentPage] = useState('overview');

    // UI Global States
    const [toasts, setToasts] = useState<{ id: number, message: string, type: string }[]>([]);
    const [modal, setModal] = useState<{ title: string, message: string, confirmText: string, onConfirm: () => void } | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [isNotifOpen, setIsNotifOpen] = useState(false);

    // AI Coach State
    const [coachRole, setCoachRole] = useState('Frontend Dev');
    const [coachExp, setCoachExp] = useState('Mid');
    const [coachType, setCoachType] = useState('Technical');
    const [coachActive, setCoachActive] = useState(false);
    const [coachInput, setCoachInput] = useState('');
    const [coachMessages, setCoachMessages] = useState<{ role: 'ai' | 'user', val: string }[]>([]);
    const [coachTyping, setCoachTyping] = useState(false);

    // Job Board State
    const [jobFilter, setJobFilter] = useState('All');
    const [savedJobs, setSavedJobs] = useState<number[]>([]);
    const [recommendedJobs, setRecommendedJobs] = useState<any[]>([]);

    // Resumes Page State
    const [myResumes, setMyResumes] = useState<any[]>([]);
    const [resumesLoading, setResumesLoading] = useState(false);

    useEffect(() => {
        if (currentPage === 'jobs' && user?.email) {
            api.getRecommendations(user.email, 10)
                .then(res => {
                    if (res && res.recommendations) {
                        setRecommendedJobs(res.recommendations);
                    }
                })
                .catch(console.error);
        }
    }, [currentPage, user]);

    useEffect(() => {
        if (currentPage === 'resumes' && user) {
            setResumesLoading(true);
            api.getMyResumes()
                .then(res => {
                    if (res && res.resumes) setMyResumes(res.resumes);
                })
                .catch(console.error)
                .finally(() => setResumesLoading(false));
        }
    }, [currentPage, user]);

    const [competencies, setCompetencies] = useState<{ name: string, val: number, col: string }[]>([
        { name: 'Frontend', val: 0, col: 'var(--neon-emerald)' },
        { name: 'Backend', val: 0, col: 'var(--neon-cyan)' },
        { name: 'Cloud', val: 0, col: 'var(--neon-amber)' },
        { name: 'AI/ML', val: 0, col: 'var(--neon-violet)' },
        { name: 'Database', val: 0, col: 'var(--neon-rose)' }
    ]);

    useEffect(() => {
        const savedPage = localStorage.getItem('nexus_page');
        if (savedPage) setCurrentPage(savedPage);
    }, []);

    useEffect(() => {
        if (currentPage === 'analytics') {
            api.getSkillGapAnalysis()
                .then(res => {
                    const colors: Record<string, string> = {
                        "Frontend": "var(--neon-emerald)",
                        "Backend": "var(--neon-cyan)",
                        "Cloud": "var(--neon-amber)",
                        "AI/ML": "var(--neon-violet)",
                        "Database": "var(--neon-rose)",
                        "Soft Skills": "var(--neon-emerald)",
                        "Tools": "var(--neon-cyan)"
                    };
                    if (res && res.categories) {
                        const mapped = res.categories
                            .filter((c: any) => c.name !== "General")
                            .map((c: any) => ({
                                name: c.name,
                                val: c.level,
                                col: colors[c.name] || 'var(--neon-emerald)'
                            }));
                        if (mapped.length > 0) setCompetencies(mapped);
                    }
                })
                .catch(err => console.error(err));
        }
    }, [currentPage]);

    const changePage = (page: string) => {
        setCurrentPage(page);
        localStorage.setItem('nexus_page', page);
        setIsSearchOpen(false);
    };

    // --- UI Helpers ---
    const showToast = useCallback((message: string, type = 'success') => {
        const id = Date.now();
        setToasts(prev => [...prev, { id, message, type }]);
        setTimeout(() => {
            setToasts(prev => prev.filter(t => t.id !== id));
        }, 3000);
    }, []);

    const confirmLogout = () => {
        setModal({
            title: 'Sign Out',
            message: 'Are you sure you want to sign out of your account?',
            confirmText: 'Sign Out',
            onConfirm: () => {
                setModal(null);
                logout();
            }
        });
    };

    // Result states
    const [fileInfo, setFileInfo] = useState({ name: '', meta: '' });
    const [score, setScore] = useState(0);
    const [atsRate, setAtsRate] = useState(0);
    const [skillsCount, setSkillsCount] = useState(0);
    const [actionsCount, setActionsCount] = useState(0);

    // Detailed Breakdown
    const [breakdown, setBreakdown] = useState([
        { id: 'b1', name: 'ATS Compatibility', score: 0, delay: 550, color1: '#10b981', color2: '#10fada' },
        { id: 'b2', name: 'Experience Level', score: 0, delay: 660, color1: '#0ea5e9', color2: '#06eeff' },
        { id: 'b3', name: 'Formatting', score: 0, delay: 770, color1: '#6366f1', color2: '#8b5cf6' },
        { id: 'b4', name: 'Keyword Match', score: 0, delay: 880, color1: '#d97706', color2: '#fbbf24' },
        { id: 'b5', name: 'Impact Metrics', score: 0, delay: 990, color1: '#e11d48', color2: '#ff2d7e' },
        { id: 'b6', name: 'Skill Density', score: 0, delay: 1100, color1: '#10b981', color2: '#6ee7b7' }
    ]);

    // Skills
    const [skillsFound, setSkillsFound] = useState<string[]>([]);
    const [skillsMissing, setSkillsMissing] = useState<string[]>([]);
    const [skillsSuggested, setSkillsSuggested] = useState<string[]>([]);

    // Actions
    const [actions, setActions] = useState<any[]>([]);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const wsRef = useRef<WebSocket | null>(null);

    useEffect(() => {
        if (!isLoading && !user) {
            router.replace("/login");
        } else if (user) {
            // Establish WebSocket connection for real-time progress
            const ws = new WebSocket(`${WS_BASE_URL}/resume/ws/progress/${user.id}`);
            ws.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    if (data.progress !== undefined) setUploadProgress(data.progress);
                    if (data.stage !== undefined) setUploadStage(data.stage);
                } catch (e) {
                    console.error("Failed to parse WS message", e);
                }
            };
            wsRef.current = ws;

            return () => {
                ws.close();
            };
        }
    }, [user, isLoading, router]);

    const easeCount = (from: number, to: number, dur: number, setter: (val: number) => void) => {
        const start = performance.now();
        const step = (now: number) => {
            const p = Math.min((now - start) / dur, 1);
            const e = 1 - Math.pow(1 - p, 3);
            setter(Math.round(from + (to - from) * e));
            if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    };

    const showResult = useCallback((apiData: any) => {
        setFileInfo(apiData.fileInfo || { name: 'Resume Attached', meta: 'Analyzed successfully.' });

        setIsResult(true);
        setIsUploading(false);

        // Update arrays right away
        setSkillsFound(apiData.skills?.found || []);
        setSkillsMissing(apiData.skills?.missing || []);
        setSkillsSuggested(apiData.skills?.suggested || []);
        setActions(apiData.actions || []);

        const newBreakdown = apiData.scores?.breakdown || [];
        // Map backend scores to state breakdown array while keeping the delays
        setBreakdown(prev => prev.map(p => {
            const match = newBreakdown.find((b: any) => b.id === p.id);
            return match ? { ...p, score: match.score, name: match.name } : p;
        }));

        const targetOverall = apiData.scores?.overall || 0;
        const targetAts = apiData.scores?.ats || 0;
        const targetSkillsCount = Object.values(apiData.skills || {}).flat().length;
        const targetActionsCount = (apiData.actions?.length || 0);

        setTimeout(() => {
            easeCount(0, targetOverall, 1800, setScore);
            easeCount(0, targetAts, 1200, setAtsRate);
            easeCount(0, targetSkillsCount, 900, setSkillsCount);
            easeCount(0, targetActionsCount, 700, setActionsCount);

            // Animate Breakdown Bars
            newBreakdown.forEach((item: any) => {
                const p = breakdown.find(b => b.id === item.id);
                if (p) {
                    setTimeout(() => {
                        const el = document.getElementById(p.id as string);
                        if (el) el.style.width = `${item.score}%`;
                    }, p.delay);
                }
            });

            // Animate Dial
            const dialEl = document.getElementById('dial-el');
            if (dialEl) {
                dialEl.style.strokeDashoffset = String(408 * (1 - (targetOverall / 100)));
            }

            const pageEl = document.querySelector('.page');
            if (pageEl) {
                pageEl.scrollTo({ top: 0, behavior: 'smooth' });
            }
        }, 200);
    }, [breakdown]);

    // Automatically fetch user's existing resume on dashboard load
    useEffect(() => {
        if (currentPage === 'overview' && user && !isResult && !isUploading) {
            api.getMyResume()
                .then(res => {
                    if (res && res.scores) {
                        showResult(res);
                    }
                })
                .catch(err => {
                    console.log("No existing resume to load or error:", err);
                });
        }
    }, [currentPage, user, isResult, isUploading, showResult]);

    const processFile = useCallback(async (file: File) => {
        setIsUploading(true);
        setUploadProgress(0);
        setUploadError('');
        setUploadStage('Initializing neural analysis…');

        const formData = new FormData();
        formData.append("file", file);

        try {
            const token = localStorage.getItem("token"); // Re-use user session auth

            // Artificial delay to let WS catch up and show the initial 0-10% states nicely if desired
            setUploadStage("Securely uploading document...");
            setUploadProgress(5);

            const response = await fetch(`${API_BASE_URL}/resume/upload`, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`
                },
                body: formData,
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.detail || "Upload failed");
            }

            const data = await response.json();

            // Slight delay before transitioning to give the "100%" progress bar a moment to show
            setTimeout(() => showResult(data), 600);

        } catch (error: any) {
            setIsUploading(false);
            setUploadProgress(0);
            setUploadError(error.message || 'Failed to upload and analyze resume.');
            console.error("File upload error:", error);
        }
    }, [showResult]);

    const resetState = useCallback(() => {
        setIsResult(false);
        setUploadProgress(0);
        setScore(0);
        setAtsRate(0);
        setSkillsCount(0);
        setActionsCount(0);
        setUploadError('');

        breakdown.forEach(b => {
            const el = document.getElementById(b.id);
            if (el) el.style.width = '0';
        });
        const dialEl = document.getElementById('dial-el');
        if (dialEl) dialEl.style.strokeDashoffset = '408';
        if (fileInputRef.current) fileInputRef.current.value = '';
    }, [breakdown]);

    const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) processFile(file);
    };

    const onDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) processFile(file);
    };

    const trigUp = () => {
        if (fileInputRef.current) fileInputRef.current.click();
    };

    useEffect(() => {
        if (isLoading || !user) return;

        const Cdot = document.getElementById('cursor-core');
        const Cring = document.getElementById('cursor-ring');
        const Cglow = document.getElementById('cursor-glow');

        if (!Cdot || !Cring || !Cglow) return;

        let mx = -200, my = -200;
        let rx = -200, ry = -200;
        let gx = -200, gy = -200;
        let ringW = 28, ringTarget = 28;
        let ringAlpha = 0.5, ringAlphaTarget = 0.5;
        let isHovering = false;
        let animationFrameId: number;

        const handleMouseMove = (e: MouseEvent) => {
            mx = e.clientX;
            my = e.clientY;
            if (Cdot) Cdot.style.transform = `translate3d(${mx - 3}px,${my - 3}px,0)`;
        };

        const handleMouseOver = (e: MouseEvent) => {
            const target = e.target as HTMLElement;
            isHovering = !!(target.closest && target.closest('button, .card, .nav-link, .action-card, .feat, .pill, .sug-item'));
        };

        const handleMouseOut = () => { isHovering = false; };
        const handleMouseDown = () => { ringTarget = 18; };
        const handleMouseUp = () => { ringTarget = isHovering ? 46 : 28; };

        document.addEventListener('mousemove', handleMouseMove, { passive: true });
        document.addEventListener('mouseover', handleMouseOver);
        document.addEventListener('mouseout', handleMouseOut);
        document.addEventListener('mousedown', handleMouseDown);
        document.addEventListener('mouseup', handleMouseUp);

        let lastTime = 0;
        const rafLoop = (time: number) => {
            const dt = Math.min(time - lastTime, 50);
            lastTime = time;

            const ft = dt / 16.67 || 1;
            const ringLerp = 1 - Math.pow(1 - 0.32, ft);
            const glowLerp = 1 - Math.pow(1 - 0.10, ft);
            const sizeLerp = 1 - Math.pow(1 - 0.18, ft);

            rx += (mx - rx) * ringLerp;
            ry += (my - ry) * ringLerp;
            gx += (mx - gx) * glowLerp;
            gy += (my - gy) * glowLerp;

            ringTarget = isHovering ? 46 : 28;
            ringAlphaTarget = isHovering ? 0.8 : 0.5;
            ringW += (ringTarget - ringW) * sizeLerp;
            ringAlpha += (ringAlphaTarget - ringAlpha) * sizeLerp;

            const rOff = ringW / 2;
            const gOff = 24;

            if (Cring) {
                Cring.style.transform = `translate3d(${rx - rOff}px,${ry - rOff}px,0)`;
                Cring.style.width = `${ringW}px`;
                Cring.style.height = `${ringW}px`;
                Cring.style.borderColor = `rgba(6,238,255,${ringAlpha})`;
            }
            if (Cglow) {
                Cglow.style.transform = `translate3d(${gx - gOff}px,${gy - gOff}px,0)`;
            }

            animationFrameId = requestAnimationFrame(rafLoop);
        };
        animationFrameId = requestAnimationFrame(rafLoop);

        // Aurora Canvas logic
        const cvs = document.getElementById('aurora') as HTMLCanvasElement;
        const ctx = cvs?.getContext('2d');
        if (!cvs || !ctx) return;

        let W = 0, H = 0;
        const orbs: any[] = [];
        const stars: any[] = [];

        const initCanvasSize = () => {
            W = cvs.width = window.innerWidth;
            H = cvs.height = window.innerHeight;
            orbs.length = 0;
            const cols = [
                { r: 14, g: 165, b: 233 }, { r: 99, g: 102, b: 241 },
                { r: 139, g: 92, b: 246 }, { r: 6, g: 182, b: 212 }, { r: 16, g: 250, b: 218 }
            ];
            for (let i = 0; i < 6; i++) {
                const c = cols[i % cols.length];
                orbs.push({
                    x: Math.random() * W, y: Math.random() * H,
                    vx: (Math.random() - .5) * .18, vy: (Math.random() - .5) * .18,
                    r: Math.random() * 180 + 120,
                    opacity: Math.random() * .06 + .03,
                    col: `${c.r},${c.g},${c.b}`,
                    phase: Math.random() * Math.PI * 2
                });
            }
        };

        for (let i = 0; i < 70; i++) stars.push({
            x: Math.random() * 4000, y: Math.random() * 3000,
            r: Math.random() * 1.1 + .2, a: Math.random(),
            va: (Math.random() - .5) * .003,
            col: [`rgba(14,165,233,`, `rgba(99,102,241,`, `rgba(6,238,255,`][Math.floor(Math.random() * 3)]
        });

        initCanvasSize();
        window.addEventListener('resize', initCanvasSize);

        let auroraFrameId: number;
        const drawAurora = () => {
            if (!ctx) return;
            ctx.clearRect(0, 0, W, H);

            orbs.forEach(o => {
                o.x += o.vx; o.y += o.vy; o.phase += .004;
                if (o.x < -o.r) o.x = W + o.r; if (o.x > W + o.r) o.x = -o.r;
                if (o.y < -o.r) o.y = H + o.r; if (o.y > H + o.r) o.y = -o.r;
                const alpha = o.opacity * (0.8 + 0.4 * Math.sin(o.phase));
                const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
                g.addColorStop(0, `rgba(${o.col},${alpha})`);
                g.addColorStop(1, `rgba(${o.col},0)`);
                ctx.fillStyle = g; ctx.beginPath();
                ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
            });

            for (let i = 0; i < stars.length; i++) {
                const a = stars[i];
                for (let j = i + 1; j < stars.length; j++) {
                    const b = stars[j];
                    const dx = a.x - b.x, dy = a.y - b.y, d = Math.sqrt(dx * dx + dy * dy);
                    if (d < 140) {
                        ctx.beginPath();
                        ctx.strokeStyle = `rgba(14,165,233,${.07 * (1 - d / 140)})`;
                        ctx.lineWidth = .5;
                        ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
                    }
                }
            }

            stars.forEach(s => {
                s.x += .12; s.y += .06; s.a += s.va;
                if (s.x > W) s.x = 0; if (s.y > H) s.y = 0;
                const a = .25 + .22 * Math.sin(s.a);
                ctx.beginPath(); ctx.arc(s.x % W, s.y % H, s.r, 0, Math.PI * 2);
                ctx.fillStyle = s.col + a + ')'; ctx.fill();
            });

            auroraFrameId = requestAnimationFrame(drawAurora);
        };
        drawAurora();

        // Clock
        const clockEl = document.getElementById('clock');
        let clockInt: ReturnType<typeof setInterval>;
        const tick = () => {
            const n = new Date();
            const dStr = n.toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' });
            const tStr = n.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            if (clockEl) clockEl.textContent = `${dStr} · ${tStr}`;
        };
        tick();
        clockInt = setInterval(tick, 1000);

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseover', handleMouseOver);
            document.removeEventListener('mouseout', handleMouseOut);
            document.removeEventListener('mousedown', handleMouseDown);
            document.removeEventListener('mouseup', handleMouseUp);
            cancelAnimationFrame(animationFrameId);
            cancelAnimationFrame(auroraFrameId);
            clearInterval(clockInt);
            window.removeEventListener('resize', initCanvasSize);
        };
    }, [isLoading, user]);

    if (isLoading) {
        return (
            <div style={{
                minHeight: '100vh',
                background: '#060b18',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'column',
                gap: '16px',
                color: '#e8eeff',
                fontFamily: 'var(--font-outfit)',
            }}>
                <div style={{
                    width: '40px', height: '40px',
                    border: '3px solid rgba(79,141,255,0.2)',
                    borderTop: '3px solid #4f8dff',
                    borderRadius: '50%',
                    animation: 'spin 0.8s linear infinite',
                }} />
                <p style={{ opacity: 0.6, fontSize: '0.9rem' }}>Loading your profile...</p>
                <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </div>
        );
    }

    if (!user) return null;

    return (
        <div className="nexus-dashboard">
            <div id="cursor-core"></div>
            <div id="cursor-ring"></div>
            <div id="cursor-glow"></div>

            <canvas id="aurora"></canvas>

            <div className="shell">
                <aside className="sidebar">
                    <div className="sb-top">
                        <div className="brand-mark">
                            <div className="brand-mark-border"></div>
                            <div className="brand-mark-bg"></div>
                            <div className="brand-mark-shine"></div>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" style={{ position: 'relative', zIndex: 1 }}>
                                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                            </svg>
                        </div>
                        <div>
                            <div className="brand-name">AetherHire</div>
                            <div className="brand-sub">AI Intelligence</div>
                        </div>
                    </div>

                    <div className="sb-nav">
                        <div className="nav-section">
                            <div className="nav-section-label">Workspace</div>
                            <div className={`nav-link ${currentPage === 'overview' ? 'active' : ''}`} onClick={() => changePage('overview')}>
                                <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>
                                Overview
                            </div>
                            <div className={`nav-link ${currentPage === 'resumes' ? 'active' : ''}`} onClick={() => changePage('resumes')}>
                                <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414A1 1 0 0119 9.414V19a2 2 0 01-2 2z" /></svg>
                                Resumes
                                <span className="nav-badge badge-blue">3</span>
                            </div>
                            <div className={`nav-link ${currentPage === 'coach' ? 'active' : ''}`} onClick={() => changePage('coach')}>
                                <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>
                                AI Coach
                            </div>
                            <div className={`nav-link ${currentPage === 'analytics' ? 'active' : ''}`} onClick={() => changePage('analytics')}>
                                <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                                Analytics
                            </div>
                            <div className={`nav-link ${currentPage === 'jobs' ? 'active' : ''}`} onClick={() => changePage('jobs')}>
                                <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                                Job Board
                                <span className="nav-badge badge-amber">4</span>
                            </div>
                        </div>
                        <div className="nav-section">
                            <div className="nav-section-label">Account</div>
                            <div className={`nav-link ${currentPage === 'profile' ? 'active' : ''}`} onClick={() => changePage('profile')}>
                                <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                                Profile
                            </div>
                            <div className={`nav-link ${currentPage === 'settings' ? 'active' : ''}`} onClick={() => changePage('settings')}>
                                <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><circle cx="12" cy="12" r="3" /></svg>
                                Settings
                            </div>
                        </div>
                    </div>



                    <div className="sb-footer">
                        <div className="user-row">
                            <div className="avatar-wrap">
                                <div className="avatar-ring">{(user.full_name?.charAt(0) || 'U').toUpperCase()}</div>
                                <div className="avatar-status"></div>
                            </div>
                            <div className="user-info">
                                <div className="user-name">{user.full_name}</div>
                                <div className="user-meta">{user.role || 'user'} · #{user.id?.toString().slice(0, 4) || '001'} · online</div>
                            </div>
                            <button className="user-exit" onClick={logout} title="Logout">
                                <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                            </button>
                        </div>
                    </div>
                </aside>

                <div className="main">
                    <header className="topbar">
                        <div className="tb-left">
                            <div className="tb-title">
                                {currentPage === 'overview' && 'Resume Intelligence'}
                                {currentPage === 'resumes' && 'My Resumes'}
                                {currentPage === 'coach' && 'AI Interview Coach'}
                                {currentPage === 'analytics' && 'Analytics & Performance'}
                                {currentPage === 'jobs' && 'Job Board Match'}
                                {currentPage === 'profile' && 'User Profile'}
                                {currentPage === 'settings' && 'Platform Settings'}
                            </div>
                            <div className="tb-sub">
                                <div className="live-indicator"><span className="live-dot"></span> Live</div>
                                <span id="clock">—</span>
                                · System Default
                            </div>
                        </div>
                        <div className="tb-right">
                            <button className="btn btn-icon notif-wrap" onClick={() => setIsNotifOpen(!isNotifOpen)}>
                                <svg width="15" height="15" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                                <div className="notif-pip"></div>
                            </button>
                            <button className="btn btn-ghost" onClick={() => setIsSearchOpen(true)}>
                                <svg width="13" height="13" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>
                                Search
                            </button>
                            <button className="btn btn-primary" onClick={trigUp}>
                                <svg width="13" height="13" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5"><path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                                Analyze Resume
                            </button>
                            <input type="file" id="fi" ref={fileInputRef} accept=".pdf,.doc,.docx" onChange={handleFile} />
                        </div>
                    </header>

                    <div className="page">
                        {/* 1. OVERVIEW PAGE */}
                        <div className={`nexus-page ${currentPage === 'overview' ? 'active-page' : ''}`}>
                            {!isResult ? (
                                <div id="state-empty">
                                    <div className="hero card">
                                        <div className="hero-eyebrow"><span className="hero-eyebrow-dot"></span>AI Engine Ready</div>
                                        <h1 className="hero-h">Your career, elevated by<br /><span className="gradient-word">artificial intelligence</span></h1>
                                        <p className="hero-p">Upload your resume and receive a comprehensive AI analysis — ATS scoring, skill intelligence, keyword optimization, and a prioritized roadmap to get you hired faster.</p>
                                        <div className="hero-visual">
                                            <div className="hero-grid">
                                                {[...Array(9)].map((_, i) => <div key={i} className="hero-grid-cell"></div>)}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="metrics-locked">
                                        <div className="metric-lock card">
                                            <div className="ml-top"><div className="ml-icon" style={{ background: 'rgba(14,165,233,0.1)' }}>📊</div><span className="ml-lock">🔒</span></div>
                                            <div className="ml-val">—</div><div className="ml-label">AI Score</div>
                                        </div>
                                        <div className="metric-lock card">
                                            <div className="ml-top"><div className="ml-icon" style={{ background: 'rgba(16,250,218,0.1)' }}>🎯</div><span className="ml-lock">🔒</span></div>
                                            <div className="ml-val">—</div><div className="ml-label">ATS Pass Rate</div>
                                        </div>
                                        <div className="metric-lock card">
                                            <div className="ml-top"><div className="ml-icon" style={{ background: 'rgba(139,92,246,0.1)' }}>💡</div><span className="ml-lock">🔒</span></div>
                                            <div className="ml-val">—</div><div className="ml-label">Skills Found</div>
                                        </div>
                                        <div className="metric-lock card">
                                            <div className="ml-top"><div className="ml-icon" style={{ background: 'rgba(251,191,36,0.1)' }}>⚡</div><span className="ml-lock">🔒</span></div>
                                            <div className="ml-val">—</div><div className="ml-label">Quick Wins</div>
                                        </div>
                                    </div>

                                    <div className={`drop-zone card ${isDragOver ? 'over' : ''}`} id="dz"
                                        onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                                        onDragLeave={() => setIsDragOver(false)}
                                        onDrop={onDrop}>
                                        <div className="orb-system">
                                            <div className="orb-r2"></div>
                                            <div className="orb-r1"></div>
                                            <div className="orb-core">📄</div>
                                        </div>
                                        <div className="drop-h">Drop your resume here</div>
                                        <div className="drop-p">Drag & drop or click to upload · Full AI analysis in seconds</div>
                                        <button className="btn-drop" onClick={trigUp}>
                                            <svg width="16" height="16" fill="none" stroke="white" viewBox="0 0 24 24" strokeWidth="2.5"><path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                                            Choose File to Analyze
                                        </button>
                                        <div className="drop-formats">
                                            <span className="fmt">PDF</span><span className="fmt">DOC</span><span className="fmt">DOCX</span>
                                            <span className="fmt-note">· Max 10 MB</span>
                                        </div>
                                        {uploadError && <div style={{ color: 'var(--neon-rose)', marginTop: '8px', fontSize: '0.85rem' }}>{uploadError}</div>}
                                        <div className="drop-progress" id="dp" style={{ display: isUploading ? 'block' : 'none' }}>
                                            <div className="dp-bar"><div className="dp-fill" id="dpf" style={{ width: `${uploadProgress}%` }}></div></div>
                                            <div className="dp-status" id="dps" style={{ display: isUploading ? 'block' : 'none' }}>{uploadStage}</div>
                                        </div>
                                    </div>

                                    <div className="feat-strip">
                                        <div className="feat card">
                                            <div className="feat-ic" style={{ background: 'rgba(14,165,233,0.1)' }}>🤖</div>
                                            <h3>Multi-Model AI Scoring</h3>
                                            <p>6-dimension deep analysis — content quality, ATS compatibility, keyword density, formatting, impact metrics, and readability.</p>
                                        </div>
                                        <div className="feat card">
                                            <div className="feat-ic" style={{ background: 'rgba(16,250,218,0.1)' }}>🎯</div>
                                            <h3>ATS Intelligence</h3>
                                            <p>Check your resume against 50+ ATS systems used by top companies. See exactly what fails and how to fix it.</p>
                                        </div>
                                        <div className="feat card">
                                            <div className="feat-ic" style={{ background: 'rgba(139,92,246,0.1)' }}>⚡</div>
                                            <h3>Priority Roadmap</h3>
                                            <p>Personalized HIGH / MED / LOW action items ranked by impact on your interview rate.</p>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div id="state-result" style={{ display: 'block' }}>
                                    <svg width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }}>
                                        <defs>
                                            <linearGradient id="dialGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                                                <stop offset="0%" stopColor="#8b5cf6" />
                                                <stop offset="40%" stopColor="#0ea5e9" />
                                                <stop offset="100%" stopColor="#06eeff" />
                                            </linearGradient>
                                        </defs>
                                    </svg>

                                    <div className="confirm-banner">
                                        <div className="cb-icon">📄</div>
                                        <div className="cb-text">
                                            <div className="cb-name" id="cb-name">{fileInfo.name}</div>
                                            <div className="cb-meta" id="cb-meta">{fileInfo.meta}</div>
                                        </div>
                                        <div className="cb-chip">✓ Complete</div>
                                        <button className="cb-reset" onClick={resetState}>↩ Change</button>
                                    </div>

                                    <div className="score-row">
                                        <div className="dial-card card">
                                            <div className="dial-svg-wrap">
                                                <svg viewBox="0 0 148 148">
                                                    <circle className="dial-bg" cx="74" cy="74" r="64" />
                                                    <circle className="dial-fg" id="dial-el" cx="74" cy="74" r="64" />
                                                </svg>
                                                <div className="dial-center">
                                                    <div className="dial-num" id="dial-num">{score}</div>
                                                    <div className="dial-of">/100</div>
                                                </div>
                                            </div>
                                            <div className="dial-label">Overall Score</div>
                                            {score >= 80 ? (
                                                <div className="dial-grade" style={{ background: 'rgba(16,250,218,0.1)', border: '1px solid rgba(16,250,218,0.2)', color: 'var(--neon-emerald)' }}>✦ Excellent</div>
                                            ) : score >= 60 ? (
                                                <div className="dial-grade" style={{ background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.2)', color: 'var(--neon-amber)' }}>✦ Good</div>
                                            ) : (
                                                <div className="dial-grade" style={{ background: 'rgba(225,29,72,0.1)', border: '1px solid rgba(225,29,72,0.2)', color: 'var(--neon-rose)' }}>✦ Needs Work</div>
                                            )}
                                        </div>

                                        <div className="breakdown-panel card">
                                            <div className="panel-hd">
                                                <div className="panel-title">
                                                    <div className="panel-indicator" style={{ background: 'var(--neon-cyan)', boxShadow: '0 0 10px var(--neon-cyan)' }}></div>
                                                    Score Breakdown
                                                </div>
                                                <div className="panel-link">Full Report →</div>
                                            </div>
                                            {breakdown.map((b) => (
                                                <div className="brow" key={b.id}>
                                                    <div className="brow-meta">
                                                        <span className="brow-name">{b.name}</span>
                                                        <span className="brow-pct" style={{ color: b.color1 }}>{b.score}%</span>
                                                    </div>
                                                    <div className="brow-track">
                                                        <div className="brow-fill" id={b.id} style={{ background: `linear-gradient(90deg,${b.color1},${b.color2})`, width: '0%' }}></div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="live-grid">
                                        <div className="live-card lc1 card">
                                            <div className="lc-inner">
                                                <div className="lc-top">
                                                    <div className="lc-icon" style={{ background: 'rgba(14,165,233,0.1)' }}>🎯</div>
                                                    {atsRate >= 80 ? <div className="lc-badge badge-green">↑ Passing</div> : <div className="lc-badge badge-warn">! Review</div>}
                                                </div>
                                                <div className="lc-val" id="v-ats">{atsRate}%</div>
                                                <div className="lc-label">ATS Compatibility</div>
                                                <div className="sparkline">
                                                    <svg viewBox="0 0 160 44" preserveAspectRatio="none">
                                                        <defs><linearGradient id="sg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0ea5e9" stopOpacity=".3" /><stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" /></linearGradient></defs>
                                                        <polygon fill="url(#sg1)" points="0,44 0,32 22,26 44,30 66,19 88,22 110,12 132,8 154,4 160,6 160,44" />
                                                        <polyline fill="none" stroke="#0ea5e9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points="0,32 22,26 44,30 66,19 88,22 110,12 132,8 154,4 160,6" />
                                                        <circle cx="160" cy="6" r="4" fill="#06eeff" style={{ filter: 'drop-shadow(0 0 6px #06eeff)' }} />
                                                    </svg>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="live-card lc2 card">
                                            <div className="lc-inner">
                                                <div className="lc-top">
                                                    <div className="lc-icon" style={{ background: 'rgba(16,250,218,0.1)' }}>💼</div>
                                                    {skillsCount > 5 ? <div className="lc-badge badge-green">↑ Strong</div> : <div className="lc-badge badge-warn">! Add Skills</div>}
                                                </div>
                                                <div className="lc-val" id="v-skills">{skillsCount}</div>
                                                <div className="lc-label">Skills Detected</div>
                                                <div className="sparkline">
                                                    <svg viewBox="0 0 160 44" preserveAspectRatio="none">
                                                        <defs><linearGradient id="sg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#10fada" stopOpacity=".3" /><stop offset="100%" stopColor="#10fada" stopOpacity="0" /></linearGradient></defs>
                                                        <polygon fill="url(#sg2)" points="0,44 0,38 22,32 44,25 66,20 88,15 110,10 132,6 154,3 160,2 160,44" />
                                                        <polyline fill="none" stroke="#10fada" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points="0,38 22,32 44,25 66,20 88,15 110,10 132,6 154,3 160,2" />
                                                        <circle cx="160" cy="2" r="4" fill="#10fada" style={{ filter: 'drop-shadow(0 0 6px #10fada)' }} />
                                                    </svg>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="live-card lc3 card">
                                            <div className="lc-inner">
                                                <div className="lc-top">
                                                    <div className="lc-icon" style={{ background: 'rgba(251,191,36,0.1)' }}>⚡</div>
                                                    <div className="lc-badge badge-warn">! Action</div>
                                                </div>
                                                <div className="lc-val" id="v-actions">{actionsCount}</div>
                                                <div className="lc-label">Priority Actions</div>
                                                <div className="sparkline">
                                                    <svg viewBox="0 0 160 44" preserveAspectRatio="none">
                                                        <defs><linearGradient id="sg3" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#fbbf24" stopOpacity=".3" /><stop offset="100%" stopColor="#fbbf24" stopOpacity="0" /></linearGradient></defs>
                                                        <polygon fill="url(#sg3)" points="0,44 0,14 22,20 44,12 66,22 88,16 110,24 132,14 154,18 160,16 160,44" />
                                                        <polyline fill="none" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points="0,14 22,20 44,12 66,22 88,16 110,24 132,14 154,18 160,16" />
                                                        <circle cx="160" cy="16" r="4" fill="#fbbf24" style={{ filter: 'drop-shadow(0 0 6px #fbbf24)' }} />
                                                    </svg>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="analysis-grid">
                                        <div className="analysis-card card">
                                            <div className="panel-hd">
                                                <div className="panel-title">
                                                    <div className="panel-indicator" style={{ background: 'var(--neon-emerald)', boxShadow: '0 0 10px var(--neon-emerald)' }}></div>
                                                    Skill Intelligence
                                                </div>
                                                <span style={{ fontSize: '10px', fontWeight: 800, fontFamily: "'JetBrains Mono',monospace", color: 'var(--neon-emerald)' }}>{skillsFound.length} found</span>
                                            </div>
                                            <div className="skill-sec-label">✓ Confirmed</div>
                                            <div className="pill-cluster">
                                                {skillsFound.map((sk: string, i: number) => <span key={i} className="pill p-found">{sk}</span>)}
                                                {skillsFound.length === 0 && <span className="pill" style={{ opacity: 0.5 }}>None detected</span>}
                                            </div>
                                            <div className="skill-sec-label">⚠ Missing — High Demand</div>
                                            <div className="pill-cluster">
                                                {skillsMissing.map((sk: string, i: number) => <span key={i} className="pill p-miss">{sk}</span>)}
                                                {skillsMissing.length === 0 && <span className="pill" style={{ opacity: 0.5 }}>None identified</span>}
                                            </div>
                                            <div className="skill-sec-label">💡 Add These</div>
                                            <div className="pill-cluster">
                                                {skillsSuggested.map((sk: string, i: number) => <span key={i} className="pill p-sug">{sk}</span>)}
                                                {skillsSuggested.length === 0 && <span className="pill" style={{ opacity: 0.5 }}>None identified</span>}
                                            </div>
                                        </div>

                                        <div className="analysis-card card">
                                            <div className="panel-hd">
                                                <div className="panel-title">
                                                    <div className="panel-indicator" style={{ background: 'var(--neon-amber)', boxShadow: '0 0 10px var(--neon-amber)' }}></div>
                                                    Improvement Roadmap
                                                </div>
                                                <span style={{ fontSize: '10px', fontWeight: 800, fontFamily: "'JetBrains Mono',monospace", color: 'var(--neon-amber)' }}>{actions.length} items</span>
                                            </div>
                                            <div className="sug-list">
                                                {actions.map((act: any, i: number) => (
                                                    <div className="sug-item" key={i}>
                                                        <div className="sug-ic" style={{ background: 'rgba(255,45,126,0.1)' }}>{act.icon || '📝'}</div>
                                                        <div className="sug-body">
                                                            <strong>{act.title}</strong> — {act.desc}
                                                        </div>
                                                        <div className={`prio p${act.prio?.toLowerCase().charAt(0) || 'm'}`} style={{ color: act.color }}>{act.prio}</div>
                                                    </div>
                                                ))}
                                                {actions.length === 0 && <div className="sug-item"><div className="sug-body" style={{ opacity: 0.7 }}>No urgent actions identified. Your resume looks great!</div></div>}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="action-strip">
                                        <div className="action-card card">
                                            <div className="ac-icon" style={{ background: 'rgba(139,92,246,0.12)' }}>🎯</div>
                                            <div className="ac-body"><h3>Launch Interview Coach</h3><p>AI questions tailored to your resume skills and target role.</p></div>
                                            <div className="ac-arrow">↗</div>
                                        </div>
                                        <div className="action-card card">
                                            <div className="ac-icon" style={{ background: 'rgba(14,165,233,0.12)' }}>📥</div>
                                            <div className="ac-body"><h3>Download Full Report</h3><p>Complete PDF with all scores, gaps, and improvement plan.</p></div>
                                            <div className="ac-arrow">↗</div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* 2. RESUMES PAGE */}
                        <div className={`nexus-page ${currentPage === 'resumes' ? 'active-page' : ''}`}>
                            <div className="page-top">
                                <h1 className="page-title">My Resumes <span className="page-count">{myResumes.length}</span></h1>
                                <button className="btn btn-primary" onClick={() => {
                                    changePage('overview');
                                    trigUp();
                                }}>
                                    <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5"><path d="M12 4v16m8-8H4" /></svg>
                                    New Analysis
                                </button>
                            </div>
                            <div className="resume-grid">
                                {resumesLoading && (
                                    <div style={{ color: 'var(--muted)', padding: '32px', textAlign: 'center' }}>Loading your resumes...</div>
                                )}
                                {!resumesLoading && myResumes.length === 0 && (
                                    <div style={{ color: 'var(--muted)', padding: '32px', textAlign: 'center' }}>No resumes uploaded yet. Upload one to get started.</div>
                                )}
                                {myResumes.map((res: any, i: number) => (
                                    <div className="resume-card" key={res.id || i} onClick={() => changePage('overview')}>
                                        <div className="rc-top">
                                            <div>
                                                <div className="rc-name">
                                                    <svg width="14" height="14" fill="none" stroke="var(--neon-cyan)" viewBox="0 0 24 24" strokeWidth="2"><path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414A1 1 0 0119 9.414V19a2 2 0 01-2 2z" /></svg>
                                                    {res.name}
                                                </div>
                                                <div className="rc-meta">
                                                    <span>{res.created_at ? new Date(res.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</span>
                                                    · <span>{res.skill_count} skills detected</span>
                                                    · <span>ATS {res.ats_score}%</span>
                                                </div>
                                            </div>
                                            <div className="rc-score">
                                                <div className="rc-score-val" style={{ color: res.color }}>{res.score}</div>
                                                <div className="rc-score-label">{res.status}</div>
                                            </div>
                                        </div>
                                        <div className="rc-bars">
                                            {(res.breakdown || []).map((val: number, j: number) => (
                                                <div className="rc-bar" key={j}>
                                                    <div className="rc-bar-fill" style={{ width: `${Math.min(val, 100)}%`, background: res.color, opacity: 0.8 }}></div>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="rc-actions">
                                            <button className="btn btn-ghost" onClick={(e) => { e.stopPropagation(); changePage('overview'); showToast('Loading latest report...', 'info'); }}>View Report</button>
                                            <button className="btn btn-icon" style={{ color: 'var(--neon-rose)' }} onClick={(e) => {
                                                e.stopPropagation();
                                                setModal({
                                                    title: 'Delete Resume', message: `Are you sure you want to delete ${res.name}? This action cannot be undone.`,
                                                    confirmText: 'Delete', onConfirm: () => { setModal(null); showToast('Resume deleted', 'info'); }
                                                });
                                            }}>
                                                <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* 3. AI COACH PAGE */}
                        <div className={`nexus-page ${currentPage === 'coach' ? 'active-page' : ''}`}>
                            <div className="page-top" style={{ marginBottom: '16px' }}>
                                <h1 className="page-title">AI Interview Coach</h1>
                            </div>
                            <div className="coach-layout">
                                <div className="setup-panel">
                                    <div className="form-group">
                                        <label className="form-label">Target Role</label>
                                        <input type="text" className="form-input" value={coachRole} onChange={e => setCoachRole(e.target.value)} placeholder="e.g. Frontend Engineer" disabled={coachActive} />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Experience Level</label>
                                        <select className="form-select" value={coachExp} onChange={e => setCoachExp(e.target.value)} disabled={coachActive}>
                                            <option value="Entry">Entry Level</option>
                                            <option value="Mid">Mid Level</option>
                                            <option value="Senior">Senior</option>
                                            <option value="Lead">Lead / Manager</option>
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Interview Type</label>
                                        <select className="form-select" value={coachType} onChange={e => setCoachType(e.target.value)} disabled={coachActive}>
                                            <option value="Technical">Technical / Coding</option>
                                            <option value="Behavioral">Behavioral (STAR)</option>
                                            <option value="System Design">System Design</option>
                                        </select>
                                    </div>
                                    <button
                                        className={`btn ${coachActive ? 'btn-ghost' : 'btn-primary'}`}
                                        style={{ marginTop: 'auto', width: '100%' }}
                                        onClick={() => {
                                            if (coachActive) {
                                                setCoachActive(false);
                                                setCoachMessages([]);
                                            } else {
                                                setCoachActive(true);
                                                setCoachTyping(true);
                                                setTimeout(() => {
                                                    setCoachTyping(false);
                                                    setCoachMessages([{ role: 'ai', val: `Hi ${user?.full_name?.split(' ')[0] || 'there'}, I'm ready to conduct your mock interview for a ${coachExp}-level ${coachRole} position, focusing on ${coachType} aspects. Let's start with a warm-up question: Can you walk me through a recent complex project you built and how you approached its architecture?` }]);
                                                }, 1500);
                                            }
                                        }}
                                    >
                                        {coachActive ? 'End Session' : 'Start Mock Interview'}
                                    </button>
                                </div>
                                <div className="chat-panel">
                                    {!coachActive && coachMessages.length === 0 ? (
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--muted)', gap: '16px' }}>
                                            <div className="ai-orb" style={{ width: '64px', height: '64px' }}><svg width="32" height="32" fill="none" stroke="#06eeff" strokeWidth="2"><path d="M12 2a10 10 0 1010 10A10 10 0 0012 2zm0 14a4 4 0 114-4 4 4 0 01-4 4z" /></svg></div>
                                            <p>Configure your mock interview and click Start.</p>
                                        </div>
                                    ) : (
                                        <>
                                            <div className="chat-messages">
                                                {coachMessages.map((msg, i) => (
                                                    <div key={i} className={`chat-msg ${msg.role === 'ai' ? 'chat-ai' : 'chat-user'}`}>
                                                        {msg.role === 'ai' && <div className="chat-avatar">AI</div>}
                                                        {msg.val}
                                                    </div>
                                                ))}
                                                {coachTyping && (
                                                    <div className="chat-msg chat-ai">
                                                        <div className="chat-avatar">AI</div>
                                                        <div className="typing-dots"><span></span><span></span><span></span></div>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="chat-input-area">
                                                <input
                                                    type="text"
                                                    className="form-input"
                                                    style={{ flex: 1, background: 'var(--abyss)' }}
                                                    placeholder="Type your answer..."
                                                    value={coachInput}
                                                    onChange={e => setCoachInput(e.target.value)}
                                                    onKeyDown={e => {
                                                        if (e.key === 'Enter' && coachInput.trim()) {
                                                            setCoachMessages(prev => [...prev, { role: 'user', val: coachInput }]);
                                                            setCoachInput('');
                                                            setCoachTyping(true);
                                                            setTimeout(() => {
                                                                setCoachTyping(false);
                                                                setCoachMessages(prev => [...prev, { role: 'ai', val: "That's a solid answer. You highlighted the problem well. Next: How did you ensure the performance of the application under load during that project?" }]);
                                                            }, 2000);
                                                        }
                                                    }}
                                                    disabled={!coachActive || coachTyping}
                                                />
                                                <button className="btn btn-primary" style={{ padding: '12px 16px' }} disabled={!coachActive || coachTyping} onClick={() => {
                                                    if (coachInput.trim()) {
                                                        setCoachMessages(prev => [...prev, { role: 'user', val: coachInput }]);
                                                        setCoachInput('');
                                                        setCoachTyping(true);
                                                        setTimeout(() => {
                                                            setCoachTyping(false);
                                                            setCoachMessages(prev => [...prev, { role: 'ai', val: "Good explanation of your approach. Let's move on to the next topic..." }]);
                                                        }, 2000);
                                                    }
                                                }}>Send</button>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* 4. ANALYTICS PAGE */}
                        <div className={`nexus-page ${currentPage === 'analytics' ? 'active-page' : ''}`}>
                            <div className="page-top">
                                <h1 className="page-title">Analytics & Performance</h1>
                            </div>

                            <div className="analytics-row">
                                <div className="analytics-chart">
                                    <div className="chart-title">ATS Score History (Last 6 Uploads) <span className="page-count" style={{ background: 'rgba(16,250,218,0.1)', color: 'var(--neon-emerald)', borderColor: 'rgba(16,250,218,0.2)' }}>+14% Trend</span></div>
                                    <div className="chart-svg-wrap">
                                        <svg className="chart-svg" preserveAspectRatio="none" viewBox="0 0 600 200">
                                            <defs>
                                                <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="0%" stopColor="#06eeff" stopOpacity="0.4" />
                                                    <stop offset="100%" stopColor="#06eeff" stopOpacity="0" />
                                                </linearGradient>
                                            </defs>
                                            <path className="chart-area" d="M0,180 L0,140 L120,110 L240,150 L360,90 L480,60 L600,40 L600,180 Z" />
                                            {/* Grid lines */}
                                            <line className="chart-grid-line" x1="0" y1="50" x2="600" y2="50" />
                                            <line className="chart-grid-line" x1="0" y1="100" x2="600" y2="100" />
                                            <line className="chart-grid-line" x1="0" y1="150" x2="600" y2="150" />
                                            <line className="chart-grid-line" x1="0" y1="200" x2="600" y2="200" />

                                            <polyline className="chart-line" points="0,140 120,110 240,150 360,90 480,60 600,40" />

                                            <circle className="chart-point" cx="0" cy="140" r="5" />
                                            <circle className="chart-point" cx="120" cy="110" r="5" />
                                            <circle className="chart-point" cx="240" cy="150" r="5" />
                                            <circle className="chart-point" cx="360" cy="90" r="5" />
                                            <circle className="chart-point" cx="480" cy="60" r="5" />
                                            <circle className="chart-point" cx="600" cy="40" r="5" />
                                        </svg>
                                    </div>
                                </div>
                                <div className="card" style={{ background: 'var(--abyss)' }}>
                                    <div className="chart-title" style={{ margin: '28px 28px 16px', borderBottom: 'none' }}>Core Competency Radar</div>
                                    <div className="radar-wrap" style={{ padding: '0 28px 28px' }}>
                                        {competencies.map((r, i) => (
                                            <div className="radar-bar" key={i}>
                                                <div className="radar-label">{r.name}</div>
                                                <div className="radar-track">
                                                    <div className="radar-fill" style={{ width: `${r.val}%`, background: r.col }}></div>
                                                </div>
                                                <div className="radar-pct" style={{ color: r.col }}>{r.val}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="analytics-row" style={{ gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                                <div className="card" style={{ padding: '24px', background: 'var(--abyss)' }}>
                                    <div className="lc-top">
                                        <div className="lc-icon" style={{ background: 'rgba(139,92,246,0.1)' }}>💬</div>
                                    </div>
                                    <div className="lc-val" style={{ fontSize: '32px', marginTop: '12px' }}>14</div>
                                    <div className="lc-label">Mock Interviews Completed</div>
                                </div>
                                <div className="card" style={{ padding: '24px', background: 'var(--abyss)' }}>
                                    <div className="lc-top">
                                        <div className="lc-icon" style={{ background: 'rgba(16,250,218,0.1)' }}>✨</div>
                                    </div>
                                    <div className="lc-val" style={{ fontSize: '32px', marginTop: '12px' }}>124</div>
                                    <div className="lc-label">Total Skills Verified</div>
                                </div>
                                <div className="card" style={{ padding: '24px', background: 'var(--abyss)' }}>
                                    <div className="lc-top">
                                        <div className="lc-icon" style={{ background: 'rgba(251,191,36,0.1)' }}>🏆</div>
                                    </div>
                                    <div className="lc-val" style={{ fontSize: '32px', marginTop: '12px' }}>Top 5%</div>
                                    <div className="lc-label">Ranking in role (Frontend)</div>
                                </div>
                            </div>
                        </div>

                        {/* 5. JOB BOARD PAGE */}
                        <div className={`nexus-page ${currentPage === 'jobs' ? 'active-page' : ''}`}>
                            <div className="page-top">
                                <h1 className="page-title">Job Board Matches <span className="page-count" style={{ background: 'rgba(251,191,36,0.1)', color: 'var(--neon-amber)', borderColor: 'rgba(251,191,36,0.2)' }}>{recommendedJobs.filter(j => j.match_percentage >= 75).length} High Matches</span></h1>
                            </div>
                            <div className="jobs-top">
                                <div className="jobs-search">
                                    <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>
                                    <input type="text" placeholder="Search roles, cities, companies..." />
                                </div>
                                <div className="jobs-filters">
                                    {['All', 'High Match', 'Remote', 'Saved'].map(f => (
                                        <button key={f} className={`filter-chip ${jobFilter === f ? 'active' : ''}`} onClick={() => setJobFilter(f)}>{f}</button>
                                    ))}
                                </div>
                            </div>
                            <div className="job-grid">
                                {recommendedJobs.length === 0 && (
                                    <div style={{ color: 'var(--muted)', padding: '32px', textAlign: 'center', gridColumn: '1/-1' }}>
                                        No job matches yet. Upload a resume to get live personalised recommendations.
                                    </div>
                                )}
                                {recommendedJobs
                                    .filter(job => {
                                        if (jobFilter === 'High Match') return job.match_percentage >= 75;
                                        if (jobFilter === 'Saved') return savedJobs.includes(job.job_id);
                                        if (jobFilter === 'Remote') return (job.location || '').toLowerCase().includes('remote');
                                        return true;
                                    })
                                    .map((job: any) => {
                                        const isHighMatch = job.match_percentage >= 75;
                                        const matchColor = isHighMatch ? 'var(--neon-emerald)' : 'var(--neon-amber)';
                                        const matchBg = isHighMatch ? 'rgba(16,250,218,0.1)' : 'rgba(251,191,36,0.1)';
                                        const matchBorder = isHighMatch ? 'rgba(16,250,218,0.2)' : 'rgba(251,191,36,0.2)';
                                        const srcColor = job.source === 'RemoteOK' ? 'var(--neon-cyan)'
                                            : job.source === 'Arbeitnow' ? 'var(--neon-emerald)'
                                                : 'var(--muted)';
                                        return (
                                            <div className="job-card" key={job.job_id}>
                                                <div className="job-header">
                                                    <div className="job-logo">{(job.title || 'J').charAt(0).toUpperCase()}</div>
                                                    <div style={{ flex: 1 }}>
                                                        <div className="job-title">{job.title}</div>
                                                        <div className="job-company">
                                                            {job.company || 'Company'}
                                                            {job.source && (
                                                                <span style={{ marginLeft: '8px', fontSize: '10px', color: srcColor, background: 'rgba(255,255,255,0.05)', padding: '1px 6px', borderRadius: '4px', border: `1px solid ${srcColor}40` }}>
                                                                    {job.source}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="job-match" style={{ color: matchColor, background: matchBg, borderColor: matchBorder }}>
                                                        {Math.round(job.match_percentage)}% Match
                                                    </div>
                                                </div>
                                                <div className="job-meta-row">
                                                    {job.location && (
                                                        <span>
                                                            <svg width="12" height="12" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2" style={{ marginRight: '3px', verticalAlign: '-1px' }}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" /><circle cx="12" cy="10" r="3" /></svg>
                                                            {job.location}
                                                        </span>
                                                    )}
                                                    {job.salary && <span>💰 {job.salary}</span>}
                                                    <span>Semantic {Math.round(job.semantic_score || 0)}%</span>
                                                    <span>Skills {Math.round(job.skill_overlap_score || 0)}%</span>
                                                </div>
                                                <div className="job-tags">
                                                    {(job.missing_skills || []).slice(0, 3).map((s: string, i: number) => (
                                                        <span key={i} className="filter-chip tag-miss">× {s}</span>
                                                    ))}
                                                    {(job.missing_skills || []).length === 0 && (
                                                        <span className="filter-chip tag-match">✓ All skills matched!</span>
                                                    )}
                                                </div>
                                                <div className="job-actions">
                                                    <button className={`btn-save-job ${savedJobs.includes(job.job_id) ? 'saved' : ''}`} onClick={(e) => {
                                                        e.stopPropagation();
                                                        if (savedJobs.includes(job.job_id)) {
                                                            setSavedJobs(prev => prev.filter(id => id !== job.job_id));
                                                            showToast('Job removed from saved', 'info');
                                                        } else {
                                                            setSavedJobs(prev => [...prev, job.job_id]);
                                                            showToast('Job saved!', 'success');
                                                        }
                                                    }}>
                                                        <svg width="16" height="16" fill={savedJobs.includes(job.job_id) ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5"><path d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" /></svg>
                                                    </button>
                                                    {job.url ? (
                                                        <a href={job.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                                            Apply Now ↗
                                                        </a>
                                                    ) : (
                                                        <button className="btn btn-primary" onClick={() => showToast('Application process started.', 'success')}>Apply with AetherHire</button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                            </div>
                        </div>



                        {/* 6. PROFILE PAGE */}
                        <div className={`nexus-page ${currentPage === 'profile' ? 'active-page' : ''}`}>
                            <div className="page-top">
                                <h1 className="page-title">User Profile</h1>
                            </div>
                            <div className="profile-layout">
                                <div className="prof-card">
                                    <div className="prof-avatar">
                                        {(user?.full_name?.charAt(0) || 'U').toUpperCase()}
                                        <div className="prof-status"></div>
                                    </div>
                                    <h2 style={{ fontSize: '20px', fontWeight: 900, color: 'var(--t0)', marginBottom: '4px' }}>{user?.full_name}</h2>
                                    <p style={{ fontSize: '13px', color: 'var(--neon-cyan)', fontWeight: 700, marginBottom: '16px' }}>{user?.email}</p>
                                    <div className="filter-chip active" style={{ margin: '0 auto 24px' }}>Premium Member</div>

                                    <div className="prof-info">
                                        <div className="prof-row"><span>User ID</span><span className="prof-val">#{user?.id?.toString().slice(0, 8) || '00A1'}</span></div>
                                        <div className="prof-row"><span>Member Since</span><span className="prof-val">Oct 2023</span></div>
                                        <div className="prof-row"><span>Resumes Analyzed</span><span className="prof-val">12</span></div>
                                    </div>
                                </div>
                                <div className="prof-form">
                                    <h3 className="set-title">Personal Information</h3>
                                    <div className="form-grid">
                                        <div className="form-group">
                                            <label className="form-label">Full Name</label>
                                            <input type="text" className="form-input" defaultValue={user?.full_name} />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Email Address</label>
                                            <input type="email" className="form-input" defaultValue={user?.email} disabled style={{ opacity: 0.5 }} />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Current Role</label>
                                            <input type="text" className="form-input" defaultValue="Frontend Engineer" />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Years of Experience</label>
                                            <select className="form-select" defaultValue="3-5 years">
                                                <option value="0-2 years">0-2 years</option>
                                                <option value="3-5 years">3-5 years</option>
                                                <option value="6-10 years">6-10 years</option>
                                                <option value="10+ years">10+ years</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                        <button className="btn btn-primary" onClick={() => showToast('Profile updated successfully', 'success')}>Save Changes</button>
                                    </div>

                                    <div className="prof-danger">
                                        <h3 className="set-title" style={{ color: 'var(--neon-rose)' }}>Danger Zone</h3>
                                        <p style={{ fontSize: '12px', color: 'var(--muted)', marginBottom: '16px' }}>Once you delete your account, there is no going back. Please be certain.</p>
                                        <button className="btn btn-ghost" style={{ color: 'var(--neon-rose)', borderColor: 'rgba(225,29,72,0.3)' }} onClick={() => {
                                            setModal({
                                                title: 'Delete Account', message: 'Are you absolutely sure? This will permanently delete your account, all resumes, and analysis history.',
                                                confirmText: 'Permanently Delete', onConfirm: () => { setModal(null); logout(); }
                                            });
                                        }}>Delete Account</button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 7. SETTINGS PAGE */}
                        <div className={`nexus-page ${currentPage === 'settings' ? 'active-page' : ''}`}>
                            <div className="page-top">
                                <h1 className="page-title">Platform Settings</h1>
                            </div>
                            <div className="settings-layout">
                                <div className="set-section">
                                    <h3 className="set-title"><i>✧</i> Appearance</h3>
                                    <div className="set-row">
                                        <div className="set-info"><h4>Theme Mode</h4><p>Choose your preferred interface theme.</p></div>
                                        <div className="settings-radio-group">
                                            <div className="set-radio active">Dark</div>
                                            <div className="set-radio" style={{ opacity: 0.5, cursor: 'not-allowed' }}>Light (Soon)</div>
                                        </div>
                                    </div>
                                    <div className="set-row">
                                        <div className="set-info"><h4>Accent Color</h4><p>Customize the primary bioluminescent color.</p></div>
                                        <div className="color-swatches">
                                            <div className="color-swatch active" style={{ background: '#06eeff', boxShadow: '0 0 10px #06eeff' }} onClick={() => { document.documentElement.style.setProperty('--neon-cyan', '#06eeff'); showToast('Accent color updated'); }}></div>
                                            <div className="color-swatch" style={{ background: '#10fada' }} onClick={() => { document.documentElement.style.setProperty('--neon-cyan', '#10fada'); showToast('Accent color updated'); }}></div>
                                            <div className="color-swatch" style={{ background: '#8b5cf6' }} onClick={() => { document.documentElement.style.setProperty('--neon-cyan', '#8b5cf6'); showToast('Accent color updated'); }}></div>
                                            <div className="color-swatch" style={{ background: '#ec4899' }} onClick={() => { document.documentElement.style.setProperty('--neon-cyan', '#ec4899'); showToast('Accent color updated'); }}></div>
                                        </div>
                                    </div>
                                    <div className="set-row">
                                        <div className="set-info"><h4>Neural Cursor Details</h4><p>Show custom ring and glow cursor effects.</p></div>
                                        <div className="toggle on" onClick={(e) => {
                                            e.currentTarget.classList.toggle('on');
                                            const v = e.currentTarget.classList.contains('on');
                                            document.getElementById('cursor-core')!.style.display = v ? 'block' : 'none';
                                            document.getElementById('cursor-ring')!.style.display = v ? 'block' : 'none';
                                            document.getElementById('cursor-glow')!.style.display = v ? 'block' : 'none';
                                            showToast(v ? 'Cursor effects enabled' : 'Cursor effects disabled');
                                        }}></div>
                                    </div>
                                    <div className="set-row">
                                        <div className="set-info"><h4>Aurora Background</h4><p>Show particle canvas animation in background.</p></div>
                                        <div className="toggle on" onClick={(e) => {
                                            e.currentTarget.classList.toggle('on');
                                            const v = e.currentTarget.classList.contains('on');
                                            document.getElementById('aurora')!.style.opacity = v ? '1' : '0';
                                            showToast(v ? 'Background animation enabled' : 'Background animation disabled');
                                        }}></div>
                                    </div>
                                </div>

                                <div className="set-section">
                                    <h3 className="set-title"><i style={{ color: 'var(--neon-emerald)', background: 'rgba(16,250,218,0.1)' }}>⟳</i> Data & Privacy</h3>
                                    <div className="set-row">
                                        <div className="set-info"><h4>Store Resumes</h4><p>Save uploaded resumes securely to your account for history.</p></div>
                                        <div className="toggle on" onClick={(e) => e.currentTarget.classList.toggle('on')}></div>
                                    </div>
                                    <div className="set-row">
                                        <div className="set-info"><h4>Allow AI Training</h4><p>Permit anonymized data to improve our analysis models.</p></div>
                                        <div className="toggle" onClick={(e) => e.currentTarget.classList.toggle('on')}></div>
                                    </div>
                                    <div className="set-row">
                                        <div className="set-info"><h4>Data Export</h4><p>Download all your analyses, resumes, and saved jobs as JSON.</p></div>
                                        <button className="btn btn-ghost" onClick={() => showToast('Export started. Check your email.', 'success')}>Export Data</button>
                                    </div>
                                    <div className="set-row">
                                        <div className="set-info"><h4>Clear History</h4><p>Remove all analysis history without deleting account.</p></div>
                                        <button className="btn btn-ghost" style={{ color: 'var(--neon-amber)' }} onClick={() => {
                                            setModal({
                                                title: 'Clear History', message: 'This will wipe all your past resume scores and mock interview records. Are you sure?',
                                                confirmText: 'Clear All Data', onConfirm: () => { setModal(null); showToast('History cleared successfully', 'success'); }
                                            });
                                        }}>Clear Data</button>
                                    </div>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            </div>

            {/* Overlays / Portals */}
            {
                isNotifOpen && (
                    <div className="notif-dropdown">
                        <div className="notif-head">
                            <div className="notif-title">Notifications</div>
                            <div className="notif-mark-read" onClick={() => {
                                showToast('Marked all as read', 'info');
                                setTimeout(() => setIsNotifOpen(false), 300);
                            }}>Mark all read</div>
                        </div>
                        <div className="notif-item unread" onClick={() => { setIsNotifOpen(false); changePage('overview'); }}>
                            <div>Your resume <strong>Senior_Dev.pdf</strong> analysis is ready.</div>
                            <div className="notif-time">2 mins ago</div>
                        </div>
                        <div className="notif-item unread" onClick={() => { setIsNotifOpen(false); changePage('jobs'); }}>
                            <div><strong>3 new jobs</strong> match your profile.</div>
                            <div className="notif-time">1 hour ago</div>
                        </div>
                        <div className="notif-item" onClick={() => { setIsNotifOpen(false); changePage('coach'); }}>
                            <div>Mock interview summary for <strong>System Design</strong> is available.</div>
                            <div className="notif-time">Yesterday</div>
                        </div>
                    </div>
                )
            }

            {
                isSearchOpen && (
                    <div className="search-overlay" onClick={(e) => { if (e.target === e.currentTarget) setIsSearchOpen(false); }}>
                        <div className="search-input-wrap">
                            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>
                            <input type="text" autoFocus placeholder="Search anything..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
                            <button className="search-close" onClick={() => setIsSearchOpen(false)}>ESC</button>
                        </div>
                        {searchQuery.length > 0 && (
                            <div className="search-results">
                                <div className="search-result" onClick={() => changePage('resumes')}>
                                    <div className="search-result-ic">📄</div>
                                    <div className="search-result-info">
                                        <h4>{searchQuery} Resume.pdf</h4><p>Found in My Resumes</p>
                                    </div>
                                    <div className="search-result-arrow">→</div>
                                </div>
                                <div className="search-result" onClick={() => changePage('jobs')}>
                                    <div className="search-result-ic" style={{ background: 'rgba(16,250,218,0.1)', color: 'var(--neon-emerald)' }}>💼</div>
                                    <div className="search-result-info">
                                        <h4>{searchQuery} Jobs</h4><p>Search in Job Board</p>
                                    </div>
                                    <div className="search-result-arrow">→</div>
                                </div>
                            </div>
                        )}
                    </div>
                )
            }

            {
                modal && (
                    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setModal(null); }}>
                        <div className="modal-card">
                            <div className="modal-title">{modal?.title}</div>
                            <div className="modal-body">{modal?.message}</div>
                            <div className="modal-actions">
                                <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
                                <button className="btn btn-primary" style={{ background: (modal?.confirmText?.includes('Delete') || modal?.confirmText?.includes('Sign Out')) ? 'var(--neon-rose)' : 'var(--neon-cyan)', color: 'var(--abyss)' }} onClick={modal?.onConfirm}>{modal?.confirmText}</button>
                            </div>
                        </div>
                    </div>
                )
            }

            <div className="toast-container">
                {toasts.map(t => (
                    <div key={t.id} className="toast">
                        {t.type === 'success' && <svg width="16" height="16" fill="none" stroke="var(--neon-emerald)" viewBox="0 0 24 24" strokeWidth="3"><path d="M20 6L9 17l-5-5" /></svg>}
                        {t.type === 'info' && <svg width="16" height="16" fill="none" stroke="var(--neon-cyan)" viewBox="0 0 24 24" strokeWidth="2.5"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4m0-4h.01" /></svg>}
                        {t.message}
                    </div>
                ))}
            </div>

        </div >
    );
}
