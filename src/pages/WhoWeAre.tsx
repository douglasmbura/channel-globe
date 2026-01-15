import { ArrowLeft } from 'lucide-react';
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
        </div>
      </div>
    </div>
  );
};

export default WhoWeAre;
