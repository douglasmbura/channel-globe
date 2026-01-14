import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const TermsOfService = () => {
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

        <div className="glass-panel p-8 space-y-6">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold gradient-text mb-4">Terms of Service</h1>
            <p className="text-muted-foreground text-sm">Last updated: January 2025</p>
          </div>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">1. Acceptance of Terms</h2>
            <p className="text-muted-foreground leading-relaxed">
              By accessing and using Carto TV ("the Service"), you accept and agree to be bound by these 
              Terms of Service. If you do not agree to these terms, please do not use our Service.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">2. Description of Service</h2>
            <p className="text-muted-foreground leading-relaxed">
              Carto TV provides a free platform to access publicly available live television streams from 
              around the world through an interactive 3D globe interface. We aggregate and organize publicly 
              available streams but do not host or produce any content ourselves.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">3. Content Disclaimer</h2>
            <p className="text-muted-foreground leading-relaxed">
              All television streams accessible through Carto TV are publicly available on the internet. 
              We do not control, endorse, or take responsibility for the content of these streams. Stream 
              availability and quality may vary as we rely on third-party sources.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">4. User Conduct</h2>
            <p className="text-muted-foreground leading-relaxed">You agree not to:</p>
            <ul className="text-muted-foreground space-y-2 list-disc list-inside ml-4">
              <li>Use the Service for any unlawful purpose</li>
              <li>Attempt to interfere with or disrupt the Service</li>
              <li>Reproduce, duplicate, or resell any part of the Service</li>
              <li>Access the Service through automated means or bots</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">5. Intellectual Property</h2>
            <p className="text-muted-foreground leading-relaxed">
              The Carto TV interface, design, and logo are proprietary to Carto TV. Television content 
              is owned by the respective broadcasters and content providers. We respect intellectual 
              property rights and will respond to valid takedown requests.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">6. Limitation of Liability</h2>
            <p className="text-muted-foreground leading-relaxed">
              Carto TV is provided "as is" without warranties of any kind. We shall not be liable for 
              any damages arising from the use or inability to use the Service, including but not limited 
              to stream unavailability, content inaccuracies, or technical issues.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">7. Changes to Terms</h2>
            <p className="text-muted-foreground leading-relaxed">
              We reserve the right to modify these Terms at any time. Continued use of the Service after 
              changes constitutes acceptance of the new Terms.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">8. Contact</h2>
            <p className="text-muted-foreground leading-relaxed">
              For questions about these Terms, please contact us at{' '}
              <a href="mailto:hello@cartotv.com" className="text-primary hover:underline">
                hello@cartotv.com
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default TermsOfService;
