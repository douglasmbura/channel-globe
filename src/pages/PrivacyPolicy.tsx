import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const PrivacyPolicy = () => {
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
            <h1 className="text-3xl font-bold gradient-text mb-4">Privacy Policy</h1>
            <p className="text-muted-foreground text-sm">Last updated: January 2025</p>
          </div>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">1. Information We Collect</h2>
            <p className="text-muted-foreground leading-relaxed">
              Carto TV is designed with privacy in mind. We collect minimal information necessary 
              to provide our Service:
            </p>
            <ul className="text-muted-foreground space-y-2 list-disc list-inside ml-4">
              <li><strong>Usage Data:</strong> Anonymous analytics about how our Service is used (page views, features accessed)</li>
              <li><strong>Local Storage:</strong> Your favorite channels are stored locally in your browser, not on our servers</li>
              <li><strong>Technical Data:</strong> Standard server logs including IP addresses for security purposes</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">2. No Account Required</h2>
            <p className="text-muted-foreground leading-relaxed">
              Carto TV does not require user registration or accounts. We do not collect personal 
              information such as names, email addresses, or payment information.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">3. Cookies and Tracking</h2>
            <p className="text-muted-foreground leading-relaxed">
              We use minimal cookies for:
            </p>
            <ul className="text-muted-foreground space-y-2 list-disc list-inside ml-4">
              <li>Anonymous analytics (Google Analytics) to understand Service usage</li>
              <li>Storing your preferences locally in your browser</li>
            </ul>
            <p className="text-muted-foreground leading-relaxed mt-2">
              You can disable cookies in your browser settings, though some features may not work properly.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">4. Third-Party Services</h2>
            <p className="text-muted-foreground leading-relaxed">
              Our Service uses third-party services that may collect information:
            </p>
            <ul className="text-muted-foreground space-y-2 list-disc list-inside ml-4">
              <li><strong>Google Analytics:</strong> For anonymous usage statistics</li>
              <li><strong>Buy Me a Coffee:</strong> For voluntary donations (their privacy policy applies)</li>
              <li><strong>Stream Providers:</strong> External TV streams may have their own tracking</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">5. Data Security</h2>
            <p className="text-muted-foreground leading-relaxed">
              We implement reasonable security measures to protect any data we collect. However, 
              no internet transmission is completely secure, and we cannot guarantee absolute security.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">6. Children's Privacy</h2>
            <p className="text-muted-foreground leading-relaxed">
              Our Service is not directed to children under 13. We do not knowingly collect 
              information from children under 13.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">7. Your Rights</h2>
            <p className="text-muted-foreground leading-relaxed">
              Since we collect minimal data and no personal information, there is generally no 
              personal data to access, correct, or delete. Your locally stored favorites can be 
              cleared by clearing your browser's local storage.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">8. Changes to Privacy Policy</h2>
            <p className="text-muted-foreground leading-relaxed">
              We may update this Privacy Policy from time to time. We will notify users of any 
              material changes by updating the "Last updated" date.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">9. Contact Us</h2>
            <p className="text-muted-foreground leading-relaxed">
              For questions about this Privacy Policy, please contact us at{' '}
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

export default PrivacyPolicy;
