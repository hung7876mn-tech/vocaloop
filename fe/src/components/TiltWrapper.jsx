import React, { useRef, useState } from 'react';

export default function TiltWrapper({ children, className = '', style = {}, maxRotation = 8, scale = 1.03 }) {
    const cardRef = useRef(null);
    const [transform, setTransform] = useState('perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)');
    const [isHovered, setIsHovered] = useState(false);
    const [glare, setGlare] = useState({ opacity: 0, x: 50, y: 50 });

    const handleMouseMove = (e) => {
        if (!cardRef.current) return;
        const rect = cardRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        const rotateX = ((y - centerY) / centerY) * -maxRotation;
        const rotateY = ((x - centerX) / centerX) * maxRotation;

        setTransform(`perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(${scale}, ${scale}, ${scale})`);
        
        // Glare effect calculation
        const percentX = (x / rect.width) * 100;
        const percentY = (y / rect.height) * 100;
        setGlare({ opacity: 0.15, x: percentX, y: percentY });
    };

    const handleMouseEnter = () => {
        setIsHovered(true);
    };

    const handleMouseLeave = () => {
        setIsHovered(false);
        setTransform('perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)');
        setGlare({ opacity: 0, x: 50, y: 50 });
    };

    return (
        <div
            ref={cardRef}
            className={`tilt-wrapper ${className}`}
            style={{
                ...style,
                transform,
                transition: isHovered ? 'transform 0.1s cubic-bezier(0.25, 0.46, 0.45, 0.94)' : 'transform 0.5s ease-out',
                transformStyle: 'preserve-3d',
                position: 'relative',
                WebkitFontSmoothing: 'antialiased',
                MozOsxFontSmoothing: 'grayscale'
            }}
            onMouseMove={handleMouseMove}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
        >
            <div style={{ transform: 'translateZ(20px)', width: '100%', height: '100%', backfaceVisibility: 'hidden' }}>
                {children}
            </div>
            
            {/* Glare overlay */}
            <div style={{
                position: 'absolute',
                top: 0, left: 0, width: '100%', height: '100%',
                background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 80%)`,
                opacity: glare.opacity,
                transition: isHovered ? 'none' : 'opacity 0.5s ease',
                pointerEvents: 'none',
                borderRadius: 'inherit'
            }} />
        </div>
    );
}
