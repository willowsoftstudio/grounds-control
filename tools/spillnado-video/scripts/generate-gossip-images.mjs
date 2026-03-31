import fs from 'node:fs/promises';
import path from 'node:path';
import OpenAI from 'openai';

const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

const gossipList = [
    "Tiger Woods arrested for DUI in Florida following rollover car crash.",
    "Taylor Swift and Travis Kelce make their official awards show debut at the 2026 iHeartRadio Music Awards.",
    "Lady Gaga celebrates her 40th birthday following her Super Bowl halftime performance.",
    "Zendaya dismisses viral 'wedding photos' as AI-generated fakes.",
    "Miley Cyrus receives Innovator Award at iHeartRadio Music Awards.",
    "Stephen Colbert teams up with Peter Jackson to co-write a new Lord of the Rings film.",
    "HBO reveals cast for Harry Potter reboot series, featuring John Lithgow as Dumbledore.",
    "Former reality star Joseph Duggar arrested on serious charges involving a minor.",
    "Antonio Banderas shares a poignant update on his life in Spain, focusing on theater.",
    "Celine Dion reportedly set for a massive residency at the Paris La Defense Arena."
];

const outDir = path.join(process.cwd(), 'public', 'gossip');

const makePrompt = (headline) => {
    return [
        `Create a cinematic 16:9 background image for an entertainment gossip video.`,
        `Headline: "${headline}"`,
        `Style: editorial photo-illustration, dramatic lighting, high contrast, premium magazine aesthetic.`,
        `Important: No text, no logos, no watermarks, no split panels, no captions.`,
        `The image should visually fit the headline as a backdrop and leave clean central space for large overlay text.`,
        `Avoid graphic or disturbing details. Keep it tasteful, polished, and newsy.`
    ].join(' ');
};

const base64ToBuffer = (base64) => Buffer.from(base64, 'base64');

await fs.mkdir(outDir, { recursive: true });

for (let i = 0; i < gossipList.length; i++) {
    const headline = gossipList[i];
    const filename = `gossip-${i + 1}.png`;
    const filepath = path.join(outDir, filename);

    console.log(`Generating ${filename}...`);

    const result = await client.images.generate({
        model: 'gpt-image-1',
        prompt: makePrompt(headline),
        size: '1536x1024',
    });

    const imageBase64 = result.data?.[0]?.b64_json;

    if (!imageBase64) {
        throw new Error(`No image data returned for item ${i + 1}`);
    }

    await fs.writeFile(filepath, base64ToBuffer(imageBase64));
    console.log(`Saved ${filepath}`);
}

console.log('All gossip images generated.');
