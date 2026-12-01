import type { Metadata, Viewport } from 'next';
import { Archivo, IBM_Plex_Mono } from 'next/font/google';
import Providers from '@/components/providers/Providers';
import { profile } from '@/data/profile';
import './globals.css';

// Variable font with the width axis: expanded cuts for display type,
// normal width for text, from a single file.
const sans = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-sans',
  display: 'swap',
});

const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

const title = `${profile.name} · ${profile.title}`;
const ogImage = `${profile.siteUrl}og.png`;

export const metadata: Metadata = {
  metadataBase: new URL(profile.siteUrl),
  title,
  description: profile.description,
  authors: [{ name: profile.name, url: profile.siteUrl }],
  alternates: { canonical: profile.siteUrl },
  openGraph: {
    type: 'website',
    url: profile.siteUrl,
    siteName: profile.name,
    title,
    description: profile.description,
    images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description: profile.description,
    images: [ogImage],
  },
};

export const viewport: Viewport = {
  themeColor: '#0a0c0d',
  colorScheme: 'dark',
};

const personSchema = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: 'Ruoxiang Zhao',
  alternateName: 'Simon Zhao',
  url: profile.siteUrl,
  jobTitle: 'M.S. Robotics student',
  affiliation: { '@type': 'CollegeOrUniversity', name: 'University of Michigan' },
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Rensselaer Polytechnic Institute' },
  sameAs: [profile.links.github.href, profile.links.linkedin.href],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <head>
        {/* Without JS nothing may stay hidden waiting for an animation. */}
        <noscript>
          <style>{`[data-reveal]{opacity:1!important;transform:none!important}`}</style>
        </noscript>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }}
        />
      </head>
      <body data-plate="graphite">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
