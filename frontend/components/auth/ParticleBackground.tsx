"use client";

import { useEffect, useRef } from "react";

export default function ParticleBackground() {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        let animationFrameId: number;
        let particles: Particle[] = [];
        let mouse = { x: -9999, y: -9999 };

        const resize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            initParticles();
        };

        class Particle {
            x: number;
            y: number;
            size: number;
            speedX: number;
            speedY: number;
            color: string;
            alpha: number;
            type: 'star' | 'dot' | 'orb';
            baseX: number;
            baseY: number;
            angle: number;
            angularSpeed: number;

            constructor() {
                this.x = Math.random() * canvas!.width;
                this.y = Math.random() * canvas!.height;
                this.baseX = this.x;
                this.baseY = this.y;
                this.angle = Math.random() * Math.PI * 2;
                this.angularSpeed = (Math.random() - 0.5) * 0.002;

                const rand = Math.random();
                if (rand < 0.6) {
                    this.type = 'star';
                    this.size = Math.random() * 1.5 + 0.5;
                    this.color = '255, 255, 255';
                    this.alpha = Math.random() * 0.3 + 0.1;
                    this.speedX = (Math.random() - 0.5) * 0.2;
                    this.speedY = (Math.random() - 0.5) * 0.2;
                } else if (rand < 0.9) {
                    this.type = 'dot';
                    this.size = Math.random() * 2 + 1.5;
                    this.color = '96, 165, 250'; // blue-400
                    this.alpha = Math.random() * 0.4 + 0.2;
                    this.speedX = (Math.random() - 0.5) * 0.5;
                    this.speedY = (Math.random() - 0.5) * 0.5;
                } else {
                    this.type = 'orb';
                    this.size = Math.random() * 8 + 4;
                    // Gradient-like colors
                    const colors = ['96, 165, 250', '167, 139, 250', '236, 72, 153'];
                    this.color = colors[Math.floor(Math.random() * colors.length)];
                    this.alpha = Math.random() * 0.3 + 0.1;
                    this.speedX = (Math.random() - 0.5) * 0.8;
                    this.speedY = (Math.random() - 0.5) * 0.8;
                }
            }

            update() {
                // Mouse interaction
                const dx = mouse.x - this.x;
                const dy = mouse.y - this.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                const forceDirectionX = dx / distance;
                const forceDirectionY = dy / distance;

                // Repel from mouse if close
                const maxDistance = 200;
                let force = 0;
                if (distance < maxDistance) {
                    force = (maxDistance - distance) / maxDistance;
                    this.speedX -= forceDirectionX * force * 0.5;
                    this.speedY -= forceDirectionY * force * 0.5;
                }

                // Natural movement
                this.angle += this.angularSpeed;
                this.x += this.speedX + Math.cos(this.angle) * 0.2;
                this.y += this.speedY + Math.sin(this.angle) * 0.2;

                // Friction
                this.speedX *= 0.98;
                this.speedY *= 0.98;

                // Wrap around screen
                if (this.x < 0 - 50) this.x = canvas!.width + 50;
                if (this.x > canvas!.width + 50) this.x = -50;
                if (this.y < 0 - 50) this.y = canvas!.height + 50;
                if (this.y > canvas!.height + 50) this.y = -50;
            }

            draw() {
                if (!ctx) return;
                ctx.beginPath();

                if (this.type === 'orb') {
                    // Glow effect for orbs
                    const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size * 2);
                    gradient.addColorStop(0, `rgba(${this.color}, ${this.alpha})`);
                    gradient.addColorStop(1, `rgba(${this.color}, 0)`);
                    ctx.fillStyle = gradient;
                    ctx.arc(this.x, this.y, this.size * 2, 0, Math.PI * 2);
                } else {
                    ctx.fillStyle = `rgba(${this.color}, ${this.alpha})`;
                    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                }

                ctx.fill();
            }
        }

        const initParticles = () => {
            particles = [];
            const particleCount = 90; // Balanced count
            for (let i = 0; i < particleCount; i++) {
                particles.push(new Particle());
            }
        };

        const animate = () => {
            if (!ctx) return;
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Draw connection lines first (LAYER 4 in prompt)
            // Only connect dots and orbs, not stars
            for (let i = 0; i < particles.length; i++) {
                const p1 = particles[i];
                if (p1.type === 'star') continue;

                for (let j = i + 1; j < particles.length; j++) {
                    const p2 = particles[j];
                    if (p2.type === 'star') continue;

                    const dx = p1.x - p2.x;
                    const dy = p1.y - p2.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);

                    if (distance < 150) {
                        ctx.beginPath();
                        const opacity = 0.15 * (1 - distance / 150);
                        ctx.strokeStyle = `rgba(96, 165, 250, ${opacity})`;
                        ctx.lineWidth = 0.5;
                        ctx.moveTo(p1.x, p1.y);
                        ctx.lineTo(p2.x, p2.y);
                        ctx.stroke();
                    }
                }
            }

            particles.forEach((particle) => {
                particle.update();
                particle.draw();
            });

            animationFrameId = requestAnimationFrame(animate);
        };

        const handleMouseMove = (e: MouseEvent) => {
            mouse.x = e.clientX;
            mouse.y = e.clientY;
        };

        window.addEventListener("resize", resize);
        window.addEventListener("mousemove", handleMouseMove);

        resize();
        animate();

        return () => {
            window.removeEventListener("resize", resize);
            window.removeEventListener("mousemove", handleMouseMove);
            cancelAnimationFrame(animationFrameId);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            className="absolute inset-0 z-0 pointer-events-none"
        />
    );
}
