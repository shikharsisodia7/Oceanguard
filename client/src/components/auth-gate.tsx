import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Lock, Shield } from "lucide-react";

interface AuthStatus {
  authenticated: boolean;
  required: boolean;
}

export function useAuthStatus() {
  return useQuery<AuthStatus>({
    queryKey: ["/api/auth/check"],
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000,
  });
}

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { data, isLoading } = useAuthStatus();

  if (isLoading) return null;
  if (!data?.required || data?.authenticated) return <>{children}</>;

  return <AuthScreen />;
}

function AuthScreen() {
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const qc = useQueryClient();

  const login = useMutation({
    mutationFn: async (accessKey: string) => {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ key: accessKey }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((data as { message?: string }).message || "Invalid access key");
      }
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/auth/check"] });
    },
    onError: (err: Error) => {
      setError(err.message);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (key.trim()) login.mutate(key.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 backdrop-blur-sm">
      <Card className="w-full max-w-md mx-4 shadow-2xl border-border">
        <CardHeader className="text-center pb-2">
          <div className="flex justify-center mb-3">
            <div className="p-3 rounded-full bg-primary/10">
              <Shield className="h-8 w-8 text-primary" />
            </div>
          </div>
          <CardTitle className="text-xl">Access Required</CardTitle>
          <CardDescription>
            Enter your operator access key to use AI features
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  data-testid="input-access-key"
                  type="password"
                  placeholder="Access key"
                  value={key}
                  onChange={(e) => setKey(e.target.value)}
                  className="pl-9"
                  autoFocus
                />
              </div>
              {error && (
                <p data-testid="text-auth-error" className="text-sm text-destructive">{error}</p>
              )}
            </div>
            <Button
              data-testid="button-auth-submit"
              type="submit"
              className="w-full"
              disabled={!key.trim() || login.isPending}
            >
              {login.isPending ? "Verifying…" : "Unlock"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
