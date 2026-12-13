import { useState, useRef, useEffect, lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import type { SceneHandle } from '@/components/Globe/Scene';

// three.js and the globe load after first paint, in their own chunk.
const Scene = lazy(() => import('@/components/Globe/Scene').then((m) => ({ default: m.Scene })));
import { Header } from '@/components/UI/Header';
import { ChannelsPanel } from '@/components/UI/ChannelsPanel';
import { VideoPlayer } from '@/components/UI/VideoPlayer';
import { ZoomControls } from '@/components/UI/ZoomControls';

import { SideMenu } from '@/components/UI/SideMenu';
import { AffiliateButtons } from '@/components/UI/AffiliateButtons';
import { HomeDirectory } from '@/components/SEO/HomeDirectory';
import { useParams } from '@/lib/router-compat';
import { Country, Channel } from '@/data/countries';
import { Toaster } from '@/components/ui/toaster';

const Index = () => {
  const { t } = useTranslation();
  const { lang = 'en' } = useParams<{ lang: string }>();
  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);
  const [playingChannel, setPlayingChannel] = useState<Channel | null>(null);
  const sceneRef = useRef<SceneHandle>(null);
  const [showGlobe, setShowGlobe] = useState(false);
  useEffect(() => {
    setShowGlobe(true);
  }, []);

  const handleSelectCountry = (country: Country | null) => {
    setSelectedCountry(country);
  };

  const handlePlayChannel = (channel: Channel) => {
    setPlayingChannel(channel);
  };

  const handleClosePlayer = () => {
    setPlayingChannel(null);
  };

  const handleZoomIn = () => {
    sceneRef.current?.zoomIn();
  };

  const handleZoomOut = () => {
    sceneRef.current?.zoomOut();
  };

  const handleReset = () => {
    sceneRef.current?.reset();
    setSelectedCountry(null);
  };

  return (
    // One fixed viewport: the globe page has nothing below it to scroll to.
    <div className="relative w-full h-dvh overflow-hidden overscroll-none bg-background">
      
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-[hsl(var(--space-dark))]" />
      
      {/* 3D Globe */}
      <div className="absolute inset-0">
        {showGlobe && (
          <Suspense fallback={null}>
            <Scene
              ref={sceneRef}
              selectedCountry={selectedCountry}
              onSelectCountry={handleSelectCountry}
            />
          </Suspense>
        )}
      </div>

      {/* UI Overlays */}
      <SideMenu />
      <Header onPlayChannel={handlePlayChannel} />
      
      <ChannelsPanel
        country={selectedCountry}
        onClose={() => setSelectedCountry(null)}
        onPlayChannel={handlePlayChannel}
      />

      <AffiliateButtons />

      {/* Country, genre and hub links, collapsed behind a button so the page never scrolls. */}
      <HomeDirectory lang={lang} />


      <ZoomControls
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onReset={handleReset}
      />

      

      {/* Video Player Modal */}
      <VideoPlayer
        channel={playingChannel}
        onClose={handleClosePlayer}
      />

      <Toaster />
    </div>
  );
};

export default Index;
