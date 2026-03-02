code = '''"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import "./dashboard.css";

// Assuming you have an api helper, or we can just use NEXT_PUBLIC_API_URL or direct localhost string
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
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

    // Result states
    const [fileInfo, setFileInfo] = useState({ name: '', meta: '' });
    const [score, setScore] = useState(0);
    const [atsRate, setAtsRate] = useState(0);
    const [skillsCount, setSkillsCount] = useState(0);
    const [actionsCount, setActionsCount] = useState(0);
    
    // Detailed Breakdown
    const [breakdown, setBreakdown] = useState([
        { id: 'b1', name: 'Content Quality', score: 0, delay: 550, color1: '#10b981', color2: '#10fada' },
        { id: 'b2', name: 'ATS Compatibility', score: 0, delay: 660, color1: '#0ea5e9', color2: '#06eeff' },
        { id: 'b3', name: 'Formatting', score: 0, delay: 770, color1: '#6366f1', color2: '#8b5cf6' },
        { id: 'b4', name: 'Keyword Match', score: 0, delay: 880, color1: '#d97706', color2: '#fbbf24' },
        { id: 'b5', name: 'Impact Metrics', score: 0, delay: 990, color1: '#e11d48', color2: '#ff2d7e' },
        { id: 'b6', name: 'Readability', score: 0, delay: 1100, color1: '#10b981', color2: '#6ee7b7' }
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
        const targetSkillsCount = (apiData.skills?.found?.length || 0);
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
                {r:14,g:165,b:233},{r:99,g:102,b:241},
                {r:139,g:92,b:246},{r:6,g:182,b:212},{r:16,g:250,b:218}
            ];
            for(let i=0;i<6;i++){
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

        for(let i=0;i<70;i++) stars.push({
            x: Math.random() * 4000, y: Math.random() * 3000, 
            r: Math.random() * 1.1 + .2, a: Math.random(), 
            va: (Math.random() - .5) * .003, 
            col: [`rgba(14,165,233,`,`rgba(99,102,241,`,`rgba(6,238,255,`][Math.floor(Math.random()*3)]
        });

        initCanvasSize();
        window.addEventListener('resize', initCanvasSize);

        let auroraFrameId: number;
        const drawAurora = () => {
            if(!ctx) return;
            ctx.clearRect(0,0,W,H);

            orbs.forEach(o => {
                o.x += o.vx; o.y += o.vy; o.phase += .004;
                if(o.x < -o.r) o.x = W + o.r; if(o.x > W + o.r) o.x = -o.r;
                if(o.y < -o.r) o.y = H + o.r; if(o.y > H + o.r) o.y = -o.r;
                const alpha = o.opacity * (0.8 + 0.4 * Math.sin(o.phase));
                const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
                g.addColorStop(0, `rgba(${o.col},${alpha})`);
                g.addColorStop(1, `rgba(${o.col},0)`);
                ctx.fillStyle = g; ctx.beginPath();
                ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
            });

            for(let i=0; i<stars.length; i++){
                const a = stars[i];
                for(let j=i+1; j<stars.length; j++){
                    const b = stars[j];
                    const dx = a.x - b.x, dy = a.y - b.y, d = Math.sqrt(dx*dx + dy*dy);
                    if(d < 140) {
                        ctx.beginPath();
                        ctx.strokeStyle = `rgba(14,165,233,${.07 * (1 - d/140)})`;
                        ctx.lineWidth = .5;
                        ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
                    }
                }
            }

            stars.forEach(s => {
                s.x += .12; s.y += .06; s.a += s.va;
                if(s.x > W) s.x = 0; if(s.y > H) s.y = 0;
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
            const dStr = n.toLocaleDateString('en-IN', {weekday:'short', month:'short', day:'numeric'});
            const tStr = n.toLocaleTimeString('en-IN', {hour:'2-digit', minute:'2-digit', second:'2-digit'});
            if(clockEl) clockEl.textContent = `${dStr} · ${tStr}`;
        };
        tick();
        clockInt = setInterval(tick, 1000);

        // AI meters
        let metersFrameId: number;
        const animateMeters = () => {
            const t = Date.now();
            const vals = [
                [72 + 14 * Math.sin(t/2200), 'm1', 'm1p'],
                [65 + 18 * Math.sin(t/1800+1), 'm2', 'm2p'],
                [80 + 12 * Math.sin(t/2600+2), 'm3', 'm3p'],
            ] as const;
            
            vals.forEach(([v, bid, pid]) => {
                const pct = Math.round(v as number);
                const bar = document.getElementById(bid as string);
                const text = document.getElementById(pid as string);
                if (bar) bar.style.width = pct + '%';
                if (text) text.textContent = pct + '%';
            });
            metersFrameId = requestAnimationFrame(animateMeters);
        };
        animateMeters();

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseover', handleMouseOver);
            document.removeEventListener('mouseout', handleMouseOut);
            document.removeEventListener('mousedown', handleMouseDown);
            document.removeEventListener('mouseup', handleMouseUp);
            cancelAnimationFrame(animationFrameId);
            cancelAnimationFrame(auroraFrameId);
            cancelAnimationFrame(metersFrameId);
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
                            <div className="brand-name">NEXUS</div>
                            <div className="brand-sub">AI Intelligence</div>
                        </div>
                    </div>

                    <div className="sb-nav">
                        <div className="nav-section">
                            <div className="nav-section-label">Workspace</div>
                            <div className="nav-link active" style={{ cursor: 'none' }} onClick={resetState}>
                                <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>
                                Overview
                            </div>
                            <div className="nav-link" id="nav-res">
                                <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414A1 1 0 0119 9.414V19a2 2 0 01-2 2z" /></svg>
                                Resumes
                                <span className="nav-badge badge-blue" id="res-cnt">{isResult ? '1' : '0'}</span>
                            </div>
                            <div className="nav-link">
                                <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>
                                AI Coach
                            </div>
                            <div className="nav-link">
                                <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                                Analytics
                            </div>
                            <div className="nav-link">
                                <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                                Job Board
                                <span className="nav-badge badge-amber">4</span>
                            </div>
                        </div>
                        <div className="nav-section">
                            <div className="nav-section-label">Account</div>
                            <div className="nav-link">
                                <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                                Profile
                            </div>
                            <div className="nav-link">
                                <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><circle cx="12" cy="12" r="3" /></svg>
                                Settings
                            </div>
                        </div>
                    </div>

                    <div className="ai-core">
                        <div className="ai-status-row">
                            <div className="ai-orb">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#06eeff" strokeWidth="2.5"><path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>
                            </div>
                            <div>
                                <div className="ai-online">Neural Engine Active</div>
                                <div className="ai-desc">GPT-4o · Claude 3.5 · Ready</div>
                            </div>
                        </div>
                        <div className="ai-meters">
                            <div className="ai-meter-row">
                                <div className="ai-meter-label">Inference</div>
                                <div className="ai-meter-track"><div className="ai-meter-fill" id="m1" style={{ background: 'linear-gradient(90deg,#0ea5e9,#06eeff)' }}></div></div>
                                <div className="ai-meter-pct" id="m1p">—</div>
                            </div>
                            <div className="ai-meter-row">
                                <div className="ai-meter-label">Semantic</div>
                                <div className="ai-meter-track"><div className="ai-meter-fill" id="m2" style={{ background: 'linear-gradient(90deg,#8b5cf6,#6366f1)' }}></div></div>
                                <div className="ai-meter-pct" id="m2p">—</div>
                            </div>
                            <div className="ai-meter-row">
                                <div className="ai-meter-label">Scoring</div>
                                <div className="ai-meter-track"><div className="ai-meter-fill" id="m3" style={{ background: 'linear-gradient(90deg,#10fada,#0ea5e9)' }}></div></div>
                                <div className="ai-meter-pct" id="m3p">—</div>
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
                            <div className="tb-title">Resume Intelligence</div>
                            <div className="tb-sub">
                                <div className="live-indicator"><span className="live-dot"></span> Live</div>
                                <span id="clock">—</span>
                                · System Default
                            </div>
                        </div>
                        <div className="tb-right">
                            <button className="btn btn-icon notif-wrap" onClick={trigUp}>
                                <svg width="15" height="15" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                                <div className="notif-pip"></div>
                            </button>
                            <button className="btn btn-ghost" onClick={trigUp}>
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
                                    {uploadError && <div style={{color: 'var(--neon-rose)', marginTop: '8px', fontSize: '0.85rem'}}>{uploadError}</div>}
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
                                            {skillsFound.length === 0 && <span className="pill" style={{opacity: 0.5}}>None detected</span>}
                                        </div>
                                        <div className="skill-sec-label">⚠ Missing — High Demand</div>
                                        <div className="pill-cluster">
                                            {skillsMissing.map((sk: string, i: number) => <span key={i} className="pill p-miss">{sk}</span>)}
                                            {skillsMissing.length === 0 && <span className="pill" style={{opacity: 0.5}}>None identified</span>}
                                        </div>
                                        <div className="skill-sec-label">💡 Add These</div>
                                        <div className="pill-cluster">
                                            {skillsSuggested.map((sk: string, i: number) => <span key={i} className="pill p-sug">{sk}</span>)}
                                            {skillsSuggested.length === 0 && <span className="pill" style={{opacity: 0.5}}>None identified</span>}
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
                                                    <div className={`prio p${act.prio?.toLowerCase().charAt(0) || 'm'}`} style={{color: act.color}}>{act.prio}</div>
                                                </div>
                                            ))}
                                            {actions.length === 0 && <div className="sug-item"><div className="sug-body" style={{opacity: 0.7}}>No urgent actions identified. Your resume looks great!</div></div>}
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
                </div>
            </div>
        </div>
    );
}
'''

path = r'c:/Users/arsfa/OneDrive/Desktop/new project/ai-career-coach/ai-career-coach/frontend/app/dashboard/page.tsx'
with open(path, 'w', encoding='utf-8') as f:
    f.write(code)

print('Frontend updated successfully.')
