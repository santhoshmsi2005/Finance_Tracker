"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LogOut, Save } from "lucide-react";
import { toast } from "sonner";
import { ApiClientError } from "@/lib/api/client";
import { settingsFormSchema } from "@/lib/validators/forms";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { z } from "zod";

type SettingsValues = z.infer<typeof settingsFormSchema>;

export default function SettingsPage() {
  const router = useRouter();
  const { user, updatePreferences, logout } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<SettingsValues>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: {
      name: user?.name || "",
      currency: (user?.currency as SettingsValues["currency"]) || "INR",
      theme: user?.theme || "SYSTEM",
    },
  });

  useEffect(() => {
    if (!user) return;
    reset({
      name: user.name,
      currency: (user.currency as SettingsValues["currency"]) || "INR",
      theme: user.theme,
    });
  }, [user, reset]);

  const onSubmit = async (values: SettingsValues) => {
    setServerError(null);
    try {
      await updatePreferences(values);
      toast.success("Settings saved");
    } catch (err) {
      setServerError(
        err instanceof ApiClientError ? err.message : "Failed to save settings."
      );
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success("Logged out");
    router.replace("/login");
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          Settings
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Manage your profile, currency formatting, and appearance preferences.
        </p>
      </div>

      <Card>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            {serverError ? (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-500">
                {serverError}
              </div>
            ) : null}

            <div>
              <Label htmlFor="settings-name">Display Name</Label>
              <Input id="settings-name" {...register("name")} />
              {errors.name ? (
                <p className="mt-1 text-xs text-red-500">{errors.name.message}</p>
              ) : null}
            </div>

            <div>
              <Label htmlFor="settings-email">Account Email</Label>
              <Input
                id="settings-email"
                value={user?.email || ""}
                disabled
                readOnly
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="settings-currency">Preferred Currency</Label>
                <Select id="settings-currency" {...register("currency")}>
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </Select>
              </div>

              <div>
                <Label htmlFor="settings-theme">Appearance Theme</Label>
                <Select id="settings-theme" {...register("theme")}>
                  <option value="DARK">Dark (Plum Stitch)</option>
                  <option value="LIGHT">Light</option>
                  <option value="SYSTEM">System</option>
                </Select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={handleLogout}
                className="text-red-500 hover:bg-red-500/10 hover:text-red-500"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </Button>

              <Button
                type="submit"
                variant="coral"
                disabled={isSubmitting || !isDirty}
              >
                <Save className="h-4 w-4" />
                {isSubmitting ? "Saving..." : "Save Preferences"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
