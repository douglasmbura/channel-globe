import { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { SEOHead } from "@/components/SEO/SEOHead";
import { useAuth } from "@/hooks/useAuth";

// Only allow same-origin relative paths as post-auth redirect targets.
function safeNext(raw: string | null): string | null {
  if (!raw) return null;
  if (!raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
}

export default function Auth() {
  const navigate = useNavigate();
  const { lang = "en" } = useParams();
  const { session } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const nextPath = safeNext(new URLSearchParams(window.location.search).get("next"));
  const postAuthTarget = nextPath ?? `/${lang}`;

  useEffect(() => {
    if (session) {
      if (nextPath) window.location.href = nextPath;
      else navigate(`/${lang}`, { replace: true });
    }
  }, [session, lang, navigate, nextPath]);

  const callGate = async (action: "signin" | "signup") => {
    const { data, error } = await supabase.functions.invoke("auth-signin", {
      body: { action, email, password },
    });
    if (error) {
      // Try to extract structured error from the edge response.
      const ctx = (error as { context?: Response }).context;
      if (ctx) {
        try {
          const payload = await ctx.json();
          if (ctx.status === 429) {
            const mins = Math.ceil((payload?.retry_after ?? 600) / 60);
            throw new Error(`Too many attempts. Try again in ~${mins} min.`);
          }
          throw new Error(
            typeof payload?.error === "string" ? payload.error : "Sign-in failed",
          );
        } catch (parseErr) {
          if (parseErr instanceof Error && parseErr.message !== "Sign-in failed") throw parseErr;
        }
      }
      throw new Error(error.message);
    }
    if (data?.session) {
      await supabase.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      });
    }
    return data;
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await callGate("signin");
      toast.success("Welcome back!");
      if (nextPath) window.location.href = nextPath;
      else navigate(`/${lang}`, { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign-in failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await callGate("signup");
      toast.success(data?.session ? "Account created — you're signed in." : "Check your email to confirm your account.");
      if (data?.session && nextPath) window.location.href = nextPath;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign-up failed");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    // Preserve the post-auth redirect target across the OAuth round-trip.
    const redirect_uri = nextPath
      ? `${window.location.origin}/en/auth?next=${encodeURIComponent(nextPath)}`
      : window.location.origin;
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri });
    if (result.error) toast.error("Google sign-in failed");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <SEOHead
        defaultTitle="Sign in — Carto TV"
        defaultDescription="Sign in to Carto TV to save favourites, sync across devices, and access member features."
      />
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Welcome to Carto TV</CardTitle>
          <CardDescription>Sign in or create an account to continue.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" className="w-full mb-4" onClick={handleGoogle}>
            Continue with Google
          </Button>
          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">or</span>
            </div>
          </div>
          <Tabs defaultValue="signin">
            <TabsList className="grid grid-cols-2 w-full">
              <TabsTrigger value="signin">Sign in</TabsTrigger>
              <TabsTrigger value="signup">Sign up</TabsTrigger>
            </TabsList>
            <TabsContent value="signin">
              <form onSubmit={handleSignIn} className="space-y-3 mt-4">
                <div>
                  <Label htmlFor="si-email">Email</Label>
                  <Input id="si-email" type="email" required value={email} onChange={e => setEmail(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="si-pass">Password</Label>
                  <Input id="si-pass" type="password" required value={password} onChange={e => setPassword(e.target.value)} />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Signing in…" : "Sign in"}
                </Button>
              </form>
            </TabsContent>
            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="space-y-3 mt-4">
                <div>
                  <Label htmlFor="su-email">Email</Label>
                  <Input id="su-email" type="email" required value={email} onChange={e => setEmail(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="su-pass">Password (min 8 chars)</Label>
                  <Input id="su-pass" type="password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)} />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Creating account…" : "Create account"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
          <p className="text-xs text-muted-foreground mt-4 text-center">
            <Link to={`/${lang}`} className="hover:underline">← Back to Carto TV</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
