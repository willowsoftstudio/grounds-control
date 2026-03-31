import React, {useMemo} from 'react';
import {
    AbsoluteFill,
    Html5Audio,
    Img,
    Sequence,
    interpolate,
    interpolateColors,
    spring,
    staticFile,
    useCurrentFrame,
    useVideoConfig,
    getInputProps,
} from 'remotion';
import {useAudioData, visualizeAudio} from '@remotion/media-utils';

const AUDIO_SRC = staticFile('assets/audio.wav');

interface GossipItem {
    text: string;
    image?: string;
    mood: string;
}

const {
    gossipItems = [
        {
            text: 'Tiger Woods arrested for DUI in Florida following rollover car crash.',
            mood: 'danger',
        },
        {
            text: 'Taylor Swift and Travis Kelce make their official awards show debut at the 2026 iHeartRadio Music Awards.',
            mood: 'romance',
        },
        {
            text: 'Lady Gaga celebrates her 40th birthday following her Super Bowl halftime performance.',
            mood: 'celebration',
        },
        {
            text: "Zendaya dismisses viral 'wedding photos' as AI-generated fakes.",
            mood: 'mystery',
        },
        {
            text: 'Miley Cyrus receives Innovator Award at iHeartRadio Music Awards.',
            mood: 'electric',
        },
        {
            text: 'Stephen Colbert teams up with Peter Jackson to co-write a new Lord of the Rings film.',
            mood: 'epic',
        },
        {
            text: 'HBO reveals cast for Harry Potter reboot series, featuring John Lithgow as Dumbledore.',
            mood: 'magic',
        },
        {
            text: 'Former reality star Joseph Duggar arrested on serious charges involving a minor.',
            mood: 'serious',
        },
        {
            text: 'Antonio Banderas shares a poignant update on his life in Spain, focusing on theater.',
            mood: 'dramatic',
        },
        {
            text: 'Celine Dion reportedly set for a massive residency at the Paris La Defense Arena.',
            mood: 'grand',
        }
    ] as const,

    splashTitle = "Discover the latest headlines!",
} = getInputProps() as {
    gossipItems: GossipItem[];
    splashTitle: string;
};

const moodThemes: Record<
    string,
    {
        bgA: string;
        bgB: string;
        accent: string;
        accent2: string;
        textGlow: string;
        particleOpacity: number;
    }
> = {
    danger: {
        bgA: '#120000',
        bgB: '#5c0f0f',
        accent: '#ff4d4d',
        accent2: '#ff9f43',
        textGlow: 'rgba(255, 77, 77, 0.9)',
        particleOpacity: 0.16,
    },
    romance: {
        bgA: '#1a1023',
        bgB: '#7d255f',
        accent: '#ff6ec7',
        accent2: '#ffd166',
        textGlow: 'rgba(255, 110, 199, 0.9)',
        particleOpacity: 0.14,
    },
    celebration: {
        bgA: '#140f2d',
        bgB: '#533483',
        accent: '#ffd166',
        accent2: '#ff4ecd',
        textGlow: 'rgba(255, 209, 102, 0.95)',
        particleOpacity: 0.18,
    },
    mystery: {
        bgA: '#08131f',
        bgB: '#294861',
        accent: '#77d0ff',
        accent2: '#d5b3ff',
        textGlow: 'rgba(119, 208, 255, 0.9)',
        particleOpacity: 0.12,
    },
    electric: {
        bgA: '#071521',
        bgB: '#133b5c',
        accent: '#00e5ff',
        accent2: '#b517ff',
        textGlow: 'rgba(0, 229, 255, 0.95)',
        particleOpacity: 0.18,
    },
    epic: {
        bgA: '#16110b',
        bgB: '#5d4126',
        accent: '#f4c36a',
        accent2: '#d97706',
        textGlow: 'rgba(244, 195, 106, 0.95)',
        particleOpacity: 0.12,
    },
    magic: {
        bgA: '#0f0b1f',
        bgB: '#3c1f72',
        accent: '#b794f4',
        accent2: '#7dd3fc',
        textGlow: 'rgba(183, 148, 244, 0.95)',
        particleOpacity: 0.14,
    },
    serious: {
        bgA: '#0c0f12',
        bgB: '#29323c',
        accent: '#cbd5e1',
        accent2: '#ef4444',
        textGlow: 'rgba(203, 213, 225, 0.75)',
        particleOpacity: 0.08,
    },
    dramatic: {
        bgA: '#120d12',
        bgB: '#4b263e',
        accent: '#f59e0b',
        accent2: '#ec4899',
        textGlow: 'rgba(245, 158, 11, 0.9)',
        particleOpacity: 0.14,
    },
    grand: {
        bgA: '#0b1220',
        bgB: '#1d4ed8',
        accent: '#93c5fd',
        accent2: '#fde68a',
        textGlow: 'rgba(147, 197, 253, 0.95)',
        particleOpacity: 0.16,
    },
};

const getAudioEnergy = (
    audioData: ReturnType<typeof useAudioData>,
    frame: number,
    fps: number,
) => {
    if (!audioData) {
        return {
            energy: 0.18,
            bass: 0.18,
            mids: 0.18,
            highs: 0.18,
        };
    }

    const visualization = visualizeAudio({
        fps,
        frame,
        audioData,
        numberOfSamples: 64,
    });

    const avg = (arr: number[]) =>
        arr.reduce((sum, v) => sum + v, 0) / Math.max(arr.length, 1);

    const bass = avg(visualization.slice(0, 10));
    const mids = avg(visualization.slice(10, 32));
    const highs = avg(visualization.slice(32));

    const energy = Math.min(1, bass * 1.25 + mids * 0.8 + highs * 0.55);

    return {energy, bass, mids, highs};
};

const SplashScreen: React.FC = () => {
    const frame = useCurrentFrame();
    const {fps} = useVideoConfig();
    const audioData = useAudioData(AUDIO_SRC);

    const {energy} = getAudioEnergy(audioData, frame, fps);

    const opacity = interpolate(frame, [0, fps * 0.5, fps * 2.5, fps * 3], [0, 1, 1, 0], {
        extrapolateRight: 'clamp',
    });

    const scale = 1 + energy * 0.06;
    const glow = 20 + energy * 80;

    const renderedDate = new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });

    return (
        <AbsoluteFill
            style={{
                justifyContent: 'center',
                alignItems: 'center',
                background: 'radial-gradient(circle at center, #1a1a2e 0%, #000 70%)',
                color: 'white',
                textAlign: 'center',
                opacity,
            }}
        >
            <AbsoluteFill
                style={{
                    background:
                        'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.08), transparent 45%)',
                    transform: `scale(${scale})`,
                }}
            />
            <Img
                src={staticFile('assets/spillnado-logo.png')}
                style={{
                    width: 500,
                    marginBottom: 40,
                    transform: `scale(${scale})`,
                    filter: `drop-shadow(0 0 ${glow}px rgba(255,255,255,0.35))`,
                }}
            />
            <div
                style={{
                    fontSize: 60,
                    fontWeight: 'bold',
                    textShadow: `0 0 ${glow}px rgba(255,255,255,0.28)`,
                }}
            >
                {splashTitle}
            </div>
            <div
                style={{
                    fontSize: 24,
                    fontWeight: 400,
                    marginTop: 12,
                    opacity: 0.85,
                }}
            >
                ({renderedDate} Edition)
            </div>
        </AbsoluteFill>
    );
};

const FloatingOrbs: React.FC<{
    theme: (typeof moodThemes)[keyof typeof moodThemes];
    energy: number;
    frame: number;
}> = ({theme, energy, frame}) => {
    const orbs = useMemo(
        () =>
            new Array(10).fill(true).map((_, i) => ({
                id: i,
                size: 120 + (i % 5) * 70,
                left: (i * 11.5) % 100,
                top: (i * 17.3) % 100,
                drift: 20 + i * 6,
                speed: 0.3 + i * 0.03,
            })),
        [],
    );

    return (
        <>
            {orbs.map((orb) => {
                const x = Math.sin(frame * 0.01 * orb.speed + orb.id) * orb.drift;
                const y = Math.cos(frame * 0.012 * orb.speed + orb.id * 0.6) * orb.drift;
                const scale = 1 + energy * (0.08 + orb.id * 0.004);

                return (
                    <div
                        key={orb.id}
                        style={{
                            position: 'absolute',
                            width: orb.size,
                            height: orb.size,
                            left: `${orb.left}%`,
                            top: `${orb.top}%`,
                            borderRadius: '9999px',
                            background: `radial-gradient(circle, ${theme.accent}88 0%, transparent 70%)`,
                            transform: `translate(${x}px, ${y}px) scale(${scale})`,
                            opacity: theme.particleOpacity,
                            filter: 'blur(12px)',
                        }}
                    />
                );
            })}
        </>
    );
};

const MusicBars: React.FC<{
    accent: string;
    accent2: string;
    frameOffset: number;
}> = ({accent, accent2, frameOffset}) => {
    const frame = useCurrentFrame();
    const {fps, width, height} = useVideoConfig();
    const audioData = useAudioData(AUDIO_SRC);

    if (!audioData) {
        return null;
    }

    const bars = visualizeAudio({
        fps,
        frame: Math.max(0, frameOffset + frame),
        audioData,
        numberOfSamples: 32,
    });

    return (
        <div
            style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 36,
                height: 110,
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'center',
                gap: 8,
                paddingLeft: width * 0.08,
                paddingRight: width * 0.08,
                pointerEvents: 'none',
            }}
        >
            {bars.map((bar, i) => {
                const h = Math.max(6, bar * height * 0.18);
                const color = i % 2 === 0 ? accent : accent2;
                return (
                    <div
                        key={i}
                        style={{
                            width: 16,
                            height: h,
                            borderRadius: 999,
                            background: color,
                            boxShadow: `0 0 18px ${color}`,
                            opacity: 0.8,
                        }}
                    />
                );
            })}
        </div>
    );
};

const GossipCard: React.FC<{
    text: string;
    image?: string;
    mood: keyof typeof moodThemes;
    frameOffset: number;
}> = ({text, image, mood, frameOffset}) => {
    const frame = useCurrentFrame();
    const {fps} = useVideoConfig();
    const audioData = useAudioData(AUDIO_SRC);
    const theme = moodThemes[mood];

    const {energy, bass, mids, highs} = getAudioEnergy(
        audioData,
        frameOffset + frame,
        fps,
    );

    const entrance = spring({
        frame,
        fps,
        config: {
            damping: 14,
            stiffness: 120,
            mass: 0.8,
        },
    });

    const translateY = interpolate(entrance, [0, 1], [110, 0]);
    const opacity = interpolate(frame, [0, fps * 0.45, fps * 4.5, fps * 5], [0, 1, 1, 0], {
        extrapolateRight: 'clamp',
    });

    const bgScale = 1.03 + bass * 0.16;
    const imageBrightness = 0.58 + mids * 0.22;
    const imageContrast = 1.02 + highs * 0.28;
    const imageBlur = 1 + (1 - energy) * 1.6;

    const panelScale = 1 + energy * 0.03;
    const glowSize = 18 + energy * 45;
    const letterSpacing = interpolate(energy, [0, 1], [0, 1.8]);
    const textY = Math.sin(frame * 0.08) * (2 + energy * 6);

    const animatedAngle = interpolate(
        Math.sin(frame * 0.02),
        [-1, 1],
        [125, 155],
    );

    const gradientBg = `linear-gradient(${animatedAngle}deg, ${theme.bgA} 0%, ${theme.bgB} 100%)`;

    const pulseBorder = interpolateColors(
        energy,
        [0, 1],
        [theme.accent, theme.accent2],
    );

    return (
        <AbsoluteFill style={{background: gradientBg, overflow: 'hidden'}}>
            {image && (
                <Img
                    src={image}
                    style={{
                        position: 'absolute',
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        transform: `scale(${bgScale})`,
                        filter: `brightness(${imageBrightness}) contrast(${imageContrast}) blur(${imageBlur}px)`,
                    }}
                />
            )}

            <AbsoluteFill
                style={{
                    background: `radial-gradient(circle at 50% 35%, transparent 0%, rgba(0,0,0,0.16) 40%, rgba(0,0,0,0.65) 100%)`,
                }}
            />

            <AbsoluteFill
                style={{
                    background: `linear-gradient(180deg, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.72) 100%)`,
                }}
            />

            <FloatingOrbs theme={theme} energy={energy} frame={frame} />

            <div
                style={{
                    position: 'absolute',
                    inset: 0,
                    background: `radial-gradient(circle at 50% 50%, ${theme.accent}18 0%, transparent 55%)`,
                    transform: `scale(${1 + energy * 0.08})`,
                }}
            />

            <div
                style={{
                    position: 'absolute',
                    left: 40,
                    top: 40,
                    width: 260 + bass * 300,
                    height: 8,
                    borderRadius: 999,
                    background: `linear-gradient(90deg, ${theme.accent}, ${theme.accent2})`,
                    boxShadow: `0 0 ${20 + energy * 24}px ${theme.accent}`,
                    opacity: 0.95,
                }}
            />

            <div
                style={{
                    position: 'absolute',
                    right: 40,
                    bottom: 170,
                    width: 8,
                    height: 100 + highs * 220,
                    borderRadius: 999,
                    background: `linear-gradient(180deg, ${theme.accent2}, ${theme.accent})`,
                    boxShadow: `0 0 ${16 + energy * 20}px ${theme.accent2}`,
                    opacity: 0.85,
                }}
            />

            <AbsoluteFill
                style={{
                    justifyContent: 'center',
                    alignItems: 'center',
                    padding: 44,
                }}
            >
                <div
                    style={{
                        maxWidth: 980,
                        padding: '34px 42px',
                        borderRadius: 28,
                        backgroundColor: `rgba(0,0,0,${0.24 + energy * 0.12})`,
                        border: `2px solid ${pulseBorder}`,
                        boxShadow: `0 0 ${glowSize}px ${theme.textGlow}, 0 18px 60px rgba(0,0,0,0.4)`,
                        backdropFilter: `blur(${10 + energy * 8}px)`,
                        transform: `translateY(${translateY + textY}px) scale(${panelScale})`,
                        opacity,
                    }}
                >
                    <div
                        style={{
                            fontSize: 54,
                            color: 'white',
                            textAlign: 'center',
                            lineHeight: 1.18,
                            fontWeight: 800,
                            letterSpacing,
                            textShadow: `0 0 ${glowSize}px ${theme.textGlow}, 0 4px 30px rgba(0,0,0,0.95)`,
                        }}
                    >
                        {text}
                    </div>
                </div>
            </AbsoluteFill>

            <MusicBars
                accent={theme.accent}
                accent2={theme.accent2}
                frameOffset={frameOffset}
            />
        </AbsoluteFill>
    );
};

export const SpillnadoVideo: React.FC = () => {
    const {fps} = useVideoConfig();

    const splashDuration = fps * 3;
    const gossipDuration = fps * 5;

    return (
        <AbsoluteFill style={{backgroundColor: 'black'}}>
            <Html5Audio
                src={AUDIO_SRC}
                volume={(f) => {
                    const fadeFrames = fps * 1.2;
                    const introEnd = splashDuration;
                    const outroStart = splashDuration + gossipItems.length * gossipDuration;
                    const totalDuration =
                        splashDuration + gossipItems.length * gossipDuration + splashDuration;

                    if (f < introEnd) {
                        return interpolate(f, [0, fadeFrames], [0, 1], {
                            extrapolateLeft: 'clamp',
                            extrapolateRight: 'clamp',
                        });
                    }

                    if (f >= outroStart) {
                        return interpolate(f, [outroStart, totalDuration - fadeFrames, totalDuration], [1, 1, 0], {
                            extrapolateLeft: 'clamp',
                            extrapolateRight: 'clamp',
                        });
                    }

                    return 1;
                }}
            />

            <Sequence durationInFrames={splashDuration}>
                <SplashScreen />
            </Sequence>

            {gossipItems.map((gossip, index) => (
                <Sequence
                    key={index}
                    from={splashDuration + index * gossipDuration}
                    durationInFrames={gossipDuration}
                >
                    <GossipCard
                        text={gossip.text}
                        image={gossip.image}
                        mood={gossip.mood as any}
                        frameOffset={splashDuration + index * gossipDuration}
                    />
                </Sequence>
            ))}

            <Sequence
                from={splashDuration + gossipItems.length * gossipDuration}
                durationInFrames={splashDuration}
            >
                <SplashScreen />
            </Sequence>
        </AbsoluteFill>
    );
};
