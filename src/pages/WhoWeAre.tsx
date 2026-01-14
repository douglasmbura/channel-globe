import { ArrowLeft, Mail, Twitter, Facebook, Youtube } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const WhoWeAre = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Button
          variant="ghost"
          className="mb-6 gap-2"
          onClick={() => navigate('/')}
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Globe
        </Button>

        <div className="glass-panel p-8 space-y-8">
          <div className="text-center">
            <h1 className="text-3xl font-bold gradient-text mb-4">Who We Are</h1>
            <p className="text-muted-foreground">
              Bringing the world's television to your fingertips
            </p>
          </div>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">Our Mission</h2>
            <p className="text-muted-foreground leading-relaxed">
              Carto TV is dedicated to providing free access to live television channels from around the world. 
              Our interactive 3D globe interface makes discovering international content an engaging and 
              immersive experience. We believe that access to global media should be free and accessible to everyone.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">What We Offer</h2>
            <ul className="text-muted-foreground space-y-2 list-disc list-inside">
              <li>10,000+ free TV channels from 179 countries</li>
              <li>Interactive 3D satellite globe navigation</li>
              <li>News, Sports, Entertainment, and more</li>
              <li>No registration required - completely free</li>
              <li>Ad-free viewing experience</li>
            </ul>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">Connect With Us</h2>
            <div className="flex flex-wrap gap-4">
              <a
                href="https://twitter.com/cartotvs"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors text-foreground"
              >
                <Twitter className="w-5 h-5" />
                <span>@cartotvs</span>
              </a>
              <a
                href="https://facebook.com/cartotv"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors text-foreground"
              >
                <Facebook className="w-5 h-5" />
                <span>Facebook</span>
              </a>
              <a
                href="https://youtube.com/@cartotv"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors text-foreground"
              >
                <Youtube className="w-5 h-5" />
                <span>YouTube</span>
              </a>
              <a
                href="https://tiktok.com/@cartotv"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors text-foreground"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-5.2 1.74 2.89 2.89 0 012.31-4.64 2.93 2.93 0 01.88.13V9.4a6.84 6.84 0 00-1-.05A6.33 6.33 0 005 20.1a6.34 6.34 0 0010.86-4.43v-7a8.16 8.16 0 004.77 1.52v-3.4a4.85 4.85 0 01-1-.1z"/>
                </svg>
                <span>TikTok</span>
              </a>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">Contact Us</h2>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Mail className="w-5 h-5" />
              <a href="mailto:hello@cartotv.com" className="hover:text-primary transition-colors">
                hello@cartotv.com
              </a>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default WhoWeAre;
